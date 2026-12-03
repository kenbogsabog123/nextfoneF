/* Home page, product cards, and the shop page with search, filters and sorting */
(() => {
  const { esc, money, stars, phoneArt } = NF.utils;
  const filters = { q: "", brand: "", grade: "", max: "", sort: "featured" };

  function card(p) {
    const { count, average } = NF.store.rating(p.id);
    return `
      <article class="card">
        <a class="thumb" href="#/product/${esc(p.id)}" aria-label="View ${esc(p.model)}">${NF.utils.phoneImage(p)}</a>
        <span><span class="badge">${esc(p.grade)}</span> <small class="muted">${esc(p.brand)}</small></span>
        <h3><a href="#/product/${esc(p.id)}">${esc(p.model)} ${p.storage}GB</a></h3>
        <small class="muted">${count ? `<span class="stars">${stars(average)}</span> (${count})` : "No reviews yet"}</small>
        <div class="price">${money(p.price)}${p.original > p.price ? `<s>${money(p.original)}</s>` : ""}</div>
        <button class="btn" data-add="${esc(p.id)}" ${p.stock ? "" : "disabled"}>${p.stock ? "Add to cart" : "Sold out"}</button>
      </article>`;
  }

  const brands = () => [...new Set(NF.store.state.products.map(p => p.brand))].sort();

  function home(root) {
    const deals = NF.store.state.products.filter(p => p.stock)
      .sort((a, b) => (b.original - b.price) - (a.original - a.price)).slice(0, 4);
    root.innerHTML = `
      <section class="hero">
        <div>
          <h1>A second life for great phones.</h1>
          <p>Refurbished and second-hand phones, graded clearly so you know what you are getting.</p>
          <div class="row"><a class="btn btn--accent" href="#/shop">Shop phones</a><a class="btn btn--ghost" href="#/grades">How grading works</a></div>
        </div>
        ${phoneArt("#0f766e")}
      </section>
      <section class="section">
        <h2>Shop by brand</h2>
        <div class="chips">${brands().map(b => `<button class="chip" data-brand="${esc(b)}">${esc(b)}</button>`).join("")}</div>
      </section>
      <section class="section">
        <h2>Biggest savings</h2>
        <div class="grid">${deals.map(card).join("")}</div>
      </section>`;
    root.querySelectorAll("[data-brand]").forEach(button => button.addEventListener("click", () => {
      Object.assign(filters, { q: "", grade: "", max: "", brand: button.dataset.brand });
      location.hash = "#/shop";
    }));
  }

  function matches() {
    const words = filters.q.toLowerCase().split(/\s+/).filter(Boolean);
    const list = NF.store.state.products.filter(p => {
      const text = `${p.brand} ${p.model} ${p.storage}gb`.toLowerCase();
      return words.every(w => text.includes(w))
        && (!filters.brand || p.brand === filters.brand)
        && (!filters.grade || p.grade === filters.grade)
        && (!filters.max || p.price <= Number(filters.max));
    });
    const order = { low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price,
      rating: (a, b) => NF.store.rating(b.id).average - NF.store.rating(a.id).average };
    return order[filters.sort] ? list.sort(order[filters.sort]) : list;
  }

  function shop(root) {
    const option = (value, label, current) =>
      `<option value="${esc(value)}" ${value === current ? "selected" : ""}>${esc(label)}</option>`;
    root.innerHTML = `
      <h1>Shop phones</h1>
      <div class="split">
        <form class="panel" id="filters">
          <label class="field">Search<input name="q" type="search" value="${esc(filters.q)}"></label>
          <label class="field">Brand<select name="brand">${option("", "All brands", filters.brand)}${brands().map(b => option(b, b, filters.brand)).join("")}</select></label>
          <label class="field">Condition<select name="grade">${option("", "Any condition", filters.grade)}${Object.keys(NF.config.grades).map(g => option(g, g, filters.grade)).join("")}</select></label>
          <label class="field">Maximum price<input name="max" type="number" min="0" step="500" value="${esc(filters.max)}"></label>
          <label class="field">Sort by<select name="sort">${[["featured", "Featured"], ["low", "Price: low to high"], ["high", "Price: high to low"], ["rating", "Top rated"]].map(([v, l]) => option(v, l, filters.sort)).join("")}</select></label>
          <button class="btn btn--ghost" type="button" id="clear">Clear filters</button>
        </form>
        <section aria-live="polite"><p class="muted" id="result-count"></p><div class="grid" id="results"></div></section>
      </div>`;
    const form = root.querySelector("#filters");
    const draw = () => {
      const list = matches();
      root.querySelector("#result-count").textContent = `${list.length} phone${list.length === 1 ? "" : "s"} found`;
      root.querySelector("#results").innerHTML = list.map(card).join("") || "<p>No phones match. Try clearing a filter.</p>";
    };
    form.addEventListener("input", () => { Object.assign(filters, NF.utils.formData(form)); draw(); });
    form.addEventListener("submit", e => e.preventDefault());
    root.querySelector("#clear").addEventListener("click", () => {
      Object.assign(filters, { q: "", brand: "", grade: "", max: "", sort: "featured" });
      shop(root);
    });
    draw();
  }

  function search(term) { Object.assign(filters, { q: term, brand: "", grade: "", max: "" }); }

  Object.assign(NF.views, { home, shop });
  NF.search = search;
})();
