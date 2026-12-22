// Marks a field as wrong (or right again): screen readers announce aria-invalid, admin.css colours it.
export function setInvalid(el, on) {
  if (on) el.setAttribute('aria-invalid', 'true');
  else el.removeAttribute('aria-invalid');
}
