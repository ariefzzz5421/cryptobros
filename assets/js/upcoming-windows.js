// The same clock governs the board, news and bookmarked detail pages.
(() => {
  const nodes = [...document.querySelectorAll('[data-end], [data-last-day], [data-recheck]')];
  const format = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' });
  const history = document.getElementById('cbHistory');
  let timer;
  function refresh() {
    clearTimeout(timer);
    const now = Date.now();
    const today = format.format(now);
    let next = Infinity;
    for (const node of nodes) {
      const { end, lastDay, recheck } = node.dataset;
      // A review date suspends a plan without claiming an exact issuer deadline.
      if (recheck) {
        if (today >= recheck) {
          node.dataset.status = 'unconfirmed';
          node.querySelector('.window-state').textContent = 'Review required';
          node.querySelectorAll('[data-action]').forEach(a => { a.hidden = true; });
        } else {
          next = Math.min(next, Date.parse(recheck + 'T00:00:00+07:00') - now);
        }
        continue;
      }
      const remaining = Date.parse(end) - now;
      // For a date without an issuer time, stop advertising the window on that day.
      const over = end ? remaining <= 0 : lastDay < today;
      if (remaining > 0) {
        next = Math.min(next, remaining);
        if (remaining > 7 * 86400000) next = Math.min(next, remaining - 7 * 86400000);
      }
      if (lastDay && !over) next = Math.min(next, Date.parse(today + 'T00:00:00+07:00') + 86400000 - now);
      if (end) node.dataset.status = over ? 'expired' : remaining <= 7 * 86400000 ? 'ending_soon' : 'active';
      const label = node.querySelector('.window-state');
      if (label) {
        label.dataset.original ??= label.textContent;
        label.textContent = over ? (lastDay ? 'Past review date' : 'Ended · ' + label.dataset.original)
          : lastDay === today ? 'Check timing' : label.dataset.original;
      }
      node.classList.toggle('ended', over);
      node.querySelectorAll('[data-action]').forEach(a => { a.hidden = over; });
      if (history && over && node.matches('li') && node.parentNode !== history) {
        node.classList.add('expired');
        node.querySelector('details').open = false;
        history.append(node);
      }
    }
    if (history) {
      document.getElementById('cbHistN').textContent = history.childElementCount;
      document.getElementById('cbHistEmpty').hidden = history.childElementCount !== 0;
    }
    document.dispatchEvent(new Event('upcoming:refresh'));
    if (Number.isFinite(next)) timer = setTimeout(refresh, Math.min(next, 2147483647));
  }
  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', refresh);
  refresh();
})();
