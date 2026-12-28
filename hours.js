import { activeVacation, vacationTitle } from './vacation.js';

// Fills the opening hours in the "Kontakt" block on the home page from /api/hours (edited in /admin).
// The hours written in index.html stay as the fallback while loading or if the request fails.
// Today's row is highlighted and the badge above says whether the clinic works today
// (clinic time, Europe/Bratislava, whatever the visitor's own time zone).
(function () {
  var grid = document.getElementById('opening-hours');
  if (!grid) return;
  var badge = document.getElementById('hours-today');
  var names = ['Pondelok', 'Utorok', 'Streda', 'Štvrtok', 'Piatok', 'Sobota', 'Nedeľa'];

  function minutes(value) {
    var parts = String(value).split(':');
    return Number(parts[0]) * 60 + Number(parts[1]);
  }

  // Day of the week (0 = Monday) and minutes since midnight in Slovakia.
  function clinicNow() {
    var parts = {};
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Bratislava',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date())
      .forEach(function (p) {
        parts[p.type] = p.value;
      });
    return {
      day: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(parts.weekday),
      time: Number(parts.hour) * 60 + Number(parts.minute),
    };
  }

  // The hours written in the HTML, in the same shape as /api/hours.
  function fromHtml() {
    return Array.prototype.map.call(grid.querySelectorAll('dd'), function (dd) {
      var m = /^(\d{1,2}:\d{2})-(\d{1,2}:\d{2})$/.exec(dd.textContent.trim());
      return m ? { closed: false, from: m[1], to: m[2] } : { closed: true };
    });
  }

  function markToday(days, vacation) {
    if (vacation) {
      badge.textContent = vacationTitle;
      badge.classList.add('is-closed');
      badge.hidden = false;
      return;
    }
    var now = clinicNow();
    if (now.day < 0) return;
    var dts = grid.querySelectorAll('dt');
    var dds = grid.querySelectorAll('dd');
    if (dts[now.day]) dts[now.day].classList.add('is-today');
    if (dds[now.day]) dds[now.day].classList.add('is-today');
    if (!badge) return;
    var today = days[now.day];
    var text;
    var closed = true;
    if (!today || today.closed) {
      text = 'Dnes neordinujeme';
    } else if (now.time < minutes(today.from)) {
      text = 'Dnes ordinujeme od ' + today.from + ' do ' + today.to;
      closed = false;
    } else if (now.time < minutes(today.to)) {
      text = 'Dnes ordinujeme do ' + today.to;
      closed = false;
    } else {
      text = 'Dnes už neordinujeme';
    }
    badge.textContent = text;
    badge.classList.toggle('is-closed', closed);
    badge.hidden = false;
  }

  function render(data) {
    if (!data || !Array.isArray(data.days) || data.days.length !== 7) return false;
    var nodes = [];
    data.days.forEach(function (day, i) {
      var dt = document.createElement('dt');
      dt.textContent = names[i];
      var dd = document.createElement('dd');
      dd.textContent = day.closed ? 'neordinuje' : day.from + '-' + day.to;
      nodes.push(dt, dd);
    });
    grid.replaceChildren.apply(grid, nodes);
    grid.dataset.loaded = '';
    return true;
  }

  var hours = fetch('/api/hours')
    .then(function (r) {
      return r.ok ? r.json() : null;
    })
    .catch(function () {
      // Keep the hours from the HTML.
      return null;
    });
  Promise.all([hours, activeVacation]).then(function ([data, vacation]) {
    markToday(render(data) ? data.days : fromHtml(), vacation);
  });
})();
