/* Product detail page with customer reviews */
(() => {
  const { esc, money, stars, toast, validate, formData } = NF.utils;

  NF.views.product = function product(root, id) {
    const p = NF.store.product(id);
    if (!p) { root.innerHTML = `<h1>Phone not found</h1><a href="#/shop">Back to shop</a>`; return; }
    const reviews = NF.store.state.reviews[p.id] || [];
    const { count, average } = NF.store.rating(p.id);

    root.innerHTML = `
      <p><a href="#/shop">← Back to shop</a></p>
      <div class="split split--detail">
        <figure class="figure">
          <div class="thumb thumb--big">${NF.utils.phoneImage(p)}</div>
          ${NF.config.photos[p.id]?.credit ? `<figcaption class="muted">Photo: ${esc(NF.config.photos[p.id].credit)}</figcaption>` : ""}
        </figure>
        <div>
          <span class="badge">${esc(p.grade)} condition</span>
          <h1>${esc(p.brand)} ${esc(p.model)} ${p.storage}GB</h1>
          <p class="muted">${count ? `<span class="stars">${stars(average)}</span> ${average.toFixed(1)} from ${count} review(s)` : "No reviews yet"}</p>
          <p class="price">${money(p.price)}${p.original > p.price ? `<s>${money(p.original)}</s>` : ""}</p>
          <p>${esc(NF.config.grades[p.grade])}</p>
          <ul><li>Battery health: ${p.battery}%</li><li>Storage: ${p.storage}GB</li><li>${p.stock ? `${p.stock} in stock` : "Out of stock"}</li></ul>
          <button class="btn btn--accent" data-add="${esc(p.id)}" ${p.stock ? "" : "disabled"}>${p.stock ? "Add to cart" : "Sold out"}</button>
        </div>
      </div>
      <section class="section split split--detail">
        <form class="panel" id="review-form" novalidate>
          <h2>Write a review</h2>
          <label class="field">Your name<input name="name" maxlength="40" value="${esc(NF.auth.user?.name || "")}"></label>
          <label class="field">Rating<select name="rating"><option value="">Choose…</option>${[5, 4, 3, 2, 1].map(n => `<option value="${n}">${n} star${n > 1 ? "s" : ""}</option>`).join("")}</select></label>
          <label class="field">Comment<textarea name="comment" rows="3" maxlength="400"></textarea></label>
          <p class="error" role="alert"></p>
          <button class="btn">Post review</button>
        </form>
        <div>
          <h2>Customer reviews</h2>
          ${reviews.map(r => `<article class="line"><div class="line__info"><strong>${esc(r.name)}</strong> <span class="stars" aria-label="${r.rating} of 5 stars">${stars(r.rating)}</span><br>${esc(r.comment)}</div><small class="muted">${esc(r.date)}</small></article>`).join("") || "<p class='muted'>Be the first to review this phone.</p>"}
        </div>
      </section>`;

    const form = root.querySelector("#review-form");
    form.addEventListener("submit", event => {
      event.preventDefault();
      const error = validate(form, {
        name: [v => v.length >= 2, "Enter your name."],
        rating: [v => v >= 1 && v <= 5, "Choose a rating."],
        comment: [v => v.length >= 5, "Write at least 5 characters."]
      });
      form.querySelector(".error").textContent = error;
      if (error) return;
      const data = formData(form);
      NF.store.addReview(p.id, { name: data.name, rating: Number(data.rating), comment: data.comment, date: new Date().toLocaleDateString() });
      toast("Review posted");
      product(root, id);
    });
  };
})();
