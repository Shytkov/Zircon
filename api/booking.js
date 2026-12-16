import { json, loadJson } from '../lib/json-store.js';
import { bookingEmail, validateBooking } from '../lib/booking.js';
import { sendMail } from '../lib/mailer.js';

// Booking popup → e-mail to the address set in the admin.
// 200 sent · 400 invalid form (Slovak message in `error`) · 503 no address set · 502 sending failed.
export async function POST(request) {
  const raw = await request.text();
  if (raw.length > 10_000) return json({ error: 'Formulár je príliš dlhý.' }, { status: 413 });

  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    return json({ error: 'Neplatný formulár.' }, { status: 400 });
  }
  // Hidden field only bots fill in: pretend it worked and send nothing.
  if (input && typeof input.website === 'string' && input.website.trim()) return json({ ok: true });

  let booking;
  try {
    booking = validateBooking(input);
  } catch (err) {
    return json({ error: err.message }, { status: 400 });
  }

  let to;
  try {
    to = (await loadJson('mail-settings'))?.to;
  } catch (err) {
    console.error(err);
    return json({ error: 'Nepodarilo sa načítať nastavenia.' }, { status: 500 });
  }
  if (!to) {
    console.error('Booking form: no recipient address set in the admin');
    return json({ error: 'Formulár zatiaľ nie je nastavený.' }, { status: 503 });
  }

  try {
    await sendMail({ to, ...bookingEmail(booking) });
    return json({ ok: true });
  } catch (err) {
    console.error(err);
    return json({ error: 'Správu sa nepodarilo odoslať.' }, { status: 502 });
  }
}
