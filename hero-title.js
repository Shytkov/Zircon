// Home page hero texts: the eyebrow and the title phrases come from /api/hero (edited in /admin,
// section "Úvod"); the ones written in index.html stay as the fallback while loading or if the
// request fails. With two or more phrases they take turns every 5.5 s, the old one fading up and
// out, the new one rising in (styles.css, .hero__phrase). Only the visible phrase is exposed to
// screen readers. With reduced motion the first phrase stays.
(function () {
  var title = document.querySelector('.hero__title[data-rotate]');
  if (!title) return;
  var eyebrow = document.querySelector('.hero__eyebrow');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DELAY = 5500;
  var FADE = 900;
  var phrases = [];
  var current = 0;
  var timer = null;

  function step() {
    var leaving = phrases[current];
    current = (current + 1) % phrases.length;
    var next = phrases[current];

    leaving.classList.remove('is-active');
    leaving.classList.add('is-leaving');
    leaving.setAttribute('aria-hidden', 'true');
    setTimeout(function () {
      leaving.classList.remove('is-leaving');
    }, FADE);

    next.classList.add('is-active');
    next.removeAttribute('aria-hidden');
  }

  function start() {
    clearInterval(timer);
    phrases = Array.prototype.slice.call(title.querySelectorAll('.hero__phrase'));
    current = 0;
    if (!reduceMotion && phrases.length > 1) timer = setInterval(step, DELAY);
  }

  // Slovak typography: a one-letter word (v, s, k, z, a, i, o, u) never ends a line.
  function glue(text) {
    return text
      .replace(/(^|\s)([a-zA-Z\u00C0-\u017F])\s+/g, '$1$2\u00a0')
      .replace(/(\u00a0)([a-zA-Z\u00C0-\u017F])\s+/g, '$1$2\u00a0');
  }

  function render(data) {
    if (!data || !Array.isArray(data.phrases) || !data.phrases.length) return;
    if (data.eyebrow && eyebrow) eyebrow.textContent = data.eyebrow;
    var spans = data.phrases.map(function (text, i) {
      var span = document.createElement('span');
      span.className = 'hero__phrase' + (i === 0 ? ' is-active' : '');
      if (i) span.setAttribute('aria-hidden', 'true');
      span.textContent = glue(text);
      return span;
    });
    title.replaceChildren.apply(title, spans);
    title.dataset.loaded = '';
    start();
  }

  start();
  fetch('/api/hero')
    .then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    })
    .then(render)
    .catch(function () {
      // Keep the texts from the HTML.
    });
})();
