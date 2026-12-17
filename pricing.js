// Renders the price list on /cennik/ from /api/prices (edited in /admin).
(function () {
  var list = document.getElementById('pricing-list');
  var nav = document.getElementById('pricing-nav');
  var info = document.getElementById('pricing-note');
  var dateEl = document.getElementById('pricing-date');
  if (!list) return;

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function slug(text, i) {
    return 'kategoria-' + (i + 1);
  }

  function table(cat) {
    var twoCols = cat.items.some(function (item) {
      return item.price2;
    });
    var wrap = el('div', 'price-table__wrap');
    var t = el('table', 'price-table' + (twoCols ? ' price-table--two' : ''));
    var head = el('tr');
    head.append(el('th', 'price-table__name', 'Výkon'));
    if (twoCols) {
      head.append(
        el('th', 'price-table__price', 'Poistenec'),
        el('th', 'price-table__price', 'Priama platba'),
      );
    } else {
      head.append(el('th', 'price-table__price', 'Cena'));
    }
    var thead = el('thead');
    thead.append(head);
    var tbody = el('tbody');
    cat.items.forEach(function (item) {
      var tr = el('tr');
      var name = el('td', 'price-table__name');
      name.append(el('span', 'price-table__title', item.name));
      if (item.note) name.append(el('span', 'price-table__note', item.note));
      tr.append(name, el('td', 'price-table__price', item.price || '—'));
      if (twoCols) tr.append(el('td', 'price-table__price', item.price2 || item.price || '—'));
      tbody.append(tr);
    });
    t.append(thead, tbody);
    wrap.append(t);
    return wrap;
  }

  // Filter: show one category (or all). The choice is kept in the URL hash, e.g. /cennik/#kategoria-3.
  function chip(label, id) {
    var b = el('button', 'pricing__chip', label);
    b.type = 'button';
    b.dataset.filter = id;
    return b;
  }

  function applyFilter(id) {
    var groups = list.querySelectorAll('.price-group');
    var exists = Array.prototype.some.call(groups, function (g) {
      return g.id === id;
    });
    if (!exists) id = 'all';
    Array.prototype.forEach.call(groups, function (g) {
      g.hidden = id !== 'all' && g.id !== id;
    });
    Array.prototype.forEach.call(nav.children, function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.filter === id));
    });
  }

  nav.addEventListener('click', function (e) {
    var b = e.target.closest('[data-filter]');
    if (!b) return;
    var id = b.dataset.filter;
    history.replaceState(null, '', id === 'all' ? location.pathname : '#' + id);
    applyFilter(id);
  });

  window.addEventListener('hashchange', function () {
    applyFilter(location.hash.slice(1) || 'all');
  });

  function render(data) {
    list.replaceChildren();
    nav.replaceChildren(chip('Všetko', 'all'));
    (data.categories || []).forEach(function (cat, i) {
      if (!cat.items || !cat.items.length) return;
      var id = slug(cat.title, i);
      var section = el('section', 'price-group');
      section.id = id;
      section.append(el('h2', 'price-group__title', cat.title), table(cat));
      list.append(section);
      nav.append(chip(cat.title, id));
    });
    if (!list.children.length) list.append(el('p', 'pricing__empty', 'Cenník pripravujeme.'));
    nav.hidden = nav.children.length < 3;
    applyFilter(location.hash.slice(1) || 'all');
    var notes = [
      'Všetky ceny sú uvedené v eurách.',
      'Ak je namiesto sumy pomlčka (—), táto hodnota v cenníku nie je stanovená.',
      'Výšku úhrady od poisťovne a konečnú cenu vašej liečby vám potvrdíme priamo v ambulancii.',
    ];
    if (data.note) notes.unshift(data.note);
    var ul = document.getElementById('pricing-note-list');
    ul.replaceChildren();
    notes.forEach(function (text) {
      ul.append(el('li', null, text));
    });
    info.hidden = false;
    var updated = data.updatedAt && new Date(data.updatedAt);
    if (updated && !isNaN(updated)) {
      dateEl.textContent =
        'Aktualizované ' +
        updated.toLocaleDateString('sk-SK', { day: 'numeric', month: 'numeric', year: 'numeric' });
      dateEl.hidden = false;
    }
  }

  fetch('/api/prices')
    .then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    })
    .then(render)
    .catch(function () {
      // The clinic's phone as the page shows it (from /admin via contacts.js), fallback written here.
      var tel = document.querySelector('a[href^="tel:"]');
      var phone = tel ? tel.textContent.replace(/\u00a0/g, ' ').trim() : '+421 951 486 925';
      list.replaceChildren(
        el('p', 'pricing__empty', 'Cenník sa nepodarilo načítať. Zavolajte nám prosím na ' + phone + '.'),
      );
    });
})();
