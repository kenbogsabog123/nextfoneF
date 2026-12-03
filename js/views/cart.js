/* Cart, checkout with payment simulation, and order history */
(() => {
  const { esc, money, toast, validate, formData } = NF.utils;
  let voucher = "";

  const summary = () => {
    const t = NF.store.totals(voucher);
    return `<dl class="totals">
      <dt>Subtotal</dt><dd>${money(t.subtotal)}</dd>
      <dt>Discount</dt><dd>−${money(t.discount)}</dd>
      <dt>Shipping</dt><dd>${t.shipping ? money(t.shipping) : "Free"}</dd>
      <dt class="grand">Total</dt><dd class="grand">${money(t.total)}</dd></dl>`;
  };

  function cart(root) {
    const items = NF.store.cartItems();
    if (!items.length) {
      root.innerHTML = `<h1>Your cart is empty</h1><a class="btn" href="#/shop">Browse phones</a>`;
      return;
    }
    root.innerHTML = `
      <h1>Your cart</h1>
      <div class="split split--checkout">
        <div class="panel">${items.map(({ product: p, qty }) => `
          <div class="line">
            <div class="thumb">${NF.utils.phoneImage(p)}</div>
            <div class="line__info"><strong>${esc(p.model)} ${p.storage}GB</strong><br><small class="muted">${esc(p.grade)} · ${money(p.price)} each</small></div>
            <input class="qty" type="number" min="1" max="${p.stock}" value="${qty}" data-qty="${esc(p.id)}" aria-label="Quantity of ${esc(p.model)}">
            <strong>${money(p.price * qty)}</strong>
            <button class="btn btn--ghost" data-remove="${esc(p.id)}">Remove</button>
          </div>`).join("")}</div>
        <aside class="panel">
          <h2>Summary</h2>
          <form id="voucher-form" class="row"><label class="field">Voucher code<input name="code" value="${esc(voucher)}"></label><button class="btn btn--ghost">Apply</button></form>
          ${summary()}
          <a class="btn btn--accent" href="#/checkout">Proceed to checkout</a>
        </aside>
      </div>`;

    const redraw = () => { cart(root); NF.updateHeader(); };
    root.querySelectorAll("[data-qty]").forEach(input => input.addEventListener("change", () => {
      NF.store.setQty(input.dataset.qty, Math.max(1, Number(input.value)));
      redraw();
    }));
    root.querySelectorAll("[data-remove]").forEach(button => button.addEventListener("click", () => {
      NF.store.setQty(button.dataset.remove, 0);
      redraw();
    }));
    root.querySelector("#voucher-form").addEventListener("submit", event => {
      event.preventDefault();
      const code = formData(event.target).code.toUpperCase();
      voucher = NF.config.vouchers[code] ? code : "";
      toast(voucher ? "Voucher applied" : "That voucher code is not valid");
      cart(root);
    });
  }

  /** True when the MM/YY expiry is a real month that has not passed. */
  const futureExpiry = value => {
    const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(value);
    return !!match && new Date(2000 + Number(match[2]), Number(match[1]), 1) > new Date();
  };

  function checkout(root) {
    if (!NF.store.cartItems().length) { cart(root); return; }
    const user = NF.auth.user;
    root.innerHTML = `
      <h1>Checkout</h1>
      <div class="split split--checkout">
        <form class="panel" id="checkout-form" novalidate>
          <h2>Delivery details</h2>
          <label class="field">Full name<input name="name" autocomplete="name" value="${esc(user?.name || "")}"></label>
          <div class="row">
            <label class="field">Email<input name="email" type="email" autocomplete="email" value="${esc(user?.email || "")}"></label>
            <label class="field">Mobile number<input name="phone" inputmode="tel" placeholder="09171234567"></label>
          </div>
          <label class="field">Address<textarea name="address" rows="2" autocomplete="street-address"></textarea></label>
          <h2>Payment (simulation)</h2>
          <p class="muted">Do not enter real card details. Test card: ${NF.config.testCard}, any future date, any 3 digits.</p>
          <div class="row">
            <label><input type="radio" name="method" value="Card" checked> Card</label>
            <label><input type="radio" name="method" value="E-wallet"> E-wallet</label>
            <label><input type="radio" name="method" value="Cash on delivery"> Cash on delivery</label>
          </div>
          <div class="row" id="card-fields">
            <label class="field">Card number<input name="card" inputmode="numeric" autocomplete="off" maxlength="19"></label>
            <label class="field">Expiry (MM/YY)<input name="expiry" autocomplete="off" maxlength="5"></label>
            <label class="field">CVC<input name="cvc" inputmode="numeric" autocomplete="off" maxlength="3"></label>
          </div>
          <p class="error" role="alert"></p>
          <button class="btn btn--accent">Place order</button>
        </form>
        <aside class="panel"><h2>Order summary</h2>
          ${NF.store.cartItems().map(i => `<p>${i.qty} × ${esc(i.product.model)} <span class="muted">${money(i.product.price * i.qty)}</span></p>`).join("")}
          ${summary()}</aside>
      </div>`;

    const form = root.querySelector("#checkout-form");
    const byCard = () => form.elements.method.value === "Card";
    form.addEventListener("change", () => { root.querySelector("#card-fields").hidden = !byCard(); });
    form.addEventListener("submit", event => {
      event.preventDefault();
      const rules = {
        name: [v => v.length >= 2, "Enter your full name."],
        email: [v => /^\S+@\S+\.\S+$/.test(v), "Enter a valid email address."],
        phone: [v => /^(\+?63|0)9\d{9}$/.test(v.replace(/[\s-]/g, "")), "Enter a valid mobile number, e.g. 09171234567."],
        address: [v => v.length >= 10, "Enter your complete address."]
      };
      if (byCard()) Object.assign(rules, {
        card: [v => v.replace(/\s/g, "") === NF.config.testCard, "Payment declined. Use the test card shown above."],
        expiry: [futureExpiry, "Enter a future expiry date as MM/YY."],
        cvc: [v => /^\d{3}$/.test(v), "Enter the 3-digit CVC."]
      });
      const error = validate(form, rules);
      form.querySelector(".error").textContent = error;
      if (error) return;

      const button = form.querySelector("button");
      button.disabled = true;
      button.textContent = "Processing payment…";
      const { name, email, phone, address, method } = formData(form); // card data is never stored
      setTimeout(() => {
        if (!form.isConnected) return; // visitor left the page: cancel
        const order = NF.store.placeOrder({ name, email, phone, address, method }, voucher);
        voucher = "";
        NF.updateHeader();
        if (order) location.hash = `#/orders/${order.id}`;
      }, 1200);
    });
  }

  function orders(root, id) {
    const email = NF.auth.user?.email;
    const mine = NF.store.state.orders.filter(o => (email && o.user === email) || o.id === id);
    root.innerHTML = `
      <h1>${id ? "Thank you! Your order is confirmed" : "My orders"}</h1>
      ${mine.filter(o => !id || o.id === id).map(o => `
        <article class="panel section">
          <h2>${esc(o.id)}</h2>
          <p class="muted">${new Date(o.date).toLocaleString()} · ${esc(o.method)}</p>
          <p>Deliver to ${esc(o.name)}, ${esc(o.address)}</p>
          <ul>${o.items.map(i => `<li>${i.qty} × ${esc(i.name)} (${money(i.price * i.qty)})</li>`).join("")}</ul>
          <p>Discount ${money(o.discount)} · Shipping ${money(o.shipping)} · <strong>Total ${money(o.total)}</strong></p>
        </article>`).join("") || "<p>No orders yet.</p>"}
      <p class="section"><a class="btn" href="#/shop">Continue shopping</a></p>`;
  }

  Object.assign(NF.views, { cart, checkout, orders });
})();
