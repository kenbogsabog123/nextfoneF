/* Static information pages */
(() => {
  const { esc } = NF.utils;
  const silhouette = "data:image/svg+xml," + encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='38' r='20' fill='#7d938d'/><path d='M12 100a38 34 0 0 1 76 0z' fill='#7d938d'/></svg>");

  NF.views.grades = root => {
    root.innerHTML = `<h1>Condition grades</h1><div class="grid">${Object.entries(NF.config.grades)
      .map(([name, text]) => `<article class="panel"><h2>${esc(name)}</h2><p>${esc(text)}</p></article>`).join("")}</div>`;
  };

  NF.views.about = root => {
    root.innerHTML = `<h1>About the Developers</h1><div class="grid">${NF.config.developers.map(d => `
      <article class="panel">
        <img class="avatar" src="${esc(d.photo || silhouette)}" alt="Photo of ${esc(d.name)}">
        <h2>${esc(d.name)}</h2><p><span class="badge">${esc(d.role)}</span></p><p>${esc(d.bio)}</p>
      </article>`).join("")}</div>`;
  };
})();
