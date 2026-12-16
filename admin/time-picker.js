// Time picker: a button that opens a styled list of times (ARIA "select-only combobox").
// The native <select> popup cannot be styled, so the list is ours.
// Choosing a time fires a bubbling "input" event on the button, like a form field.

export function timeOptions(first, last, step) {
  const list = [];
  for (let m = first; m <= last; m += step)
    list.push(`${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`);
  return list;
}

let uid = 0;
let openPicker = null;

export function createTimePicker({ label, times }) {
  const id = `time-list-${++uid}`;
  const root = document.createElement('span');
  root.className = 'tp';

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'tp__btn';
  button.setAttribute('role', 'combobox');
  button.setAttribute('aria-haspopup', 'listbox');
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', id);
  button.setAttribute('aria-label', label);

  const list = document.createElement('ul');
  list.className = 'tp__list';
  list.id = id;
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', label);
  list.hidden = true;

  const options = times.map((time, i) => {
    const li = document.createElement('li');
    li.className = 'tp__opt';
    li.id = `${id}-${i}`;
    li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', 'false');
    li.textContent = time;
    return li;
  });
  list.append(...options);
  root.append(button, list);

  let selected = 0;
  let active = 0;

  function setActive(i) {
    active = Math.max(0, Math.min(options.length - 1, i));
    options.forEach((o, k) => o.classList.toggle('is-active', k === active));
    button.setAttribute('aria-activedescendant', options[active].id);
    options[active].scrollIntoView({ block: 'nearest' });
  }

  function select(i) {
    selected = i;
    options.forEach((o, k) => o.setAttribute('aria-selected', String(k === i)));
    button.textContent = times[i];
  }

  function open() {
    if (button.disabled) return;
    if (openPicker && openPicker !== api) openPicker.close();
    list.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    const el = options[selected];
    list.scrollTop = el.offsetTop - list.clientHeight / 2 + el.offsetHeight / 2;
    setActive(selected);
    openPicker = api;
  }

  function close(focus = false) {
    list.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    button.removeAttribute('aria-activedescendant');
    if (focus) button.focus();
    if (openPicker === api) openPicker = null;
  }

  function choose(i) {
    const changed = i !== selected;
    select(i);
    close(true);
    if (changed) button.dispatchEvent(new Event('input', { bubbles: true }));
  }

  button.addEventListener('click', () => (list.hidden ? open() : close()));
  list.addEventListener('click', (e) => {
    const opt = e.target.closest('.tp__opt');
    if (opt) choose(options.indexOf(opt));
  });
  list.addEventListener('mousemove', (e) => {
    const opt = e.target.closest('.tp__opt');
    if (opt && options.indexOf(opt) !== active) setActive(options.indexOf(opt));
  });
  // Keep focus on the button when the list is clicked.
  list.addEventListener('mousedown', (e) => e.preventDefault());

  button.addEventListener('keydown', (e) => {
    const isOpen = !list.hidden;
    if (e.key === 'Tab') {
      if (isOpen) close();
      return;
    }
    const hour = 60 / 15;
    const keys = {
      ArrowDown: () => (isOpen ? setActive(active + 1) : open()),
      ArrowUp: () => (isOpen ? setActive(active - 1) : open()),
      PageDown: () => isOpen && setActive(active + hour),
      PageUp: () => isOpen && setActive(active - hour),
      Home: () => isOpen && setActive(0),
      End: () => isOpen && setActive(options.length - 1),
      Enter: () => (isOpen ? choose(active) : open()),
      ' ': () => (isOpen ? choose(active) : open()),
      Escape: () => isOpen && close(true),
    };
    if (keys[e.key]) {
      e.preventDefault();
      keys[e.key]();
    }
  });

  const api = {
    el: root,
    button,
    close,
    get value() {
      return times[selected];
    },
    set value(time) {
      const i = times.indexOf(time);
      select(i === -1 ? 0 : i);
    },
    set disabled(on) {
      if (on) close();
      button.disabled = on;
    },
  };
  select(0);
  return api;
}

// A click anywhere outside the open list closes it.
document.addEventListener('mousedown', (e) => {
  if (openPicker && !openPicker.el.contains(e.target)) openPicker.close();
});
