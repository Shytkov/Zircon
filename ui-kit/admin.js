import { createHoursEditor } from '/admin/hours.js';
import { createVacationEditor } from '/admin/vacation.js';
import { renderHistory } from '/admin/history.js';

const styles = getComputedStyle(document.documentElement);
for (const token of [
  '--blue',
  '--blue-dark',
  '--pink',
  '--gray-bg',
  '--border',
  '--text',
  '--muted',
  '--danger',
]) {
  const color = styles.getPropertyValue(token).trim();
  const sample = document.createElement('span');
  const swatch = document.createElement('i');
  swatch.style.backgroundColor = color;
  sample.append(swatch, token + ' ' + color);
  document.querySelector('#palette').append(sample);
}
const button = document.querySelector('#sample-save');
const statusLine = document.querySelector('#sample-status');
function update() {
  const css = getComputedStyle(button);
  document.querySelector('#metrics').textContent =
    css.fontFamily +
    ' · ' +
    css.fontSize +
    ' · Радиус кнопки ' +
    css.borderRadius +
    ' · Ширина карточки ' +
    document.querySelector('.panel').offsetWidth +
    ' px';
}
update();
window.addEventListener('resize', update);
function dirty() {
  statusLine.className = 'status dirty';
  statusLine.textContent = 'Neuložené zmeny';
}
button.onclick = () => {
  const invalid = hours.validate();
  if (invalid) {
    invalid.focus();
    return;
  }
  statusLine.className = 'status';
  statusLine.textContent = 'Uložené (ukážka)';
};
document.querySelector('#demo-input').oninput = dirty;
const times = document.querySelector('#times');
const hours = createHoursEditor(times);
hours.render({ days: Array(5).fill({ from: '8:00', to: '16:00' }) });
times.oninput = dirty;
createVacationEditor(document.querySelector('#vacation-card')).render({
  start: '2026-12-28',
  end: '2027-01-05',
});
renderHistory(document.querySelector('#demo-history'), [
  '# v0.2.1 — 3. 1. 2026\n\n## Ukážka\n\n- **Oprava.** Doplnená ukážková poznámka.\n',
  '# v0.2.0 — 2. 1. 2026\n\n## Ukážka\n\n- **Novšia verzia.** Vyberte inú verziu zo zoznamu.\n',
  '# v0.1.0 — 1. 1. 2026\n\n## Ukážka\n\n- **Staršia verzia.** Táto ukážka neobsahuje údaje kliniky.\n',
]);
lucide.createIcons();
