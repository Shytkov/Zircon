// Review carousel in the Benefits section on the home page, filled from /api/reviews (edited in /admin).
// The review written in index.html stays as the fallback while loading or if the request fails.
// Dots and swipe switch reviews; they also change on their own every 7 s, except while
// the pointer or focus is inside the block, a review is opened or the visitor prefers reduced motion.
// Long texts are cut to a few lines; "Čítať ďalej" opens the rest, as on Google.
(function () {
  var root = document.querySelector('#recenzie .reviews');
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
  var opened = false;

  // Shows the button only where the text is cut; an opened review is left as it is.
  function markLong() {
    slides.forEach(function (slide) {
      var more = slide.querySelector('.reviews__more');
      if (!more || slide.classList.contains('is-open')) return;
      var quote = slide.querySelector('blockquote');
      more.hidden = quote.scrollHeight <= quote.clientHeight + 1;
    });
  }

  function setOpen(slide, open) {
    var more = slide.querySelector('.reviews__more');
    if (!more) return;
    slide.classList.toggle('is-open', open);
    more.setAttribute('aria-expanded', String(open));
    more.textContent = open ? 'Zobraziť menej' : 'Čítať ďalej';
  }

  function show(index) {
    current = (index + slides.length) % slides.length;
    slides.forEach(function (slide) {
      setOpen(slide, false);
    });
    opened = false;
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
    if (reduceMotion || hovered || focused || opened || slides.length < 2) return;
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

  var MONTHS = /^(\d{4})-(0[1-9]|1[0-2])$/;
  var STAR =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg>';

  // "pred 3 mesiacmi", like Google shows it; months are counted from the month the review was written.
  function ago(date) {
    var m = MONTHS.exec(date || '');
    if (!m) return '';
    var now = new Date();
    var months = now.getFullYear() * 12 + now.getMonth() - (Number(m[1]) * 12 + Number(m[2]) - 1);
    if (months < 0) return '';
    if (months === 0) return 'tento mesiac';
    if (months === 1) return 'pred mesiacom';
    if (months < 12) return 'pred ' + months + ' mesiacmi';
    var years = Math.floor(months / 12);
    return years === 1 ? 'pred rokom' : 'pred ' + years + ' rokmi';
  }

  function stars(rating) {
    var box = document.createElement('span');
    box.className = 'reviews__stars';
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', 'Hodnotenie ' + rating + ' z 5');
    for (var i = 1; i <= 5; i++) {
      box.insertAdjacentHTML('beforeend', STAR);
      if (i > rating) box.lastChild.classList.add('is-empty');
    }
    return box;
  }

  function slide(review, i, total) {
    var el = document.createElement('div');
    el.className = 'reviews__slide';
    el.setAttribute('role', 'group');
    el.setAttribute('aria-roledescription', 'recenzia');
    el.setAttribute('aria-label', i + 1 + ' z ' + total);

    var head = document.createElement('div');
    head.className = 'reviews__author';
    var avatar = document.createElement('span');
    avatar.className = 'reviews__avatar';
    avatar.setAttribute('aria-hidden', 'true');
    avatar.textContent = review.name.trim().charAt(0).toUpperCase();
    var name = document.createElement('p');
    name.className = 'signature';
    name.textContent = review.name;
    head.append(avatar, name);
    el.append(head);

    var rating = Number(review.rating);
    var when = ago(review.date);
    if ((rating >= 1 && rating <= 5) || when) {
      var meta = document.createElement('div');
      meta.className = 'reviews__meta';
      if (rating >= 1 && rating <= 5) meta.append(stars(Math.round(rating)));
      if (when) {
        var time = document.createElement('time');
        time.className = 'reviews__date';
        time.dateTime = review.date;
        time.textContent = when;
        meta.append(time);
      }
      el.append(meta);
    }

    var quote = document.createElement('blockquote');
    quote.id = 'recenzia-text-' + (i + 1);
    quote.textContent = review.text;
    var more = document.createElement('button');
    more.type = 'button';
    more.className = 'reviews__more';
    more.hidden = true;
    more.setAttribute('aria-controls', quote.id);
    more.setAttribute('aria-expanded', 'false');
    more.textContent = 'Čítať ďalej';
    more.addEventListener('click', function () {
      opened = !el.classList.contains('is-open');
      setOpen(el, opened);
      if (opened) stop();
      else start();
    });
    el.append(quote, more);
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
    markLong();
    if (document.fonts) document.fonts.ready.then(markLong);
    start();
  }

  var resizeFrame = null;
  window.addEventListener('resize', function () {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(markLong);
  });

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
