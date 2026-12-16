// Opening hours: seven days, Monday first. A day is either closed or open from–to.
// Times are "H:MM" on a 15-minute grid between 6:00 and 22:00 — the same list the admin offers.
export const DAY_NAMES = ['Pondelok', 'Utorok', 'Streda', 'Štvrtok', 'Piatok', 'Sobota', 'Nedeľa'];
export const FIRST = 6 * 60;
export const LAST = 22 * 60;
export const STEP = 15;

function minutes(value, where) {
  const m = typeof value === 'string' && /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!m) throw new Error(`${where}: zadajte čas v tvare 8:00`);
  const total = Number(m[1]) * 60 + Number(m[2]);
  if (Number(m[2]) > 59 || total < FIRST || total > LAST || total % STEP) {
    throw new Error(`${where}: čas musí byť od 6:00 do 22:00 po 15 minútach`);
  }
  return total;
}

const format = (total) => `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;

export function normalizeHours(input) {
  if (!input || typeof input !== 'object' || !Array.isArray(input.days) || input.days.length !== 7) {
    throw new Error('Neplatné otváracie hodiny: očakáva sa 7 dní');
  }
  return {
    days: input.days.map((day, i) => {
      const where = DAY_NAMES[i];
      if (!day || typeof day !== 'object') throw new Error(`${where}: neplatný údaj`);
      if (day.closed === true) return { closed: true };
      const from = minutes(day.from, `${where} od`);
      const to = minutes(day.to, `${where} do`);
      if (to <= from) throw new Error(`${where}: čas „do“ musí byť neskôr ako „od“`);
      return { closed: false, from: format(from), to: format(to) };
    }),
    updatedAt: new Date().toISOString(),
  };
}
