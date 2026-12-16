import { jsonDocumentApi } from '../lib/json-store.js';
import { normalizeMailSettings } from '../lib/booking.js';

// Where the booking form sends its e-mails. Admin only, both ways: the address is never public.
export const { GET, PUT } = jsonDocumentApi('mail-settings', normalizeMailSettings, {
  maxBytes: 2_000,
  adminOnly: true,
  empty: { to: '' },
});
