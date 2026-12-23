/* speed-counter.js — flat rAF numeral animation.
 *
 * The old odometer built a clipped 0–9 reel for every digit. On iOS
 * Safari those stacked reels could paint over each other or settle on
 * a digit that disagreed with the formatted value. This replacement
 * deliberately renders exactly one flat span. The first value is the
 * real formatted value (never an animation from zero); later numeric
 * updates ease for 450ms and always lock to the caller's exact string
 * at completion, on reduced motion, and when the page is backgrounded.
 */

const DURATION_MS = 450;
const states = new WeakMap();

const motionReduced = () =>
  typeof window !== 'undefined'
  && typeof window.matchMedia === 'function'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const pageHidden = () =>
  typeof document !== 'undefined' && document.hidden === true;

function parseFormatted(value) {
  const match = /[-−+]?\d[\d,]*(?:\.\d+)?/.exec(value);
  if (!match) return null;
  const token = match[0];
  const numeric = Number(token.replace('−', '-').replaceAll(',', ''));
  if (!Number.isFinite(numeric)) return null;
  const decimal = token.split('.')[1];
  return {
    value: numeric,
    prefix: value.slice(0, match.index),
    suffix: value.slice(match.index + token.length),
    decimals: decimal ? decimal.length : 0,
    grouped: token.includes(','),
    minus: token.startsWith('−') ? '−' : '-',
    plus: token.startsWith('+'),
  };
}

function formatIntermediate(parsed, value) {
  const sign = value < 0 ? parsed.minus : (parsed.plus && value > 0 ? '+' : '');
  const absolute = Math.abs(value);
  const body = parsed.grouped
    ? absolute.toLocaleString('en-US', {
      minimumFractionDigits: parsed.decimals,
      maximumFractionDigits: parsed.decimals,
    })
    : absolute.toFixed(parsed.decimals);
  return `${parsed.prefix}${sign}${body}${parsed.suffix}`;
}

function cancelAnimation(state) {
  state.token += 1;
  if (state.frame != null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(state.frame);
  }
  state.frame = null;
}

function lockValue(state, formatted, parsed = parseFormatted(formatted)) {
  cancelAnimation(state);
  state.span.textContent = formatted;
  state.formatted = formatted;
  state.parsed = parsed;
}

function ensureState(el) {
  let state = states.get(el);
  if (state) return state;

  const span = document.createElement('span');
  span.className = 'speed-value';
  span.setAttribute('aria-hidden', 'true');
  el.replaceChildren(span);
  state = {
    span,
    formatted: null,
    parsed: null,
    frame: null,
    token: 0,
    onVisibilityChange: null,
  };
  state.onVisibilityChange = () => {
    if (pageHidden() && state.formatted != null) {
      lockValue(state, state.formatted, state.parsed);
    }
  };
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', state.onVisibilityChange);
  }
  states.set(el, state);
  return state;
}

/**
 * Set a hero numeral to a formatted string.
 * Formatting remains the caller's job; the final rendered text is
 * always `formatted`, byte for byte.
 */
export function setSpeedValue(el, formatted) {
  if (!el) return;
  const value = String(formatted);
  el.classList.add('speed-counter');
  el.setAttribute('aria-label', value);

  const state = ensureState(el);
  const next = parseFormatted(value);
  const previous = state.parsed;
  const firstValue = state.formatted == null;

  if (
    firstValue
    || !next
    || !previous
    || previous.value === next.value
    || motionReduced()
    || pageHidden()
    || typeof requestAnimationFrame !== 'function'
  ) {
    lockValue(state, value, next);
    return;
  }

  cancelAnimation(state);
  const token = state.token;
  state.formatted = value;
  state.parsed = next;
  const from = previous.value;
  const to = next.value;
  let startedAt = null;

  const tick = (now) => {
    if (token !== state.token) return;
    if (pageHidden() || motionReduced()) {
      lockValue(state, value, next);
      return;
    }
    if (startedAt == null) startedAt = now;
    const progress = Math.min(Math.max((now - startedAt) / DURATION_MS, 0), 1);
    if (progress >= 1) {
      lockValue(state, value, next);
      return;
    }
    const eased = 1 - ((1 - progress) ** 3);
    state.span.textContent = formatIntermediate(next, from + ((to - from) * eased));
    state.frame = requestAnimationFrame(tick);
  };

  state.frame = requestAnimationFrame(tick);
}
