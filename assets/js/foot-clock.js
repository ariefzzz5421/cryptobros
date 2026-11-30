/* Standard footer clock: the current date and time in WIB (Asia/Jakarta),
   rendered into the [data-foot-clock] slot of the site-wide footer bar.
   Ticks every 20 seconds and re-renders on a locale switch so the date
   follows the reader's language. */
import { localeTag } from './i18n.js';

function footStamp(now = new Date()) {
  const date = new Intl.DateTimeFormat(localeTag(), {
    timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric',
  }).format(now);
  const time = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(now).replace(':', '.');
  return `${date} · ${time} WIB`;
}

export function initFootClock() {
  const nodes = document.querySelectorAll('[data-foot-clock]');
  if (!nodes.length) return;
  const render = () => {
    const stamp = footStamp();
    nodes.forEach((node) => { node.textContent = stamp; });
  };
  render();
  window.setInterval(render, 20000);
  window.addEventListener('localechange', render);
}
