/* Sign in, register and sign out. Accounts live in the server database. */
(() => {
  const { esc, toast, validate, formData } = NF.utils;

  NF.views.account = function account(root) {
    const refresh = () => { NF.updateHeader(); account(root); };
    const user = NF.auth.user;

    if (user) {
      root.innerHTML = `
        <h1>Hello, ${esc(user.name)}</h1>
        <p>${esc(user.email)} <span class="badge">${user.role === "admin" ? "Admin" : "Customer"}</span></p>
        <div class="row"><a class="btn" href="#/orders">My orders</a>
          ${NF.auth.isAdmin ? `<a class="btn btn--accent" href="#/admin">Admin dashboard</a>` : ""}
          <button class="btn btn--ghost" id="sign-out">Sign out</button></div>`;
      root.querySelector("#sign-out").addEventListener("click", async () => { await NF.auth.signOut(); refresh(); });
      return;
    }

    root.innerHTML = `
      <h1>Your account</h1>
      <p class="muted">Admins sign in here too and are taken to the dashboard.</p>
      <div class="split split--detail">
        <form class="panel" id="login" novalidate>
          <h2>Sign in</h2>
          <label class="field">Email<input name="email" type="email" autocomplete="username"></label>
          <label class="field">Password<input name="password" type="password" autocomplete="current-password"></label>
          <p class="error" role="alert"></p><button class="btn">Sign in</button>
        </form>
        <form class="panel" id="register" novalidate>
          <h2>Create account</h2>
          <label class="field">Name<input name="name" autocomplete="name"></label>
          <label class="field">Email<input name="email" type="email" autocomplete="email"></label>
          <label class="field">Password (8+ characters)<input name="password" type="password" autocomplete="new-password"></label>
          <label class="field">Confirm password<input name="confirm" type="password" autocomplete="new-password"></label>
          <p class="error" role="alert"></p><button class="btn btn--accent">Register</button>
        </form>
      </div>`;

    const emailRule = [v => /^\S+@\S+\.\S+$/.test(v), "Enter a valid email address."];

    const handle = (selector, path, rules) => {
      const form = root.querySelector(selector);
      form.addEventListener("submit", async event => {
        event.preventDefault();
        const show = message => { form.querySelector(".error").textContent = message; };
        const error = validate(form, rules);
        show(error);
        if (error) return;
        const { name, email, password } = formData(form);
        const button = form.querySelector("button");
        button.disabled = true;
        const failure = await NF.auth.submit(path, { name, email, password });
        button.disabled = false;
        if (failure) { show(failure); return; }
        toast("Signed in");
        if (NF.auth.isAdmin) { NF.updateHeader(); location.hash = "#/admin"; } else refresh();
      });
    };

    handle("#login", "/login", { email: emailRule, password: [v => v, "Enter your password."] });
    handle("#register", "/register", {
      name: [v => v.length >= 2, "Enter your name."],
      email: emailRule,
      password: [v => v.length >= 8, "Password needs at least 8 characters."],
      confirm: [(v, all) => v === all.password, "Passwords do not match."]
    });
  };
})();
