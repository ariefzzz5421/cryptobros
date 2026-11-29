const INTERACTIVE = 'button, a.btn, .seg-btn, .source-link, .source-button, .landing-cta, .landing-route, .nft-read-link';

/* Reveal on scroll: panels and heroes rise in once as they enter the
   viewport. The hidden state is applied from JS only, so no-JS and
   reduced-motion readers always see the content; the CSS side animates
   transform/opacity only. */
const REVEALABLE = 'main .panel, main .route-hero, .command-deck';

function initReveal() {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const targets = document.querySelectorAll(REVEALABLE);
  if (!targets.length) return;
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.03, rootMargin: '0px 0px -4% 0px' });
  targets.forEach((node, index) => {
    node.classList.add('reveal');
    node.style.transitionDelay = `${Math.min(index % 4, 3) * 60}ms`;
    observer.observe(node);
  });
}

export function initMotion() {
  initReveal();
  document.addEventListener('pointerdown', (event) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const target = event.target.closest(INTERACTIVE);
    if (!target || target.matches('[disabled], [aria-disabled="true"]')) return;
    const bounds = target.getBoundingClientRect();
    const ripple = document.createElement('span');
    ripple.className = 'interaction-ripple';
    ripple.style.left = `${event.clientX - bounds.left}px`;
    ripple.style.top = `${event.clientY - bounds.top}px`;
    target.classList.add('has-interaction-ripple');
    target.append(ripple);
    ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
  }, { passive: true });
}
