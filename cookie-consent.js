(() => {
  const footer = document.querySelector('.footer__bottom');
  if (!footer) return;

  const storageKey = 'zircon-cookie-consent';
  const measurementId = 'G-QC7YXYC1BW';
  const disableKey = 'ga-disable-' + measurementId;
  // Vercel deployment URLs, local servers and the admin page cannot run the tag.
  const isProduction = window.location.origin === 'https://www.zircon-clinic.sk';
  let tagAdded = false;
  let settingsOpen = false;

  const banner = document.createElement('section');
  banner.className = 'cookie-banner';
  banner.id = 'cookie-settings';
  banner.setAttribute('aria-labelledby', 'cookie-settings-title');
  banner.innerHTML = `
    <div>
      <h2 id="cookie-settings-title" tabindex="-1">Nastavenia cookies</h2>
      <p>Analytické cookies nám pomáhajú zlepšovať web. Používame ich iba s vaším súhlasom. Svoj výber môžete kedykoľvek zmeniť v pätičke.</p>
    </div>
    <div class="cookie-banner__actions">
      <button type="button" class="btn btn--ghost" data-cookie-choice="denied">Odmietnuť</button>
      <button type="button" class="btn btn--ghost" data-cookie-choice="granted">Prijať</button>
    </div>
  `;

  const settings = document.createElement('button');
  settings.type = 'button';
  settings.className = 'footer__cookies';
  settings.textContent = 'Nastavenia cookies';
  settings.setAttribute('aria-controls', banner.id);
  footer.append(settings);
  document.body.prepend(banner);

  function readChoice() {
    try {
      const value = localStorage.getItem(storageKey);
      return value === 'granted' || value === 'denied' ? value : null;
    } catch {
      return null;
    }
  }

  let choice = readChoice();

  function setAnalytics(allowed) {
    if (!isProduction) return;
    window[disableKey] = !allowed;
    if (!allowed || tagAdded) return;

    tagAdded = true;
    window.dataLayer = window.dataLayer || [];
    function gtag() {
      window.dataLayer.push(arguments);
    }
    gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    gtag('js', new Date());
    gtag('config', measurementId, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });

    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
    document.head.append(tag);
  }

  function expireAnalyticsCookies() {
    if (!isProduction) return;
    for (const name of ['_ga', '_ga_' + measurementId.slice(2)]) {
      const expired = name + '=; Max-Age=0; Path=/; Secure';
      document.cookie = expired;
      document.cookie = expired + '; Domain=www.zircon-clinic.sk';
      document.cookie = expired + '; Domain=zircon-clinic.sk';
    }
  }

  function render() {
    banner.hidden = Boolean(choice) && !settingsOpen;
    settings.setAttribute('aria-expanded', String(!banner.hidden));
    setAnalytics(choice === 'granted');
  }

  function closeSettings() {
    settingsOpen = false;
    render();
    settings.focus({ preventScroll: true });
  }

  for (const button of banner.querySelectorAll('[data-cookie-choice]')) {
    button.addEventListener('click', () => {
      choice = button.dataset.cookieChoice;
      try {
        localStorage.setItem(storageKey, choice);
      } catch {
        // The current selection still applies when the browser blocks storage.
      }
      if (settingsOpen) closeSettings();
      else render();
      if (choice === 'denied') expireAnalyticsCookies();
    });
  }

  settings.addEventListener('click', () => {
    settingsOpen = true;
    render();
    banner.querySelector('h2').focus({ preventScroll: true });
  });

  banner.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && settingsOpen) {
      event.stopPropagation();
      closeSettings();
    }
  });

  function syncChoice() {
    const saved = readChoice();
    if (saved === choice) return;
    const revoked = choice === 'granted' && saved !== 'granted';
    choice = saved;
    render();
    if (revoked) expireAnalyticsCookies();
  }

  window.addEventListener('storage', (event) => {
    if (event.key === storageKey || event.key === null) syncChoice();
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) syncChoice();
  });

  render();
})();
