// Scroll reveal on the home page: blocks marked data-reveal stay hidden (.is-reveal-wait)
// until about a sixth of them is on screen, then play their animation once (.is-revealed).
// Without IntersectionObserver or with reduced motion nothing is hidden. Styles: styles.css,
// "Home page motion".
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.remove('is-reveal-wait');
        entry.target.classList.add('is-revealed');
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.15 },
  );

  document.querySelectorAll('[data-reveal]').forEach(function (block) {
    block.classList.add('is-reveal-wait');
    observer.observe(block);
  });
})();
