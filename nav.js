// Main menu: the "Sluzby" button opens the list of service pages (ARIA disclosure).
// Closes on a second click, Esc, a click outside or when focus leaves the menu.
(() => {
  const item = document.querySelector('.nav__item');
  if (!item) return;
  const toggle = item.querySelector('.nav__toggle');
  const menu = document.getElementById(toggle.getAttribute('aria-controls'));

  function setOpen(open) {
    toggle.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
  }

  toggle.addEventListener('click', () => setOpen(menu.hidden));
  item.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) {
      setOpen(false);
      toggle.focus();
    }
  });
  item.addEventListener('focusout', (e) => {
    if (e.relatedTarget && !item.contains(e.relatedTarget)) setOpen(false);
  });
  document.addEventListener('click', (e) => {
    if (!item.contains(e.target)) setOpen(false);
  });
})();
