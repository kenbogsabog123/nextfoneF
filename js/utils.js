/* Small helpers shared by all views */
NF.utils = {
  /** Escape any user-entered text before it goes into innerHTML. */
  esc: value => String(value ?? "").replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])),

  money: amount => new Intl.NumberFormat(NF.config.locale, {
    style: "currency", currency: NF.config.currency, maximumFractionDigits: 0
  }).format(amount),

  stars: n => "★".repeat(Math.round(n)) + "☆".repeat(5 - Math.round(n)),

  /** Generic phone illustration, so no external images are needed. */
  phoneArt: color => `
    <svg viewBox="0 0 100 190" aria-hidden="true">
      <rect x="4" y="2" width="92" height="186" rx="18" fill="${/^#[0-9a-f]{6}$/i.test(color) ? color : "#555e6e"}"/>
      <rect x="10" y="8" width="80" height="174" rx="13" fill="#101918"/>
      <rect x="36" y="14" width="28" height="7" rx="3.5" fill="#000"/>
      <path d="M10 130 Q50 80 90 105 V169 Q90 182 77 182 H23 Q10 182 10 169Z" fill="${/^#[0-9a-f]{6}$/i.test(color) ? color : "#555e6e"}" opacity=".7"/>
    </svg>`,

  /** The product's photo if one is set in config, otherwise the drawing. */
  phoneImage(p) {
    const src = NF.config.photos[p.id]?.src;
    return src
      ? `<img src="${NF.utils.esc(src)}" alt="${NF.utils.esc(p.model)}">`
      : NF.utils.phoneArt(p.color);
  },

  toast(message) {
    const box = document.getElementById("toast");
    box.textContent = message;
    box.classList.add("is-visible");
    clearTimeout(NF.utils.toastTimer);
    NF.utils.toastTimer = setTimeout(() => box.classList.remove("is-visible"), 2200);
  },

  formData: form => Object.fromEntries(
    [...new FormData(form)].map(([key, value]) => [key, String(value).trim()])),

  /** Mark invalid fields and return the first error message (or ""). */
  validate(form, rules) {
    const data = NF.utils.formData(form);
    let first = "";
    for (const [name, [test, message]] of Object.entries(rules)) {
      const field = form.elements[name];
      const ok = test(data[name] ?? "", data);
      field.setAttribute?.("aria-invalid", String(!ok));
      if (!ok && !first) { first = message; field.focus?.(); }
    }
    return first;
  },

  async hash(text) {
    if (!window.crypto?.subtle) return btoa(encodeURIComponent(text));
    const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join("");
  }
};
