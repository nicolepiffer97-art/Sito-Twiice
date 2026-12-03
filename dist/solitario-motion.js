(() => {
  'use strict';

  const cards = board => [...board.querySelectorAll('[data-card-id]')];

  window.captureSolitaireMotion = (board, fromStock = false, origins) => {
    if (!Element.prototype.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

    const before = new Map(cards(board).map(card => [card.dataset.cardId, {
      rect: origins?.get(card.dataset.cardId) ?? card.getBoundingClientRect(),
      faceUp: card.dataset.faceUp === 'true',
      column: card.closest('[data-column]')?.dataset.column
    }]));
    const stock = fromStock ? board.querySelector('[data-deal]')?.getBoundingClientRect() : null;

    const fanSample = board.classList.contains('is-spider') && board.querySelector('.game-column .game-card:nth-child(2)');
    const step = fanSample ? Number(fanSample.style.getPropertyValue('--step')) : 0;
    const fan = step ? parseFloat(getComputedStyle(fanSample).top) / step : 20;

    return (completions = [], fast = false) => {
      window.animateSpiderStacks(board, completions, before, stock, fan);
      const pieces = cards(board).map(card => [card, card.getBoundingClientRect()]);
      let dealt = 0;
      for (const [card, end] of pieces) {
        const previous = before.get(card.dataset.cardId);
        const start = previous?.rect ?? stock;
        if (!start || card.dataset.faceUp !== 'true') continue;

        const x = start.left - end.left;
        const y = start.top - end.top;
        const travels = Math.abs(x) > 1 || Math.abs(y) > 1;
        const flip = !previous?.faceUp;
        if (!travels && !flip) continue;

        const delay = !previous ? dealt++ * 22 : 0;
        const duration = fast ? (flip ? 145 : 105) : (flip ? 360 : 250);
        const timing = {duration, delay, fill: 'both', easing: 'cubic-bezier(.22,.65,.32,1)'};
        const translate = `translate(${x}px, ${y}px)`;
        const halfway = `translate(${x * .34}px, ${y * .34}px)`;
        const frames = flip ? [
          {transform: `${translate} perspective(550px) rotateY(0deg)`, offset: 0},
          {transform: `${halfway} perspective(550px) rotateY(90deg)`, offset: .49},
          {transform: `${halfway} perspective(550px) rotateY(-90deg)`, offset: .5},
          {transform: 'translate(0, 0) perspective(550px) rotateY(0deg)', offset: 1}
        ] : [{transform: translate}, {transform: 'translate(0, 0)'}];

        card.classList.add('game-card-moving');
        if (flip) {
          const reverse = document.createElement('span');
          reverse.className = 'game-card-reverse';
          reverse.setAttribute('aria-hidden', 'true');
          reverse.innerHTML = window.TwiiceCardArt.back(previous ? 'bordeaux' : 'blu');
          card.append(reverse);
          reverse.animate([{opacity: 1}, {opacity: 1, offset: .49}, {opacity: 0, offset: .5}, {opacity: 0}],
            {...timing, easing: 'linear'});
        }
        const motion = card.animate(frames, timing);
        motion.onfinish = () => {
          card.classList.remove('game-card-moving');
          card.querySelector('.game-card-reverse')?.remove();
          motion.cancel();
        };
      }
    };
  };
})();
