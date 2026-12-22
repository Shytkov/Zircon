// Popups with a contact form:
//   #booking-modal  "Dohodnúť termín", opens from any [data-modal-open]: first the visitor picks how
//                   (Zavolajte mi / Zavolať / WhatsApp), then sees that way; "Zavolajte mi" has the form;
//   #consult-modal  "Objednať sa na konzultáciu", opens from [data-consult-open]: just the form.
// Both forms ask for name and phone and offer case chips with a preview of the message we send.
// Both close on ×, Esc or a click on the backdrop, check the form with Slovak messages,
// mask the phone as +421 xxx xxx xxx and send it to /api/booking.
(() => {
  if (typeof HTMLDialogElement !== 'function') return; // old browsers keep the #kontakt link

  // ---- Phone: +421 xxx xxx xxx ----
  const PREFIX = '+421 ';

  // The 9 digits after +421, from whatever was typed or pasted:
  // "+421 949…", "00421 949…", "0949…" or just "949…".
  function nationalDigits(value) {
    let d = value.replace(/\D/g, '');
    if (d.startsWith('00421')) d = d.slice(5);
    else if (d.startsWith('421')) d = d.slice(3);
    else if ('421'.startsWith(d)) d = ''; // only (part of) the prefix is left
    // The national trunk 0 ("0949…") never follows +421.
    d = d.replace(/^0+/, '');
    // "+421 " is already in the field, so typing "+421 912…" key by key gives "421 912…"
    // after it. A Slovak number has 9 digits: once there are more, a leading 421 is the
    // country code typed again, not part of the number.
    while (d.length > 9 && d.startsWith('421')) d = d.slice(3).replace(/^0+/, '');
    return d.slice(0, 9);
  }

  const formatPhone = (value) => PREFIX + (nationalDigits(value).match(/\d{1,3}/g) || []).join(' ');

  function maskPhone(phone) {
    phone.addEventListener('focus', () => {
      if (!phone.value) phone.value = PREFIX;
    });
    phone.addEventListener('blur', () => {
      if (!nationalDigits(phone.value)) phone.value = '';
    });
    phone.addEventListener('input', () => {
      // Keep the caret after the same number of national digits it was after.
      const caret = phone.selectionStart ?? phone.value.length;
      const before = nationalDigits(phone.value.slice(0, caret)).length;
      phone.value = formatPhone(phone.value);
      let pos = PREFIX.length;
      for (let seen = 0; pos < phone.value.length && seen < before; pos++) {
        if (/\d/.test(phone.value[pos])) seen++;
      }
      phone.setSelectionRange(pos, pos);
    });
  }

  // ---- Validation: our own Slovak messages instead of the browser's bubbles ----
  const rules = {
    name: (v) => (v.trim().length < 2 ? 'Zadajte, prosím, meno a priezvisko.' : ''),
    phone: (v) => {
      const n = nationalDigits(v).length;
      if (!n) return 'Zadajte, prosím, telefónne číslo.';
      return n === 9 ? '' : 'Zadajte celé číslo v tvare +421 xxx xxx xxx.';
    },
  };

  function setError(el, message) {
    const host = el.closest('.field');
    let note = host.querySelector('.field__error');
    if (!message) {
      el.removeAttribute('aria-invalid');
      el.removeAttribute('aria-describedby');
      host.classList.remove('is-invalid');
      note?.remove();
      return;
    }
    if (!note) {
      note = document.createElement('span');
      note.className = 'field__error';
      note.id = `err-${el.form.id}-${el.name}`;
      host.append(note);
    }
    note.textContent = message;
    el.setAttribute('aria-invalid', 'true');
    el.setAttribute('aria-describedby', note.id);
    host.classList.add('is-invalid');
  }

  const check = (el) => {
    const message = rules[el.name](el.value);
    setError(el, message);
    return !message;
  };

  // ---- One popup with a form ----
  // data(form) → what is sent to /api/booking besides name, phone and the spam trap;
  // onReset() runs when the popup closes and after a successful send.
  function setup(modal, openers, { data, onReset = () => {} }) {
    if (!modal) return;
    const form = modal.querySelector('form');
    const sendError = modal.querySelector('.form__error');
    const done = modal.querySelector('.modal__done');
    const submit = form.querySelector('[type="submit"]');
    const submitLabel = submit.innerHTML;
    let sending = false;

    document.querySelectorAll(openers).forEach((el) =>
      el.addEventListener('click', (e) => {
        e.preventDefault();
        modal.showModal();
      }),
    );
    modal
      .querySelectorAll('[data-modal-close]')
      .forEach((el) => el.addEventListener('click', () => modal.close()));
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.close(); // the backdrop is the <dialog> itself
    });

    function showDone(on) {
      modal.classList.toggle('is-done', on);
      done.hidden = !on;
      if (on) done.querySelector('.modal__title').focus();
    }

    modal.addEventListener('close', () => {
      showDone(false);
      sendError.hidden = true;
      form.reset();
      form.querySelectorAll('[aria-invalid]').forEach((el) => setError(el, ''));
      onReset();
    });

    maskPhone(form.elements.phone);
    Object.keys(rules).forEach((name) => {
      const el = form.elements[name];
      // Once a field has shown an error, re-check it as the visitor fixes it.
      el.addEventListener('input', () => {
        if (el.hasAttribute('aria-invalid')) check(el);
      });
      el.addEventListener('blur', () => {
        if (el.value.trim()) check(el);
      });
    });

    function setSending(on) {
      sending = on;
      [...form.elements].forEach((el) => (el.disabled = on));
      submit.innerHTML = on
        ? '<i data-lucide="loader-circle" class="spin" aria-hidden="true"></i>Odosielame…'
        : submitLabel;
      if (on && window.lucide) lucide.createIcons();
    }

    // POST /api/booking, then the thank-you panel or an error with the clinic's phone number.
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (sending) return;
      sendError.hidden = true;
      const invalid = Object.keys(rules)
        .map((n) => form.elements[n])
        .filter((el) => !check(el));
      if (invalid.length) {
        invalid[0].focus();
        return;
      }

      // Read the fields before setSending: disabled fields are left out of FormData.
      const d = new FormData(form);
      const body = {
        name: d.get('name'),
        phone: d.get('phone'),
        ...data(form),
        website: d.get('website') || '',
      };
      setSending(true);
      let ok;
      try {
        const res = await fetch('/api/booking', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(20000),
        });
        ok = res.ok;
      } catch {
        ok = false; // offline, timeout
      }
      setSending(false);
      if (!modal.open) return; // closed while sending
      if (ok) {
        form.reset();
        onReset();
        showDone(true);
      } else {
        sendError.hidden = false;
        submit.focus();
      }
    });
  }

  // ---- "Dohodnúť termín": step 1 — choose how (Zavolajte mi / Zavolať / WhatsApp), step 2 — that way ----
  const booking = document.getElementById('booking-modal');

  // Slide the new step in from the right (forward) or the left (back).
  function slideIn(els, from) {
    els.forEach((el) => {
      el.style.setProperty('--from', from);
      el.classList.remove('step-in');
      void el.offsetWidth; // restart the animation
      el.classList.add('step-in');
    });
  }

  // choice: the card that was picked, or null for the first step.
  function showStep(choice, { animate = true } = {}) {
    const choices = booking.querySelector('.choices');
    const back = booking.querySelector('.modal__back');
    const badge = booking.querySelector('.modal__badge');
    const head = booking.querySelector('.modal__head');
    const panelId = choice?.dataset.show;
    choices.hidden = Boolean(choice);
    back.hidden = !choice;
    badge.hidden = !choice;
    booking.querySelector('.modal__lead').hidden = Boolean(choice);
    booking.querySelectorAll('.tabs__panel').forEach((p) => (p.hidden = p.id !== panelId));
    document.getElementById('booking-title').textContent = choice
      ? choice.querySelector('.choice__title').textContent
      : 'Dohodnúť termín';
    if (choice) {
      const icon = choice.querySelector('.choice__icon');
      badge.className = `${icon.className} modal__badge`;
      badge.innerHTML = icon.innerHTML;
    }
    if (animate)
      slideIn([head, choice ? document.getElementById(panelId) : choices], choice ? '1.5em' : '-1.5em');
  }

  if (booking) {
    let current = null;
    booking.querySelectorAll('.choice').forEach((choice) =>
      choice.addEventListener('click', () => {
        current = choice;
        showStep(choice);
        booking.querySelector('.modal__back').focus();
      }),
    );
    booking.querySelector('.modal__back').addEventListener('click', () => {
      showStep(null);
      current?.focus();
    });
  }

  // ---- Case chips, the "Iné" field and the preview of the message ----
  // intro: the first lines of the message. Returns message() — the text we send — and reset().
  function cases(modal, intro) {
    const form = modal.querySelector('form');
    const chips = [...modal.querySelectorAll('.case')];
    const otherChip = modal.querySelector('.case[data-other]');
    const otherField = document.getElementById(otherChip.getAttribute('aria-controls'));
    const other = otherField.querySelector('textarea');
    const preview = modal.querySelector('.msg');
    const previewText = preview.querySelector('.msg__text');

    // What the visitor picked: "Bolí ma zub", "Iné: zub sa mi kýve", …
    const picked = () =>
      chips
        .filter((c) => c.getAttribute('aria-pressed') === 'true')
        .map((c) => {
          const label = c.textContent.trim();
          const extra = c === otherChip ? other.value.trim().replace(/\s+/g, ' ') : '';
          return extra ? `${label}: ${extra}` : label;
        });

    // The message we send. The preview shows it too, followed by the name and phone,
    // which the e-mail lists on lines of their own.
    function message() {
      const list = picked();
      const lines = [...intro];
      if (list.length) lines.push('', `S čím prichádzam: ${list.join(', ')}`);
      return lines.join('\n');
    }

    function render() {
      preview.hidden = picked().length === 0;
      const f = form.elements;
      previewText.textContent = [
        message(),
        '',
        `Meno: ${f.name.value.trim() || '—'}`,
        `Telefón: ${nationalDigits(f.phone.value).length === 9 ? f.phone.value : '—'}`,
      ].join('\n');
    }

    chips.forEach((chip) =>
      chip.addEventListener('click', () => {
        const on = chip.getAttribute('aria-pressed') !== 'true';
        chip.setAttribute('aria-pressed', String(on));
        if (chip === otherChip) {
          otherField.hidden = !on;
          if (on) other.focus();
        }
        render();
      }),
    );
    form.addEventListener('input', render);

    return {
      message,
      reset() {
        chips.forEach((c) => c.setAttribute('aria-pressed', 'false'));
        otherField.hidden = true;
        preview.open = false;
        render();
      },
    };
  }

  if (booking) {
    const callback = cases(booking, ['Dobrý deň,', 'prosím, zavolajte mi.']);
    setup(booking, '[data-modal-open]', {
      data: () => ({ message: callback.message(), form: 'termin' }),
      onReset: () => {
        callback.reset();
        showStep(null, { animate: false });
      },
    });
  }

  // ---- "Objednať sa na konzultáciu" ----
  const consult = document.getElementById('consult-modal');
  if (consult) {
    const consultation = cases(consult, ['Dobrý deň,', 'chcem sa objednať na konzultáciu.']);
    setup(consult, '[data-consult-open]', {
      data: () => ({ message: consultation.message(), form: 'konzultacia' }),
      onReset: consultation.reset,
    });
  }
})();
