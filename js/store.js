/* App state and business rules. Data persists in this browser via localStorage. */
NF.store = (() => {
  const KEY = "nextfone-v1";
  const fresh = () => ({
    products: structuredClone(NF.seedProducts),
    cart: {}, orders: [], reviews: {}, theme: null
  });

  let state = fresh();
  try { state = { ...state, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* use defaults */ }

  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage unavailable */ }
  };

  const product = id => state.products.find(p => p.id === id);

  const cartItems = () => Object.entries(state.cart)
    .map(([id, qty]) => ({ product: product(id), qty }))
    .filter(item => item.product && item.qty > 0);

  /** Set a cart quantity, always kept between 0 and available stock. */
  function setQty(id, qty) {
    const stock = product(id)?.stock ?? 0;
    const next = Math.max(0, Math.min(stock, Math.floor(qty) || 0));
    if (next) state.cart[id] = next; else delete state.cart[id];
    save();
    return next;
  }

  function addToCart(id) {
    const before = state.cart[id] || 0;
    return setQty(id, before + 1) > before;
  }

  function totals(voucher = "") {
    const subtotal = cartItems().reduce((sum, i) => sum + i.product.price * i.qty, 0);
    const rate = NF.config.vouchers[voucher.toUpperCase()] || 0;
    const discount = Math.round(subtotal * rate);
    const free = subtotal === 0 || subtotal - discount >= NF.config.freeShippingFrom;
    const shipping = free ? 0 : NF.config.shippingFee;
    return { subtotal, discount, shipping, total: subtotal - discount + shipping };
  }

  /** Create an order from the cart and reduce stock. */
  function placeOrder(details, voucher) {
    // Clamp again in case stock changed since the item was added.
    Object.entries(state.cart).forEach(([id, qty]) => setQty(id, qty));
    const items = cartItems();
    if (!items.length) return null;
    const order = {
      id: "NF-" + Date.now().toString(36).toUpperCase(),
      date: new Date().toISOString(),
      user: NF.auth.user?.email ?? null,
      ...details,
      items: items.map(i => ({ name: `${i.product.model} ${i.product.storage}GB`, price: i.product.price, qty: i.qty })),
      ...totals(voucher)
    };
    items.forEach(i => { i.product.stock -= i.qty; });
    state.orders.unshift(order);
    state.cart = {};
    save();
    return order;
  }

  function addReview(id, review) {
    (state.reviews[id] ||= []).unshift(review);
    save();
  }

  function rating(id) {
    const list = state.reviews[id] || [];
    return { count: list.length, average: list.reduce((s, r) => s + r.rating, 0) / (list.length || 1) };
  }

  function upsertProduct(item) {
    const index = state.products.findIndex(p => p.id === item.id);
    if (index >= 0) state.products[index] = item; else state.products.push(item);
    if (state.cart[item.id]) setQty(item.id, state.cart[item.id]);
    save();
  }

  function removeProduct(id) {
    state.products = state.products.filter(p => p.id !== id);
    delete state.cart[id];
    save();
  }

  function reset() { const { theme } = state; state = { ...fresh(), theme }; save(); }

  return {
    get state() { return state; },
    save, product, cartItems, setQty, addToCart, totals, placeOrder,
    addReview, rating, upsertProduct, removeProduct, reset
  };
})();
