function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-')) {
    return false;
  }
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function normalizeVacation(input) {
  const { start, end } = input ?? {};
  if (!(start === '' && end === '')) {
    if (!isDate(start) || !isDate(end)) throw new Error('Zadajte platný začiatok a koniec dovolenky.');
    if (end < start) throw new Error('Koniec dovolenky nemôže byť pred jej začiatkom.');
  }
  return { start, end, updatedAt: new Date().toISOString() };
}
