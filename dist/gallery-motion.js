(() => {
  'use strict';

  window.animateProjectGallery = detail => {
    if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches) return;

    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        if (motion.matches) continue;
        target.animate([
          { transform: 'translateY(16px)', opacity: 0.62 },
          { transform: 'translateY(0)', opacity: 1 }
        ], {
          duration: 500,
          delay: Number(target.dataset.motionDelay),
          easing: 'cubic-bezier(.2,.7,.3,1)',
          fill: 'backwards'
        });
      }
    }, { threshold: 0.16 });

    detail.querySelectorAll('.pin-tile').forEach((tile, index) => {
      tile.dataset.motionDelay = (index % 4) * 38;
      observer.observe(tile);
    });
  };
})();
