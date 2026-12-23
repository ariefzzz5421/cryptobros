/* speed-counter.js — Kinetic Speed Counter Numerals (Fullstack UI
   Architect v12 §6.3), vanilla edition.
 *
 * Hero numerals roll like an odometer: every digit of the formatted
 * string becomes a clipped reel cell (0.62em wide, 1em tall) holding a
 * vertical 0–9 stack, and the stack rolls to its target digit with the
 * §4 house easing. Every non-digit character ($, ., ,, %, B, +, −,
 * letters) stays a plain static span, so the assembled width is fully
 * determined by the final string — the reels never shift layout.
 *
 * DOM per digit cell:
 *   span.speed-digit > span.speed-stack > 10 × span.speed-line
 * Only the target line carries a real text node; every other line
 * paints its digit through CSS `content: attr(data-n)`. The stack can
 * therefore slide through the intermediate digits while the host
 * element's textContent still assembles to exactly the formatted
 * string. Screen readers get the string from the host's aria-label;
 * the reel internals are aria-hidden.
 *
 * Updates align from the RIGHT: the k-th digit from the right reuses
 * the k-th surviving reel from the right and rolls from its current
 * digit to the new one; positions that appear start at their target
 * (on first mount every reel starts at 0 and rolls up), positions
 * that vanish are dropped. Mass table cells never use this — it is
 * for the 3–6 hero numerals per page the spec allows. */

const STAGGER_MS = 25;

const motionReduced = () =>
  typeof window !== 'undefined'
  && typeof window.matchMedia === 'function'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const nextFrame = (fn) => {
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(fn);
  else setTimeout(fn, 16);
};

/* One reel cell parked at digit 0. `current` tracks the digit whose
   line holds the real text node (and therefore the last target). */
function createDigitCell() {
  const cell = document.createElement('span');
  cell.className = 'speed-digit';
  const stack = document.createElement('span');
  stack.className = 'speed-stack';
  const lines = [];
  for (let n = 0; n <= 9; n += 1) {
    const line = document.createElement('span');
    line.className = 'speed-line';
    line.dataset.n = String(n);
    stack.append(line);
    lines.push(line);
  }
  const text = document.createTextNode('0');
  lines[0].classList.add('has-text');
  lines[0].append(text);
  cell.append(stack);
  return { cell, stack, lines, text, current: 0 };
}

/* Move the real text node onto the target digit's line. The line it
   leaves falls back to painting its own digit via CSS content. */
function placeText(state, digit) {
  if (state.current !== digit) {
    state.lines[state.current].classList.remove('has-text');
    state.lines[digit].classList.add('has-text');
    state.lines[digit].append(state.text);
    state.current = digit;
  }
  state.text.textContent = String(digit);
}

function rollCell(state, digit, { instant = false, delay = 0 } = {}) {
  placeText(state, digit);
  const { stack } = state;
  if (instant) {
    stack.style.transition = 'none';
    stack.style.transitionDelay = '0ms';
    stack.style.transform = `translateY(${-digit * 1.15}em)`;
    /* Restore the stylesheet transition on the next frame so later
       rolls animate again; the transform is already final, so the
       restore itself cannot start an animation. */
    nextFrame(() => { stack.style.transition = ''; });
  } else {
    stack.style.transition = '';
    stack.style.transitionDelay = `${delay}ms`;
    stack.style.transform = `translateY(${-digit * 1.15}em)`;
  }
}

const states = new WeakMap();

/**
 * Set a hero numeral to a formatted string, rolling the reels.
 * Formatting is the caller's job (fmtUsd, fmtDom, fmtPrice, …) — this
 * only animates the string it is given.
 */
export function setSpeedValue(el, formatted, { animateMount = false } = {}) {
  if (!el) return;
  const value = String(formatted);
  el.classList.add('speed-counter');
  el.setAttribute('aria-label', value);

  let state = states.get(el);
  const firstMount = !state;
  if (firstMount) {
    const wrap = document.createElement('span');
    wrap.className = 'speed-cells';
    wrap.setAttribute('aria-hidden', 'true');
    el.replaceChildren(wrap);
    state = { wrap, digitCells: [] };
    states.set(el, state);
  }

  /* Parse into digit tokens and grouped static runs. */
  const tokens = [];
  for (const char of value) {
    if (char >= '0' && char <= '9') {
      tokens.push({ digit: Number(char) });
    } else {
      const last = tokens[tokens.length - 1];
      if (last && last.static != null) last.static += char;
      else tokens.push({ static: char });
    }
  }

  const digitTotal = tokens.reduce((sum, token) => sum + (token.digit != null ? 1 : 0), 0);
  const oldCells = state.digitCells;
  const reduced = motionReduced();
  const pendingRolls = [];
  const children = [];
  const nextCells = [];
  let digitIndex = 0;

  for (const token of tokens) {
    if (token.static != null) {
      const span = document.createElement('span');
      span.className = 'speed-static';
      span.textContent = token.static;
      children.push(span);
      continue;
    }
    /* Right-aligned pairing: this digit's rank from the right picks
       the surviving reel with the same rank from the right. */
    const fromRight = digitTotal - 1 - digitIndex;
    const oldIndex = oldCells.length - 1 - fromRight;
    let cellState = oldIndex >= 0 ? oldCells[oldIndex] : null;
    const isFresh = !cellState;
    if (isFresh) cellState = createDigitCell();
    children.push(cellState.cell);
    nextCells.push(cellState);
    const delay = digitIndex * STAGGER_MS;
    if (firstMount && animateMount && !reduced) {
      /* Opt-in hero mount: reels start at 0 and roll to the real digit
         next frame; aria-label already carries the exact final value. */
      rollCell(cellState, 0, { instant: true });
      placeText(cellState, token.digit);
      pendingRolls.push({ cellState, digit: token.digit, delay });
    } else if (firstMount || isFresh || reduced) {
      /* First paint is deterministic: the real value, never a rolling
         placeholder that can disagree with a neighbouring label. */
      /* A position that appears mid-life starts at its target. */
      rollCell(cellState, token.digit, { instant: true });
    } else {
      rollCell(cellState, token.digit, { delay });
    }
    digitIndex += 1;
  }

  state.wrap.replaceChildren(...children);
  state.digitCells = nextCells;

  if (pendingRolls.length) {
    nextFrame(() => {
      for (const { cellState, digit, delay } of pendingRolls) {
        /* A set that landed before this frame already moved the reel
           to a newer target — never roll it back to the mount value. */
        if (cellState.current !== digit) continue;
        cellState.stack.style.transition = '';
        cellState.stack.style.transitionDelay = `${delay}ms`;
        cellState.stack.style.transform = `translateY(${-digit * 1.15}em)`;
      }
    });
  }
}
