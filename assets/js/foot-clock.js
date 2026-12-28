/* Standard footer date: current date in WIB (Asia/Jakarta), date only —
   no live clock time. Re-renders on locale switch. */
import { localeTag } from './i18n.js';

function footStamp(now = new Date()) {
  return new Intl.DateTimeFormat(localeTag(), {
    timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric',
  }).format(now);
}

export function initFootClock() {
  const nodes = document.querySelectorAll('[data-foot-clock]');
  if (!nodes.length) return;
  const render = () => {
    const stamp = footStamp();
    nodes.forEach((node) => { node.textContent = stamp; });
  };
  render();
  window.addEventListener('localechange', render);
}
