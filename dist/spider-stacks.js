(() => {
  'use strict';

  function transform(rect, scale = 1) {
    return `translate(${rect.left}px, ${rect.top}px) scale(${scale})`;
  }

  function collect(board, completion, before, stock, fan) {
    const {cards, column, stack} = completion;
    const destination = board.querySelector(`[data-spider-stack="${stack}"]`);
    const columnElement = board.querySelector(`[data-column="${column}"]`);
    if (!destination || !columnElement) return;

    const end = destination.getBoundingClientRect();
    const columnRect = columnElement.getBoundingClientRect();
    const previousInColumn = card => {
      const previous = before.get(String(card.id));
      return previous?.column === String(column) ? previous.rect : null;
    };
    const anchorIndex = cards.findIndex(previousInColumn);
    const anchor = anchorIndex >= 0 ? previousInColumn(cards[anchorIndex]) : columnRect;
    const firstTop = anchor.top - Math.max(0, anchorIndex) * fan;
    const width = columnRect.width;
    const height = width * 290 / 208;
    if (!width || !end.width) return;

    const art = window.TwiiceCardArt;
    destination.style.visibility = 'hidden';
    let remaining = cards.length;
    const pieces = [];
    for (let i = cards.length - 1; i >= 0; i--) {
      const card = cards[i];
      const previous = before.get(String(card.id));
      const inColumn = previousInColumn(card) || {left: columnRect.left, top: firstTop + i * fan};
      const start = previous?.rect ?? stock ?? inColumn;
      const piece = document.createElement('div');
      piece.className = 'spider-stack-flight';
      piece.setAttribute('aria-hidden', 'true');
      piece.style.width = `${width}px`;
      piece.style.height = `${height}px`;
      piece.innerHTML = art.face(art.suits[card.suit].id, card.rank - 1);
      board.append(piece);
      pieces.push(piece);
      const edge = Math.min(i, 4) * .75;
      const resting = {left: end.left + edge, top: end.top + edge};

      const motion = piece.animate([
        {transform: transform(start), offset: 0},
        {transform: transform(inColumn), offset: .34, easing: 'cubic-bezier(.55,.04,.25,1)'},
        {transform: transform(resting, end.width / width), offset: 1}
      ], {duration: 520, delay: (cards.length - 1 - i) * 14, fill: 'both', easing: 'ease-out'});
      motion.onfinish = () => {
        remaining--;
        if (remaining) return;
        for (const arrived of pieces) arrived.remove();
        destination.style.visibility = '';
      };
    }
  }

  window.animateSpiderStacks = (board, completions, before, stock, fan) => {
    for (const completion of completions) collect(board, completion, before, stock, fan);
  };
})();
