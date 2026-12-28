import { setInvalid } from './invalid.js';

export function createVacationEditor(card) {
  const start = card.querySelector('#vacation-start');
  const end = card.querySelector('#vacation-end');
  const startError = card.querySelector('#vacation-start-error');
  const endError = card.querySelector('#vacation-end-error');

  const setDisabled = (disabled) => {
    start.disabled = end.disabled = disabled;
  };

  function showError(input, error, message) {
    setInvalid(input, Boolean(message));
    error.textContent = message;
    error.hidden = !message;
  }

  function validate() {
    const startInvalid = !start.validity.valid || (!start.value && Boolean(end.value));
    const endInvalid = !end.validity.valid || (!end.value && Boolean(start.value));
    const reversed = start.value && end.value && end.value < start.value;
    showError(start, startError, startInvalid ? 'Zadajte platný začiatok dovolenky.' : '');
    showError(
      end,
      endError,
      endInvalid
        ? 'Zadajte platný koniec dovolenky.'
        : reversed
          ? 'Koniec dovolenky nemôže byť pred jej začiatkom.'
          : '',
    );
    return startInvalid ? start : endInvalid || reversed ? end : null;
  }

  card.addEventListener('input', () => {
    if (!startError.hidden || !endError.hidden || (start.value && end.value)) validate();
  });

  return {
    render(data) {
      start.value = data.start || '';
      end.value = data.end || '';
      showError(start, startError, '');
      showError(end, endError, '');
      setDisabled(false);
    },
    collect: () => ({ start: start.value, end: end.value }),
    validate,
    setDisabled,
  };
}
