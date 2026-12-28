// Renders the full price list and selected service prices from /api/prices.
(function () {
  var list = document.getElementById('pricing-list');
  var nav = document.getElementById('pricing-nav');
  var info = document.getElementById('pricing-note');
  var dateEl = document.getElementById('pricing-date');
  if (!list) {
    var service = document.querySelector('[data-service-price-items]');
    if (service) {
      var status = service.querySelector('[role="status"]');
      status.textContent = 'Načítavame ceny…';
      var names = JSON.parse(service.dataset.servicePriceItems).map(normalize);
      loadPrices()
        .then(function (data) {
          var items = (data.categories || []).flatMap(function (category) {
            return category.items || [];
          });
          var selected = names
            .map(function (name) {
              return items.find(function (item) {
                return normalize(item.name) === name;
              });
            })
            .filter(Boolean);
          if (selected.length) service.replaceChildren(table({ items: selected }));
          else status.textContent = 'Ceny výplní momentálne nie sú v cenníku uvedené.';
        })
        .catch(function () {
          status.textContent = 'Ceny sa nepodarilo načítať. Otvorte cenník alebo nás kontaktujte.';
        });
    }
    return;
  }
  var search = document.querySelector('.price-search');
  var query = document.getElementById('price-query');
  var count = document.getElementById('price-query-count');
  var empty = el('div', 'price-search__empty');
  var clear = el('button', 'btn btn--ghost', 'Vymazať vyhľadávanie');
  clear.type = 'button';
  empty.hidden = true;
  empty.append(el('p', null, 'Nenašli sme žiadny výkon. Skúste iný výraz alebo kategóriu.'), clear);

  function normalize(value) {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{Mark}/gu, '');
  }

  function searchable(item) {
    var name = normalize(item.name);
    var aliases = name.includes('vypln') ? ' plomba plomby' : '';
    if (name.includes('endodon')) aliases += ' korenove kanaliky';
    if (name.includes('rontgen') || name.includes('rtg snimok')) aliases += ' rontgen rtg';
    return name + aliases;
  }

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
      tr.dataset.search = searchable(item);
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
    var terms = normalize(query.value).trim().split(/\s+/).filter(Boolean);
    var matches = 0;
    groups.forEach(function (group) {
      var inCategory = id === 'all' || group.id === id;
      var groupMatches = 0;
      group.querySelectorAll('tbody tr').forEach(function (row) {
        row.hidden = !terms.every(function (term) {
          return row.dataset.search.includes(term);
        });
        if (!row.hidden) groupMatches += 1;
      });
      group.hidden = !inCategory || (terms.length > 0 && !groupMatches);
      if (inCategory) matches += groupMatches;
    });
    count.hidden = !terms.length;
    count.textContent = 'Počet výsledkov: ' + matches;
    empty.hidden = !terms.length || matches > 0;
    Array.prototype.forEach.call(nav.children, function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.filter === id));
    });
  }

  nav.addEventListener('click', function (e) {
    var b = e.target.closest('[data-filter]');
    if (!b) return;
    var id = b.dataset.filter;
    history.replaceState(null, '', id === 'all' ? location.pathname + location.search : '#' + id);
    applyFilter(id);
  });

  window.addEventListener('hashchange', function () {
    applyFilter(location.hash.slice(1) || 'all');
  });

  query.addEventListener('input', function () {
    applyFilter(location.hash.slice(1) || 'all');
  });
  clear.addEventListener('click', function () {
    query.value = '';
    applyFilter(location.hash.slice(1) || 'all');
    query.focus();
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
    search.hidden = false;
    list.append(empty);
    query.value = new URLSearchParams(location.search).get('q') || '';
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

  function loadPrices() {
    return fetch('/api/prices').then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  }

  loadPrices()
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
