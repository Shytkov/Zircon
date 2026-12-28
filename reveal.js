// Scroll reveals play once. Service effects start at 20% section visibility.
// The home sections keep their existing reveal behavior.
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        if (entry.target.dataset.reveal && entry.intersectionRatio < 0.2) return;
        entry.target.classList.remove('is-reveal-wait');
        entry.target.classList.add('is-revealed');
        observer.unobserve(entry.target);
      });
    },
    { threshold: [0.15, 0.2] },
  );

  document.querySelectorAll('[data-reveal]').forEach(function (block) {
    if (block.dataset.reveal !== 'background') block.classList.add('is-reveal-wait');
    observer.observe(block);
  });
})();
