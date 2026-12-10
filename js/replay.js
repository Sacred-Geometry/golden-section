// "↻ Replay" under a page's hero drawing: plays its CSS draw-in again. Every .hero-replay button names
// its drawing in data-replay-target. The buttons stay hidden when the reader asks for reduced motion,
// since the drawing then appears without animation.

export function initReplay(root = document) {
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  const buttons = [...root.querySelectorAll('.hero-replay')];
  const sync = () => { for (const b of buttons) b.hidden = !motion.matches; };
  for (const b of buttons) {
    b.addEventListener('click', () => {
      const target = root.querySelector(b.dataset.replayTarget);
      if (!target) return;
      for (const a of target.getAnimations({ subtree: true })) { a.cancel(); a.play(); }
    });
  }
  motion.addEventListener('change', sync);
  sync();
}
