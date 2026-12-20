// Review carousel in the Benefits section on the home page, filled from /api/reviews (edited in /admin).
// The review written in index.html stays as the fallback while loading or if the request fails.
// Dots and swipe switch reviews; they also change on their own every 7 s, except while
// the pointer or focus is inside the block or the visitor prefers reduced motion.
(function () {
  var root = document.getElementById('recenzie');
  if (!root) return;
  var track = root.querySelector('.reviews__track');
  var nav = root.querySelector('.reviews__nav');
  var dotsBox = root.querySelector('.reviews__dots');
  var DELAY = 7000;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var slides = [];
  var dots = [];
  var current = 0;
  var timer = null;
  var hovered = false;
  var focused = false;

  function show(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach(function (slide, i) {
      var on = i === current;
      slide.classList.toggle('is-active', on);
      slide.setAttribute('aria-hidden', String(!on));
    });
    dots.forEach(function (dot, i) {
      dot.setAttribute('aria-current', String(i === current));
    });
    root.dataset.current = String(current);
  }

  function stop() {
    clearInterval(timer);
    timer = null;
  }

  function start() {
    stop();
    if (reduceMotion || hovered || focused || slides.length < 2) return;
    // While switching on its own, screen readers are not interrupted.
    track.setAttribute('aria-live', 'off');
    timer = setInterval(function () {
      show(current + 1);
    }, DELAY);
  }

  // A visitor's own step is announced, then the timer starts again from zero.
  function step(index) {
    track.setAttribute('aria-live', 'polite');
    show(index);
    start();
  }

  function slide(review, i, total) {
    var el = document.createElement('div');
    el.className = 'reviews__slide';
    el.setAttribute('role', 'group');
    el.setAttribute('aria-roledescription', 'recenzia');
    el.setAttribute('aria-label', i + 1 + ' z ' + total);
    var quote = document.createElement('blockquote');
    quote.textContent = review.text;
    var name = document.createElement('p');
    name.className = 'signature';
    name.textContent = review.name;
    el.append(quote, name);
    return el;
  }

  function render(data) {
    if (!data || !Array.isArray(data.reviews)) return;
    var list = data.reviews.filter(function (r) {
      return r && r.text && r.name;
    });
    slides = list.map(function (r, i) {
      return slide(r, i, list.length);
    });
    track.replaceChildren.apply(track, slides);
    dots = list.map(function (_, i) {
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'reviews__dot';
      dot.setAttribute('aria-label', 'Recenzia ' + (i + 1));
      dot.addEventListener('click', function () {
        step(i);
      });
      return dot;
    });
    dotsBox.replaceChildren.apply(dotsBox, dots);
    nav.hidden = slides.length < 2;
    root.dataset.loaded = '';
    if (slides.length) show(0);
    start();
  }

  root.addEventListener('mouseenter', function () {
    hovered = true;
    stop();
  });
  root.addEventListener('mouseleave', function () {
    hovered = false;
    start();
  });
  root.addEventListener('focusin', function () {
    focused = true;
    stop();
  });
  root.addEventListener('focusout', function (e) {
    if (root.contains(e.relatedTarget)) return;
    focused = false;
    start();
  });

  // Swipe on touch screens: a mostly horizontal move of 40 px or more.
  var startX = null;
  var startY = null;
  root.addEventListener(
    'touchstart',
    function (e) {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    },
    { passive: true },
  );
  root.addEventListener('touchend', function (e) {
    if (startX === null || slides.length < 2) return;
    var dx = e.changedTouches[0].clientX - startX;
    var dy = e.changedTouches[0].clientY - startY;
    startX = null;
    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) step(current + (dx < 0 ? 1 : -1));
  });

  fetch('/api/reviews')
    .then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    })
    .then(render)
    .catch(function () {
      // Keep the review from the HTML.
    });
})();
