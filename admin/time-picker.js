import { createCombobox } from './combobox.js';

export function timeOptions(first, last, step) {
  const list = [];
  for (let m = first; m <= last; m += step)
    list.push(`${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`);
  return list;
}

export function createTimePicker({ label, times }) {
  return createCombobox({ label, values: times, pageSize: 60 / 15 });
}
