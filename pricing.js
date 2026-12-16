// Renders the price list section from /api/prices (edited in /admin).
(function () {
  var list = document.getElementById('pricing-list');
  var noteEl = document.getElementById('pricing-note');
  if (!list) return;

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function render(data) {
    list.replaceChildren();
    (data.categories || []).forEach(function (cat) {
      if (!cat.items || !cat.items.length) return;
      var card = el('article', 'card price-card');
      card.append(el('h3', 'card__title price-card__title', cat.title));
      var ul = el('ul', 'price-card__list');
      cat.items.forEach(function (item) {
        var li = el('li', 'price-row');
        li.append(el('span', 'price-row__name', item.name), el('span', 'price-row__dots'), el('span', 'price-row__price', item.price));
        if (item.note) li.append(el('span', 'price-row__note', item.note));
        ul.append(li);
      });
      card.append(ul);
      list.append(card);
    });
    if (!list.children.length) list.append(el('p', 'pricing__empty', 'Cenník pripravujeme.'));
    noteEl.textContent = data.note || '';
    noteEl.hidden = !data.note;
  }

  fetch('/api/prices')
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(render)
    .catch(function () {
      list.replaceChildren(el('p', 'pricing__empty', 'Cenník sa nepodarilo načítať. Zavolajte nám prosím na +421 949 112 343.'));
    });
})();
