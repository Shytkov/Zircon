// Puts the clinic's contacts from /api/contacts (edited in /admin, "Kontakty") into the page:
// phone links (header, contact block, footer, popup, error messages), WhatsApp, e-mail, address,
// map and navigation links, Facebook / Instagram. Links are found by their href, so any new
// tel:/mailto:/wa.me link is updated too; plain address texts carry data-contact.
// The contacts written in the HTML stay as the fallback while loading or if the request fails.
(function () {
  var NBSP = '\u00a0';
  var PHONE_TEXT = /^\+?[\d\s\u00a0]{9,}$/;

  function all(selector) {
    return Array.prototype.slice.call(document.querySelectorAll(selector));
  }

  // Replaces the link's own text (the last non-empty text node), keeping icons next to it.
  function setText(el, text, onlyIf) {
    var nodes = Array.prototype.filter.call(el.childNodes, function (n) {
      return n.nodeType === 3 && n.nodeValue.trim();
    });
    var node = nodes[nodes.length - 1];
    if (!node || (onlyIf && !onlyIf.test(node.nodeValue.trim()))) return;
    node.nodeValue = text;
  }

  function apply(c) {
    var digits = c.phone.replace(/\D/g, ''); // 421951486925
    var phoneText = c.phone.replace(/ /g, NBSP);
    var cityLine = c.zip + ' ' + c.city;
    var address = c.street + ', ' + cityLine;
    var query = encodeURIComponent(address).replace(/%20/g, '+').replace(/%2C/g, ',');

    all('a[href^="tel:"]').forEach(function (a) {
      a.href = 'tel:+' + digits;
      setText(a, phoneText, PHONE_TEXT);
    });
    all('a[href^="https://wa.me/"]').forEach(function (a) {
      a.href = 'https://wa.me/' + digits;
      setText(a, phoneText, PHONE_TEXT);
    });
    all('a[href^="mailto:"]').forEach(function (a) {
      a.href = 'mailto:' + c.email;
      setText(a, c.email, /@/);
    });

    var texts = {
      street: c.street,
      city: cityLine,
      address: c.street + ', ' + c.zip.replace(' ', NBSP) + ' ' + c.city,
      'street-city': c.street + ', ' + c.city,
    };
    all('[data-contact]').forEach(function (el) {
      var text = texts[el.getAttribute('data-contact')];
      if (text) el.textContent = text;
    });

    all('a[href*="google.com/maps/dir/"]').forEach(function (a) {
      a.href = 'https://www.google.com/maps/dir/?api=1&destination=' + query;
    });
    all('a[href*="google.com/maps/search/"]').forEach(function (a) {
      a.href = 'https://www.google.com/maps/search/?api=1&query=' + query;
    });
    all('iframe[src*="maps.google.com/maps"]').forEach(function (frame) {
      var zoom = /[?&]z=(\d+)/.exec(frame.src);
      var src =
        'https://maps.google.com/maps?q=' + query + '&hl=sk&z=' + (zoom ? zoom[1] : '15') + '&output=embed';
      if (frame.src !== src) frame.src = src;
      frame.title = 'Mapa – ' + address;
    });

    // An empty link hides its icon; with both empty the whole "social" row goes.
    ['facebook', 'instagram'].forEach(function (name) {
      all('a[href*="' + name + '.com"]').forEach(function (a) {
        if (c[name]) a.href = c[name];
        a.hidden = !c[name];
      });
    });
    all('.contact__social').forEach(function (box) {
      var item = box.closest('.contact__item');
      if (item) item.hidden = !box.querySelector('a:not([hidden])');
    });
  }

  function valid(c) {
    return (
      c &&
      typeof c.phone === 'string' &&
      /^\+421 \d{3} \d{3} \d{3}$/.test(c.phone) &&
      typeof c.email === 'string' &&
      typeof c.street === 'string' &&
      typeof c.zip === 'string' &&
      typeof c.city === 'string'
    );
  }

  fetch('/api/contacts')
    .then(function (res) {
      return res.ok ? res.json() : null;
    })
    .then(function (c) {
      if (valid(c)) apply(c);
    })
    .catch(function () {});
})();
