// Booking popup: opens from any [data-modal-open], closes on ×, Esc or a click on the backdrop.
(() => {
  const modal = document.getElementById('booking-modal');
  if (!modal || typeof modal.showModal !== 'function') return; // old browsers keep the #kontakt link

  const form = document.getElementById('booking-form');

  document.querySelectorAll('[data-modal-open]').forEach((el) =>
    el.addEventListener('click', (e) => {
      e.preventDefault();
      modal.showModal();
    }),
  );

  modal.querySelector('[data-modal-close]').addEventListener('click', () => modal.close());
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.close(); // the backdrop is the <dialog> itself
  });
  // ---- Tabs ----
  const tabs = [...modal.querySelectorAll('[role="tab"]')];

  function selectTab(tab, focus = false) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (step) selectTab(tabs[(i + step + tabs.length) % tabs.length], true);
      else if (e.key === 'Home') selectTab(tabs[0], true);
      else if (e.key === 'End') selectTab(tabs[tabs.length - 1], true);
      else return;
      e.preventDefault();
    });
  });

  modal.addEventListener('close', () => {
    selectTab(tabs[0]);
    form.reset();
    form.querySelectorAll('[aria-invalid]').forEach((el) => setError(el, ''));
  });

  // ---- Phone mask: +421 xxx xxx xxx ----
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

  const phone = form.elements.phone;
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

  // ---- Validation: our own Slovak messages instead of the browser's bubbles ----
  const rules = {
    name: (v) => (v.trim().length < 2 ? 'Zadajte, prosím, meno a priezvisko.' : ''),
    phone: (v) => {
      const n = nationalDigits(v).length;
      if (!n) return 'Zadajte, prosím, telefónne číslo.';
      return n === 9 ? '' : 'Zadajte celé číslo v tvare +421 xxx xxx xxx.';
    },
    consent: (_, el) => (el.checked ? '' : 'Na odoslanie potrebujeme váš súhlas.'),
  };

  function setError(el, message) {
    const host = el.closest('.field, .consent');
    let note = host.querySelector('.field__error');
    if (!message) {
      el.removeAttribute('aria-invalid');
      host.classList.remove('is-invalid');
      note?.remove();
      return;
    }
    if (!note) {
      note = document.createElement('span');
      note.className = 'field__error';
      note.id = `err-${el.name}`;
      host.append(note);
    }
    note.textContent = message;
    el.setAttribute('aria-invalid', 'true');
    el.setAttribute('aria-describedby', note.id);
    host.classList.add('is-invalid');
  }

  const check = (el) => {
    const message = rules[el.name](el.value, el);
    setError(el, message);
    return !message;
  };

  Object.keys(rules).forEach((name) => {
    const el = form.elements[name];
    // Once a field has shown an error, re-check it as the visitor fixes it.
    el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', () => {
      if (el.hasAttribute('aria-invalid')) check(el);
    });
    el.addEventListener('blur', () => {
      if (el.type !== 'checkbox' && el.value.trim()) check(el);
    });
  });

  // No mail backend yet: hand the message to the visitor's mail app.
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const invalid = Object.keys(rules)
      .map((n) => form.elements[n])
      .filter((el) => !check(el));
    if (invalid.length) {
      invalid[0].focus();
      return;
    }

    const d = new FormData(form);
    const body = [`Meno: ${d.get('name')}`, `Telefón: ${d.get('phone')}`, '', d.get('message') || ''].join(
      '\n',
    );
    const subject = `Dopyt z webu – ${d.get('name')}`;
    window.location.href = `mailto:mail@zirkon.sk?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    modal.close();
  });
})();
