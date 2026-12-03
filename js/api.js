/* Talks to the account API on the server and remembers who is signed in. */
NF.api = async (method, path, body) => {
  try {
    const res = await fetch("/api" + path, {
      method, credentials: "same-origin",
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: { error: "Cannot reach the server. Is it running?" } };
  }
};

NF.auth = {
  user: null, // { id, name, email, role } or null
  async load() { this.user = (await NF.api("GET", "/me")).data.user ?? null; },
  /** Returns an error message, or "" on success. */
  async submit(path, body) {
    const { ok, data } = await NF.api("POST", path, body);
    if (ok) this.user = data.user;
    return ok ? "" : data.error || "Something went wrong.";
  },
  async signOut() { await NF.api("POST", "/logout", {}); this.user = null; },
  get isAdmin() { return this.user?.role === "admin"; }
};
