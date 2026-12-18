// Select-only ARIA combobox. A change emits a bubbling input event on the button.
let uid = 0;
let openPicker = null;

export function createCombobox({ label, values, pageSize = 4 }) {
  const id = `combo-list-${++uid}`;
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

  const options = values.map((value, i) => {
    const li = document.createElement('li');
    li.className = 'tp__opt';
    li.id = `${id}-${i}`;
    li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', 'false');
    li.textContent = value;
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
    button.textContent = values[i];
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
    const keys = {
      ArrowDown: () => (isOpen ? setActive(active + 1) : open()),
      ArrowUp: () => (isOpen ? setActive(active - 1) : open()),
      PageDown: () => isOpen && setActive(active + pageSize),
      PageUp: () => isOpen && setActive(active - pageSize),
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
      return values[selected];
    },
    set value(value) {
      const i = values.indexOf(value);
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
