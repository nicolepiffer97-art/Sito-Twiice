(() => {
  'use strict';

  function readTarget(board, x, y) {
    const hit = document.elementFromPoint(x, y);
    if (!board.contains(hit)) return null;
    const column = hit.closest('.game-column');
    if (column) return {element: column, slot: {kind: 'column', index: Number(column.dataset.column)}};
    const base = hit.closest('[data-kind="foundation"]');
    return base ? {element: base, slot: {kind: 'foundation', index: Number(base.dataset.index)}} : null;
  }

  function makePreview(board, cards, anchor) {
    const layer = document.createElement('div');
    layer.className = 'card-drag-preview';
    layer.setAttribute('aria-hidden', 'true');
    const originals = cards.map(card => board.querySelector(`button[data-card-id="${card.id}"]`));
    const pieces = originals.map(original => {
      const rect = original.getBoundingClientRect();
      const piece = document.createElement('div');
      piece.className = 'game-card';
      piece.innerHTML = original.querySelector('.playing-card-art').outerHTML;
      piece.style.cssText = `left:${rect.left - anchor.x}px;top:${rect.top - anchor.y}px;width:${rect.width}px;height:${rect.height}px`;
      layer.append(piece);
      original.classList.add('game-card-lifted');
      return {original, piece};
    });
    document.body.append(layer);
    return {layer, pieces};
  }

  window.installSolitaireDrag = (board, {readGame, drop}) => {
    const rules = window.TwiiceSolitaireRules;
    let drag = null;
    let blockClick = false;
    const gameChanged = () => readGame() !== drag.game || drag.moves !== drag.game.moves;

    function clear() {
      if (!drag) return;
      const {pointer, preview, target} = drag;
      drag = null;
      target?.element.classList.remove('game-drop-target');
      if (preview) {
        preview.layer.remove();
        for (const {original} of preview.pieces) original.classList.remove('game-card-lifted');
      }
      if (board.hasPointerCapture(pointer)) board.releasePointerCapture(pointer);
    }

    function update(event) {
      drag.preview.layer.style.transform = `translate(${event.clientX}px, ${event.clientY}px)`;
      const hit = readTarget(board, event.clientX, event.clientY);
      const valid = hit && rules.canMove(drag.game, drag.from, hit.slot, drag.cards);
      drag.target?.element.classList.remove('game-drop-target');
      drag.target = valid ? hit : null;
      drag.target?.element.classList.add('game-drop-target');
    }

    board.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      blockClick = false;
      clear();
      const button = event.target.closest('button[data-card-id]');
      const game = readGame();
      if (!button || rules.won(game)) return;
      const from = {kind: button.dataset.kind, index: Number(button.dataset.index), offset: Number(button.dataset.offset)};
      const cards = rules.runAt(game, from);
      if (!cards) return;

      drag = {pointer: event.pointerId, game, moves: game.moves, from, cards, anchor: {x: event.clientX, y: event.clientY}};
    });

    window.addEventListener('pointermove', event => {
      if (drag?.pointer !== event.pointerId) return;
      if (gameChanged()) { clear(); return; }
      if (!drag.preview) {
        if (Math.hypot(event.clientX - drag.anchor.x, event.clientY - drag.anchor.y) < 7) return;
        drag.preview = makePreview(board, drag.cards, drag.anchor);
        board.setPointerCapture(event.pointerId);
        blockClick = true;
      }

      update(event);
    });

    window.addEventListener('pointerup', event => {
      if (drag?.pointer !== event.pointerId) return;
      if (!drag.preview || gameChanged()) { clear(); return; }

      update(event);
      const {from, target, preview} = drag;
      const origins = new Map(preview.pieces.map(({original, piece}) =>
        [original.dataset.cardId, piece.getBoundingClientRect()]));
      clear();
      if (target) drop(from, target.slot, origins);
    });

    window.addEventListener('pointercancel', event => {
      if (drag?.pointer === event.pointerId) clear();
    });

    board.addEventListener('lostpointercapture', event => {
      if (event.target === board && drag?.pointer === event.pointerId) clear();
    });

    board.addEventListener('click', event => {
      if (!blockClick || event.detail === 0) return;
      blockClick = false;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);
  };
})();
