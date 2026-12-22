// Opening hours editor: one row per day with "od" / "do" time pickers and a "zatvorené" checkbox.
import { createTimePicker, timeOptions } from './time-picker.js';
import { setInvalid } from './invalid.js';

const DAY_NAMES = ['Pondelok', 'Utorok', 'Streda', 'Štvrtok', 'Piatok', 'Sobota', 'Nedeľa'];
// Same grid the server accepts (lib/hours.js): 6:00–22:00 in 15-minute steps.
const TIMES = timeOptions(6 * 60, 22 * 60, 15);
const DEFAULT_OPEN = { from: '8:00', to: '15:00' };
const ERROR_TEXT = 'Čas „do“ musí byť neskôr ako „od“.';

const toMinutes = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

export function createHoursEditor(container) {
  const rows = DAY_NAMES.map((name) => {
    const row = document.createElement('div');
    row.className = 'day';

    const label = document.createElement('span');
    label.className = 'day__name';
    label.textContent = name;

    const from = createTimePicker({ label: `${name} od`, times: TIMES });
    const to = createTimePicker({ label: `${name} do`, times: TIMES });
    const wrap = (text, picker) => {
      const span = document.createElement('span');
      span.className = 'day__time';
      span.append(text, picker.el);
      return span;
    };

    const closedLabel = document.createElement('label');
    closedLabel.className = 'day__closed';
    const closed = document.createElement('input');
    closed.type = 'checkbox';
    closedLabel.append(closed, 'zatvorené');

    const error = document.createElement('p');
    error.className = 'day__err';
    error.hidden = true;
    error.id = `hours-err-${name}`;

    row.append(label, wrap('od ', from), wrap('do ', to), closedLabel, error);
    container.append(row);

    const day = { row, from, to, closed, error };
    closed.addEventListener('change', () => setClosed(day, closed.checked));
    // An error disappears as soon as the row is fixed.
    row.addEventListener('input', () => {
      if (!error.hidden && isValid(day)) showError(day, false);
    });
    return day;
  });

  function setClosed(day, on) {
    day.closed.checked = on;
    day.row.classList.toggle('is-closed', on);
    day.from.disabled = on;
    day.to.disabled = on;
    if (on) showError(day, false);
  }

  function isValid(day) {
    return day.closed.checked || toMinutes(day.to.value) > toMinutes(day.from.value);
  }

  function showError(day, on) {
    day.error.hidden = !on;
    day.error.textContent = on ? ERROR_TEXT : '';
    setInvalid(day.to.button, on);
    if (on) day.to.button.setAttribute('aria-describedby', day.error.id);
    else day.to.button.removeAttribute('aria-describedby');
  }

  return {
    render(data) {
      rows.forEach((day, i) => {
        const d = data?.days?.[i] ?? { closed: true };
        day.from.value = d.closed ? DEFAULT_OPEN.from : d.from;
        day.to.value = d.closed ? DEFAULT_OPEN.to : d.to;
        setClosed(day, Boolean(d.closed));
        showError(day, false);
      });
    },
    collect() {
      return {
        days: rows.map((day) =>
          day.closed.checked ? { closed: true } : { closed: false, from: day.from.value, to: day.to.value },
        ),
      };
    },
    // Marks wrong rows; returns the first element to focus, or null if everything is fine.
    validate() {
      let first = null;
      for (const day of rows) {
        const ok = isValid(day);
        showError(day, !ok);
        if (!ok) first ??= day.to.button;
      }
      return first;
    },
  };
}
