/* Router, header behaviour and start-up */
(() => {
  const root = document.getElementById("main");
  const themeButton = document.getElementById("theme-toggle");

  NF.updateHeader = () => {
    document.getElementById("cart-count").textContent =
      NF.store.cartItems().reduce((sum, i) => sum + i.qty, 0);
    document.getElementById("account-link").textContent =
      NF.auth.user?.name.split(" ")[0] || "Sign in";
  };

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    themeButton.textContent = theme === "dark" ? "Light mode" : "Dark mode";
  }

  function route() {
    if (location.hash === "#main") return; // skip link, not a page
    const [name = "", param] = location.hash.replace(/^#\/?/, "").split("/");
    const page = name || "home";
    const view = Object.hasOwn(NF.views, page) ? NF.views[page] : NF.views.home;
    view(root, param);
    document.querySelectorAll(".nav a").forEach(link => {
      const current = link.getAttribute("href") === `#/${name}`;
      if (current) link.setAttribute("aria-current", "page"); else link.removeAttribute("aria-current");
    });
    window.scrollTo(0, 0);
  }

  // One delegated handler covers every "Add to cart" button.
  root.addEventListener("click", event => {
    const button = event.target.closest("[data-add]");
    if (!button) return;
    NF.utils.toast(NF.store.addToCart(button.dataset.add) ? "Added to cart" : "No more stock available");
    NF.updateHeader();
  });

  document.getElementById("search-form").addEventListener("submit", event => {
    event.preventDefault();
    NF.search(document.getElementById("search-input").value.trim());
    if (location.hash === "#/shop") route(); else location.hash = "#/shop";
  });

  themeButton.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    NF.store.state.theme = next;
    NF.store.save();
    applyTheme(next);
  });

  window.addEventListener("hashchange", route);
  applyTheme(NF.store.state.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  NF.auth.load().then(() => { NF.updateHeader(); route(); });
})();
