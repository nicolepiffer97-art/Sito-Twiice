(() => {
  'use strict';

  const overlay = document.querySelector('#game-victory');
  const stars = overlay.querySelector('.game-victory-stars');
  let pending;
  let dismiss;

  function reset() {
    clearTimeout(pending);
    clearTimeout(dismiss);
    overlay.hidden = true;
    stars.replaceChildren();
  }

  function celebrate(delay) {
    reset();
    pending = setTimeout(() => {
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const bursts = [[17, 34, 0], [79, 24, 180], [73, 69, 430], [29, 68, 600]];
        const colors = ['#f9ecaa', '#c2fdc7', '#cddafe', '#ffffff'];
        for (const [x, y, time] of bursts) {
          for (let i = 0; i < 13; i++) {
            const theta = i * Math.PI * 2 / 13;
            const radius = 58 + i % 4 * 16;
            const star = document.createElement('span');
            star.textContent = i % 3 === 0 ? '★' : '✦';
            star.style.cssText = `--x:${x}%;--y:${y}%;--dx:${Math.cos(theta) * radius}px;--dy:${Math.sin(theta) * radius}px;--delay:${time}ms;color:${colors[i % colors.length]}`;
            stars.append(star);
          }
        }
      }
      overlay.hidden = false;
      dismiss = setTimeout(reset, 2450);
    }, delay);
  }

  window.TwiiceSolitaireVictory = { celebrate, reset };
})();
