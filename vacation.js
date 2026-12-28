export const vacationTitle = 'Ambulancia má dovolenku';

function clinicDate() {
  const parts = new Intl.DateTimeFormat('sk-SK', {
    timeZone: 'Europe/Bratislava',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const { year, month, day } = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${year}-${month}-${day}`;
}

export function createVacationNotice({ start, end }) {
  const notice = document.createElement('aside');
  notice.className = 'vacation-notice';
  notice.setAttribute('aria-label', 'Oznam o dovolenke');
  notice.innerHTML = `
    <div class="container vacation-notice__body">
      <strong class="vacation-notice__title">
        <i data-lucide="calendar-days" aria-hidden="true"></i>${vacationTitle}
      </strong>
      <span><time></time> – <time></time></span>
    </div>
  `;
  notice.querySelectorAll('time').forEach((time, index) => {
    const date = index === 0 ? start : end;
    const [year, month, day] = date.split('-');
    time.dateTime = date;
    time.textContent = `${Number(day)}. ${Number(month)}. ${year}`;
  });
  return notice;
}

async function loadActiveVacation() {
  try {
    const response = await fetch('/api/vacation?fresh');
    if (!response.ok) return null;
    const period = await response.json();
    if (!period?.start || !period.end) return null;
    const today = clinicDate();
    return period.start <= today && today <= period.end ? period : null;
  } catch {
    return null;
  }
}

const header = document.querySelector('header.header');
export const activeVacation = header ? loadActiveVacation() : Promise.resolve(null);
if (header) {
  activeVacation.then((period) => {
    if (!period) return;
    header.after(createVacationNotice(period));
    window.lucide?.createIcons();
  });
}
