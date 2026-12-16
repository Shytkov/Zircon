// Sends e-mail through the Resend API (https://resend.com/docs/api-reference/emails/send-email).
//   RESEND_API_KEY — API key from Resend (Vercel → Settings → Environment Variables).
//   MAIL_FROM      — sender, e.g. "Zircon web <formular@zirkon-clinic.sk>". Until a domain is
//                    verified in Resend, the default sender only delivers to the Resend account's own address.
// Locally without a key the e-mail is printed to the dev server console instead of being sent.

const DEFAULT_FROM = 'Zircon web <onboarding@resend.dev>';

export async function sendMail({ to, subject, text }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (process.env.VERCEL) throw new Error('RESEND_API_KEY is not set');
    console.log(
      `\n--- e-mail (not sent: no RESEND_API_KEY) ---\nTo: ${to}\nSubject: ${subject}\n\n${text}\n---\n`,
    );
    return { id: 'local' };
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ from: process.env.MAIL_FROM || DEFAULT_FROM, to: [to], subject, text }),
    signal: AbortSignal.timeout(10_000),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Resend ${res.status}: ${body.message || body.name || 'error'}`);
  return body;
}
