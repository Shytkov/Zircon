// Fills the "Otvorené" block on the home page from /api/hours (edited in /admin).
// The hours written in index.html stay as the fallback while loading or if the request fails.
(function () {
  var grid = document.getElementById('opening-hours');
  if (!grid) return;
  var names = ['Pondelok', 'Utorok', 'Streda', 'Štvrtok', 'Piatok', 'Sobota', 'Nedeľa'];

  function render(data) {
    if (!data || !Array.isArray(data.days) || data.days.length !== 7) return;
    var nodes = [];
    data.days.forEach(function (day, i) {
      var dt = document.createElement('dt');
      dt.textContent = names[i];
      var dd = document.createElement('dd');
      dd.textContent = day.closed ? 'neordinuje' : day.from + '-' + day.to;
      nodes.push(dt, dd);
    });
    grid.replaceChildren.apply(grid, nodes);
    grid.dataset.loaded = '';
  }

  fetch('/api/hours')
    .then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    })
    .then(render)
    .catch(function () {
      // Keep the hours from the HTML.
    });
})();
