/* Motion is CSS-only by design (design.md: motion-cut by default).
   Interactive feedback is a hover/focus rule or accent change; data
   refreshes update in place. There is deliberately no pointer ripple
   and no scroll reveal: panels render immediately, so nothing delays
   reading. The functional motion that remains — the market-tape
   marquee, skeleton shimmers, the busy-dot pulse, globe fly-to and
   chart interactions — lives in CSS and the owning modules, and every
   piece honours prefers-reduced-motion. */
export function initMotion() {}
