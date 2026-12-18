// Rotating hero title on the home page: the phrases inside h1[data-rotate] take turns every
// 5.5 s, the old one fading up and out, the new one rising in (styles.css, .hero__phrase).
// Only the visible phrase is exposed to screen readers. With reduced motion, or without
// this script, the first phrase stays.
(function () {
  var title = document.querySelector('.hero__title[data-rotate]');
  if (!title) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var phrases = title.querySelectorAll('.hero__phrase');
  if (phrases.length < 2) return;
  var DELAY = 5500;
  var FADE = 900;
  var current = 0;

  setInterval(function () {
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
  }, DELAY);
})();
