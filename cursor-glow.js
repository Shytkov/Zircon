// "Noví pacienti": a soft pink-blue light follows the mouse over the background of the route.
// Mouse only: no light for touch or with prefers-reduced-motion.
(function () {
  var section = document.querySelector('.patient-route');
  var glow = document.querySelector('.patient-route__glow');
  if (!section || !glow) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var EASE_MS = 110; // time constant of the lag behind the cursor
  var pointer = null; // last cursor position in the window
  var current = null; // position of the light inside the section
  var frame = 0;
  var lastTime = 0;

  function draw(time) {
    frame = 0;
    var box = section.getBoundingClientRect();
    var x = pointer.x - box.left;
    var y = pointer.y - box.top;
    var step = 1 - Math.exp(-Math.max(time - lastTime, 0) / EASE_MS);
    lastTime = time;

    if (!current) current = { x: x, y: y };
    current.x += (x - current.x) * step;
    current.y += (y - current.y) * step;
    var arrived = Math.abs(x - current.x) < 0.5 && Math.abs(y - current.y) < 0.5;
    if (arrived) current = { x: x, y: y };

    glow.style.transform = 'translate(' + current.x + 'px, ' + current.y + 'px) translate(-50%, -50%)';
    if (!arrived) frame = requestAnimationFrame(draw);
  }

  function follow() {
    if (frame) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(draw);
  }

  section.addEventListener('pointermove', function (event) {
    if (event.pointerType !== 'mouse') return;
    // The light appears right at the cursor instead of flying in from its last place
    if (!glow.classList.contains('is-on')) current = null;
    pointer = { x: event.clientX, y: event.clientY };
    glow.classList.add('is-on');
    follow();
  });

  section.addEventListener('pointerleave', function () {
    glow.classList.remove('is-on');
  });

  // The page moves under a still cursor: keep the light at the cursor
  window.addEventListener(
    'scroll',
    function () {
      if (glow.classList.contains('is-on')) follow();
    },
    { passive: true },
  );
})();
