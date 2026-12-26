// Same rules as RentFlow packages/core/src/billing: rent = rent × days / days in month,
// rounded to the rupee; electricity is split by tenant-days, spare paise to whoever stayed longest.
(() => {
  const $ = id => document.getElementById(id), MONTH = 30, UNITS = 120, RATE = 800, WIFI = 20000;
  const rent = (p, d) => d === MONTH ? p : Math.floor((p * d + MONTH * 50) / (MONTH * 100)) * 100;
  const money = p => '₹' + (p / 100).toLocaleString('en-IN', { minimumFractionDigits: p % 100 ? 2 : 0, maximumFractionDigits: 2 });
  const rows = (r, e) => [['Rent', r], ['Electricity', e], ['Wi-Fi', WIFI], ['Total', r + e + WIFI]].map(([k, v]) => `<div><dt>${k}</dt><dd>${money(v)}</dd></div>`).join('');
  $('month').innerHTML = '<i></i>'.repeat(MONTH);
  function draw() {
    const day = +$('day').value, days = MONTH - day + 1, cost = UNITS * RATE, total = MONTH + days;
    const b = Math.floor(cost * days / total), a = cost - b;
    $('dayOut').textContent = day + ' November'; $('day').setAttribute('aria-valuetext', `${day} November, ${days} days`);
    $('daysB').textContent = `Here ${days} of ${MONTH} days`;
    $('billA').innerHTML = rows(rent(200000, MONTH), a); $('billB').innerHTML = rows(rent(400000, days), b);
    $('rule').textContent = `The meter shows 120 units, or ₹960. Arjun was here ${MONTH} days and Meera ${days}, so it splits ${MONTH} to ${days}. Wi-Fi is a flat charge.`;
    [...$('month').children].forEach((c, i) => c.className = i + 1 >= day ? 'two' : '');
  }
  $('day').addEventListener('input', draw); draw();
})();
