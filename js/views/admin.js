/* Admin area: inventory and accounts. Needs an admin-role session from the server. */
(() => {
  const { esc, money, toast, validate, formData } = NF.utils;

  function gate(root) {
    const user = NF.auth.user;
    root.innerHTML = `<h1>Admin</h1><div class="panel">${user
      ? `<p>Signed in as ${esc(user.email)}, which is not an admin account.</p>`
      : `<p>Please sign in with an admin account.</p><a class="btn" href="#/account">Sign in</a>`}</div>`;
  }

  /** Account management table, loaded from the database through the API. */
  async function accounts(box) {
    const draw = users => {
      const me = NF.auth.user.id;
      box.innerHTML = `
        <h2>Accounts</h2>
        <div class="panel table-scroll"><table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Actions</th></tr></thead>
          <tbody>${users.map(u => `
            <tr data-id="${u.id}"><td>${esc(u.name)}${u.id === me ? " (you)" : ""}</td><td>${esc(u.email)}</td>
              <td><span class="badge">${esc(u.role)}</span></td><td>${esc(u.created_at.slice(0, 10))}</td>
              <td class="row">${u.id === me ? "" : `
                <button class="btn btn--ghost" data-role="${u.role === "admin" ? "customer" : "admin"}">${u.role === "admin" ? "Make customer" : "Make admin"}</button>
                <button class="btn btn--ghost" data-delete>Delete</button>`}</td></tr>`).join("")}</tbody></table></div>
        <form class="panel section" id="new-account" novalidate>
          <h2>Create an account</h2>
          <div class="row">
            <label class="field">Name<input name="name"></label>
            <label class="field">Email<input name="email" type="email"></label>
            <label class="field">Password (8+)<input name="password" type="password" autocomplete="new-password"></label>
            <label class="field">Role<select name="role"><option value="customer">Customer</option><option value="admin">Admin</option></select></label>
          </div>
          <p class="error" role="alert"></p><button class="btn">Create account</button>
        </form>`;

      const change = async (method, path, body) => {
        const { ok, data } = await NF.api(method, path, body);
        if (!ok) { toast(data.error || "Could not save"); return; }
        draw(data.users);
      };
      box.querySelector("tbody").addEventListener("click", event => {
        const row = event.target.closest("tr");
        if (event.target.dataset.role) change("PATCH", `/admin/users/${row.dataset.id}`, { role: event.target.dataset.role });
        if ("delete" in event.target.dataset && confirm("Delete this account?")) change("DELETE", `/admin/users/${row.dataset.id}`);
      });
      const form = box.querySelector("#new-account");
      form.addEventListener("submit", async event => {
        event.preventDefault();
        const error = validate(form, {
          name: [v => v.length >= 2, "Enter a name."],
          email: [v => /^\S+@\S+\.\S+$/.test(v), "Enter a valid email."],
          password: [v => v.length >= 8, "Password needs at least 8 characters."]
        });
        form.querySelector(".error").textContent = error;
        if (!error) {
          const { ok, data } = await NF.api("POST", "/admin/users", formData(form));
          if (ok) { toast("Account created"); draw(data.users); } else form.querySelector(".error").textContent = data.error;
        }
      });
    };
    const { ok, data } = await NF.api("GET", "/admin/users");
    if (ok) draw(data.users); else box.innerHTML = `<p class="error">${esc(data.error || "Could not load accounts")}</p>`;
  }

  NF.views.admin = function admin(root) {
    if (!NF.auth.isAdmin) { gate(root); return; }

    const { products, orders } = NF.store.state;
    const sales = orders.reduce((sum, o) => sum + o.total, 0);
    root.innerHTML = `
      <h1>Inventory</h1>
      <p>${products.length} listings · ${products.reduce((s, p) => s + p.stock, 0)} units in stock · ${orders.length} orders · ${money(sales)} in simulated sales</p>
      <div class="panel table-scroll"><table>
        <thead><tr><th>Phone</th><th>Grade</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
        <tbody>${products.map(p => `
          <tr data-id="${esc(p.id)}">
            <td>${esc(p.brand)} ${esc(p.model)} ${p.storage}GB</td><td>${esc(p.grade)}</td>
            <td><input name="price" type="number" min="1" value="${p.price}" aria-label="Price of ${esc(p.model)}"></td>
            <td><input name="stock" type="number" min="0" value="${p.stock}" aria-label="Stock of ${esc(p.model)}"></td>
            <td class="row"><button class="btn" data-action="save">Save</button><button class="btn btn--ghost" data-action="delete">Delete</button></td>
          </tr>`).join("")}</tbody></table></div>
      <form class="panel section" id="add" novalidate>
        <h2>Add a phone</h2>
        <div class="row">
          <label class="field">Brand<input name="brand"></label>
          <label class="field">Model<input name="model"></label>
          <label class="field">Storage (GB)<input name="storage" type="number"></label>
          <label class="field">Condition<select name="grade">${Object.keys(NF.config.grades).map(g => `<option>${g}</option>`).join("")}</select></label>
          <label class="field">Price<input name="price" type="number"></label>
          <label class="field">Stock<input name="stock" type="number"></label>
          <label class="field">Battery %<input name="battery" type="number"></label>
          <label class="field">Colour<input name="color" type="color" value="#0f766e"></label>
        </div>
        <p class="error" role="alert"></p><button class="btn btn--accent">Add phone</button>
      </form>
      <section class="section" id="accounts"><p class="muted">Loading accounts…</p></section>
      <p class="section"><button class="btn btn--ghost" id="reset">Reset inventory, orders and reviews</button></p>`;
    accounts(root.querySelector("#accounts"));

    const whole = (value, min) => value !== "" && Number.isInteger(Number(value)) && Number(value) >= min;

    root.querySelector("tbody").addEventListener("click", event => {
      const { action } = event.target.dataset;
      if (!action) return;
      const row = event.target.closest("tr");
      if (action === "delete") {
        if (!confirm("Delete this listing?")) return;
        NF.store.removeProduct(row.dataset.id);
      } else {
        const price = row.querySelector("[name=price]").value;
        const stock = row.querySelector("[name=stock]").value;
        if (!whole(price, 1) || !whole(stock, 0)) { toast("Enter a valid price and stock"); return; }
        NF.store.upsertProduct({ ...NF.store.product(row.dataset.id), price: Number(price), stock: Number(stock) });
        toast("Saved");
      }
      NF.updateHeader();
      admin(root);
    });

    const form = root.querySelector("#add");
    form.addEventListener("submit", event => {
      event.preventDefault();
      const error = validate(form, {
        brand: [v => v, "Enter a brand."], model: [v => v, "Enter a model."],
        storage: [v => whole(v, 1), "Enter the storage size."],
        price: [v => whole(v, 1), "Enter a price."], stock: [v => whole(v, 0), "Enter the stock."],
        battery: [v => whole(v, 1) && v <= 100, "Battery health must be 1 to 100."]
      });
      form.querySelector(".error").textContent = error;
      if (error) return;
      const data = formData(form);
      ["storage", "price", "stock", "battery"].forEach(key => { data[key] = Number(data[key]); });
      NF.store.upsertProduct({ ...data, id: "p" + Date.now(), original: data.price });
      toast("Phone added");
      admin(root);
    });

    root.querySelector("#reset").addEventListener("click", () => {
      if (!confirm("Reset inventory, orders and reviews in this browser? Accounts are not affected.")) return;
      NF.store.reset(); NF.updateHeader(); admin(root);
    });
  };
})();
