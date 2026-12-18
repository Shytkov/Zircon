// Booking form ("Dohodnúť termín"): checks what the visitor sent and builds the e-mail for the clinic.
// The popup (modal.js) runs the same checks first; these keep the server safe on their own.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MAX_MESSAGE = 2000;

// Address the form messages go to, set in the admin ("Formulár" tab). Empty = not set yet.
export function normalizeMailSettings(input) {
  if (!input || typeof input !== 'object') throw new Error('Neplatné nastavenia');
  const to = typeof input.to === 'string' ? input.to.trim() : '';
  if (to && (to.length > 254 || !EMAIL.test(to))) throw new Error('Zadajte platnú e-mailovú adresu.');
  return { to, updatedAt: new Date().toISOString() };
}

// "+421 949 112 343", "0949112343", "00421…" → the 9 national digits, or '' if it is not a Slovak number.
function nationalDigits(value) {
  let d = String(value).replace(/\D/g, '');
  if (d.startsWith('00421')) d = d.slice(5);
  else if (d.startsWith('421')) d = d.slice(3);
  d = d.replace(/^0+/, '');
  return d.length === 9 ? d : '';
}

// One line, no control characters, trimmed and capped.
const line = (v, max) =>
  String(v ?? '')
    .replace(/[\s\p{Cc}]+/gu, ' ')
    .trim()
    .slice(0, max);

export function validateBooking(input) {
  if (!input || typeof input !== 'object') throw new Error('Neplatný formulár.');
  const name = line(input.name, 100);
  if (name.length < 2) throw new Error('Zadajte, prosím, meno a priezvisko.');
  const digits = nationalDigits(input.phone ?? '');
  if (!digits) throw new Error('Zadajte celé číslo v tvare +421 xxx xxx xxx.');
  const message = String(input.message ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[^\P{Cc}\n\t]/gu, '')
    .trim();
  if (message.length > MAX_MESSAGE) throw new Error(`Správa môže mať najviac ${MAX_MESSAGE} znakov.`);
  const form = input.form === 'konzultacia' ? 'konzultacia' : 'termin';
  return { name, phone: `+421 ${digits.match(/\d{3}/g).join(' ')}`, message, form };
}

// Which popup the message came from: its title for the e-mail.
const FORMS = {
  termin: { title: 'Dohodnúť termín', subject: 'Dopyt z webu' },
  konzultacia: { title: 'Objednať sa na konzultáciu', subject: 'Konzultácia z webu' },
};

export function bookingEmail({ name, phone, message, form = 'termin' }, now = new Date()) {
  const { title, subject } = FORMS[form] ?? FORMS.termin;
  const when = now.toLocaleString('sk-SK', { timeZone: 'Europe/Bratislava' });
  return {
    subject: `${subject} – ${name}`,
    text: [
      `Nová správa z formulára „${title}“ na webe.`,
      '',
      `Meno: ${name}`,
      `Telefón: ${phone}`,
      '',
      'Správa:',
      message || '—',
      '',
      `Odoslané: ${when}`,
    ].join('\n'),
  };
}
