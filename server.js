/* NextFone server: serves the site and an account API backed by SQLite.
   No npm packages needed. Requires Node 22.13+ (built-in node:sqlite). */
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { DatabaseSync } = require("node:sqlite");

const PORT = Number(process.env.PORT) || 3000;
const DB_PATH = process.env.DB_PATH || path.join(__dirname, "data", "nextfone.db");
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "admin@nextfone.test").toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin12345";
const SESSION_DAYS = 7;

/* ---------- Database ---------- */
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new DatabaseSync(DB_PATH);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
    created_at    TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
`);

const q = {
  byEmail: db.prepare("SELECT * FROM users WHERE email = ?"),
  byId: db.prepare("SELECT * FROM users WHERE id = ?"),
  insert: db.prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)"),
  list: db.prepare("SELECT id, name, email, role, created_at FROM users ORDER BY id"),
  setRole: db.prepare("UPDATE users SET role = ? WHERE id = ?"),
  remove: db.prepare("DELETE FROM users WHERE id = ?"),
  admins: db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin'"),
  addSession: db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)"),
  session: db.prepare(`SELECT u.id, u.name, u.email, u.role FROM sessions s
                       JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?`),
  dropSession: db.prepare("DELETE FROM sessions WHERE token_hash = ?"),
  purge: db.prepare("DELETE FROM sessions WHERE expires_at <= ?")
};

/* ---------- Passwords and sessions ---------- */
const hashPassword = password => {
  const salt = crypto.randomBytes(16);
  return `${salt.toString("hex")}:${crypto.scryptSync(password, salt, 64).toString("hex")}`;
};
const DUMMY = hashPassword("dummy-password"); // keeps timing similar for unknown emails
const checkPassword = (password, stored) => {
  const [salt, hash] = stored.split(":");
  const test = crypto.scryptSync(password, Buffer.from(salt, "hex"), 64);
  return crypto.timingSafeEqual(test, Buffer.from(hash, "hex"));
};
const sha = text => crypto.createHash("sha256").update(text).digest("hex");

function createUser(name, email, password, role = "customer") {
  return Number(q.insert.run(name, email, hashPassword(password), role).lastInsertRowid);
}

// Make sure the first admin account exists (created once, never overwritten).
if (!q.byEmail.get(ADMIN_EMAIL)) {
  createUser("Store Admin", ADMIN_EMAIL, ADMIN_PASSWORD, "admin");
  console.log(`Created admin account ${ADMIN_EMAIL}`);
}
if (ADMIN_PASSWORD === "admin12345") {
  console.warn("Using the default admin password. Set ADMIN_EMAIL and ADMIN_PASSWORD before going live.");
}

/* ---------- Helpers ---------- */
const failures = new Map(); // ip -> { count, resetAt }
const tooMany = ip => { const f = failures.get(ip); return f && f.resetAt > Date.now() && f.count >= 10; };
const noteFailure = ip => {
  const f = failures.get(ip);
  if (f && f.resetAt > Date.now()) f.count++; else failures.set(ip, { count: 1, resetAt: Date.now() + 15 * 60_000 });
};

const EMAIL = /^\S+@\S+\.\S+$/;
function validateAccount({ name, email, password }, needName = true) {
  if (needName && (typeof name !== "string" || name.trim().length < 2 || name.length > 60)) return "Enter your name (2 to 60 characters).";
  if (typeof email !== "string" || !EMAIL.test(email) || email.length > 120) return "Enter a valid email address.";
  if (typeof password !== "string" || password.length < 8 || password.length > 100) return "Password needs 8 to 100 characters.";
  return "";
}

const send = (res, status, data, headers = {}) => {
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers });
  res.end(JSON.stringify(data));
};

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on("data", chunk => {
      size += chunk.length;
      if (size > 10_000) { reject(Object.assign(new Error("Request too large"), { status: 413 })); req.destroy(); }
      else chunks.push(chunk);
    });
    req.on("end", () => {
      try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks)) : {}); }
      catch { reject(Object.assign(new Error("Invalid JSON"), { status: 400 })); }
    });
  });
}

const cookieOf = (req, name) =>
  (req.headers.cookie || "").split(";").map(c => c.trim().split("=")).find(([k]) => k === name)?.[1];

const isSecure = req => req.headers["x-forwarded-proto"] === "https";
const sessionCookie = (req, token, maxAge) =>
  `nf_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${isSecure(req) ? "; Secure" : ""}`;

function startSession(req, res, userId) {
  const token = crypto.randomBytes(32).toString("hex");
  q.addSession.run(sha(token), userId, Date.now() + SESSION_DAYS * 86_400_000);
  return sessionCookie(req, token, SESSION_DAYS * 86_400);
}

const currentUser = req => {
  const token = cookieOf(req, "nf_session");
  return token ? q.session.get(sha(token), Date.now()) ?? null : null;
};

const publicUser = u => ({ id: u.id, name: u.name, email: u.email, role: u.role });

/* ---------- API routes ---------- */
async function api(req, res, url) {
  // Basic CSRF defence: cookies are SameSite=Lax, bodies must be JSON, and Origin must match.
  if (req.method !== "GET") {
    const origin = req.headers.origin;
    if (origin && new URL(origin).host !== req.headers.host) return send(res, 403, { error: "Blocked." });
    if (req.method !== "DELETE" && !String(req.headers["content-type"]).startsWith("application/json"))
      return send(res, 415, { error: "Expected JSON." });
  }
  const ip = req.socket.remoteAddress;
  const route = `${req.method} ${url.pathname}`;
  const user = currentUser(req);

  if (route === "GET /api/me") return send(res, 200, { user: user && publicUser(user) });

  if (route === "POST /api/register") {
    const body = await readJson(req);
    const problem = validateAccount(body);
    if (problem) return send(res, 400, { error: problem });
    const email = body.email.trim().toLowerCase();
    if (q.byEmail.get(email)) return send(res, 409, { error: "That email is already registered." });
    const id = createUser(body.name.trim(), email, body.password);
    return send(res, 201, { user: publicUser(q.byId.get(id)) }, { "Set-Cookie": startSession(req, res, id) });
  }

  if (route === "POST /api/login") {
    if (tooMany(ip)) return send(res, 429, { error: "Too many failed attempts. Try again in 15 minutes." });
    const body = await readJson(req);
    const row = typeof body.email === "string" ? q.byEmail.get(body.email.trim().toLowerCase()) : null;
    const ok = typeof body.password === "string" && checkPassword(body.password, row ? row.password_hash : DUMMY) && row;
    if (!ok) { noteFailure(ip); return send(res, 401, { error: "Wrong email or password." }); }
    return send(res, 200, { user: publicUser(row) }, { "Set-Cookie": startSession(req, res, row.id) });
  }

  if (route === "POST /api/logout") {
    const token = cookieOf(req, "nf_session");
    if (token) q.dropSession.run(sha(token));
    return send(res, 200, { ok: true }, { "Set-Cookie": sessionCookie(req, "", 0) });
  }

  // Everything below is admin only.
  if (url.pathname.startsWith("/api/admin/")) {
    if (!user) return send(res, 401, { error: "Please sign in." });
    if (user.role !== "admin") return send(res, 403, { error: "Admins only." });

    if (route === "GET /api/admin/users") return send(res, 200, { users: q.list.all() });

    if (route === "POST /api/admin/users") {
      const body = await readJson(req);
      const problem = validateAccount(body);
      if (problem) return send(res, 400, { error: problem });
      const role = body.role === "admin" ? "admin" : "customer";
      const email = body.email.trim().toLowerCase();
      if (q.byEmail.get(email)) return send(res, 409, { error: "That email is already registered." });
      createUser(body.name.trim(), email, body.password, role);
      return send(res, 201, { users: q.list.all() });
    }

    const match = /^\/api\/admin\/users\/(\d+)$/.exec(url.pathname);
    if (match) {
      const target = q.byId.get(Number(match[1]));
      if (!target) return send(res, 404, { error: "User not found." });
      if (target.id === user.id) return send(res, 400, { error: "You cannot change or delete your own account." });
      if (req.method === "PATCH") {
        const body = await readJson(req);
        if (!["admin", "customer"].includes(body.role)) return send(res, 400, { error: "Invalid role." });
        q.setRole.run(body.role, target.id);
        return send(res, 200, { users: q.list.all() });
      }
      if (req.method === "DELETE") { q.remove.run(target.id); return send(res, 200, { users: q.list.all() }); }
    }
  }
  return send(res, 404, { error: "Not found." });
}

/* ---------- Static files ---------- */
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".ico": "image/x-icon" };
const PUBLIC_DIRS = ["css", "js", "assets"];

function serveStatic(res, pathname) {
  const clean = path.posix.normalize(decodeURIComponent(pathname)).replace(/^\/+/, "") || "index.html";
  const top = clean.split("/")[0];
  if (clean !== "index.html" && !PUBLIC_DIRS.includes(top)) { res.writeHead(404); return res.end("Not found"); }
  const file = path.join(__dirname, clean);
  if (!file.startsWith(__dirname + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff" });
    res.end(data);
  });
}

/* ---------- Server ---------- */
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    q.purge.run(Date.now());
    if (url.pathname.startsWith("/api/")) return await api(req, res, url);
    if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405); return res.end(); }
    serveStatic(res, url.pathname);
  } catch (error) {
    if (!res.headersSent) send(res, error.status || 500, { error: error.status ? error.message : "Server error." });
    if (!error.status) console.error(error);
  }
});

server.listen(PORT, () => console.log(`NextFone running at http://localhost:${PORT}`));
module.exports = server;
