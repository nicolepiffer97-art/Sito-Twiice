(() => {
  'use strict';

  const classic = 'classic';
  const isRed = card => card.suit === 1 || card.suit === 3;
  const last = pile => pile[pile.length - 1];

  function create(mode, suitCount = 1, random = Math.random) {
    const isClassic = mode === classic;
    const suits = isClassic || suitCount === 4 ? [0, 1, 2, 3] : suitCount === 2 ? [0, 1] : [0];
    const deck = Array.from({length: isClassic ? 52 : 104}, (_, id) => ({
      id, suit: suits[Math.floor(id / 13) % suits.length], rank: id % 13 + 1, up: false
    }));

    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }

    const columns = Array.from({length: isClassic ? 7 : 10}, (_, i) => {
      const pile = deck.splice(0, isClassic ? i + 1 : i < 4 ? 6 : 5);
      last(pile).up = true;
      return pile;
    });

    return {mode, suitCount, columns, stock: deck, waste: [], foundations: [[], [], [], []], completed: [], moves: 0};
  }

  function getPile(game, slot) {
    if (slot.kind === 'column') return game.columns[slot.index];
    if (game.mode !== classic) return null;
    if (slot.kind === 'waste') return game.waste;
    if (slot.kind === 'foundation') return game.foundations[slot.index];
    return null;
  }

  function runAt(game, from) {
    const pile = getPile(game, from);
    if (!pile) return null;
    const offset = from.kind === 'column' ? from.offset : pile.length - 1;
    if (!pile[offset]?.up) return null;

    const cards = pile.slice(offset);
    const valid = cards.every((card, i) => {
      if (i === 0) return true;
      const prev = cards[i - 1];
      return card.up && prev.rank === card.rank + 1 &&
        (game.mode === classic ? isRed(prev) !== isRed(card) : prev.suit === card.suit);
    });
    return valid ? cards : null;
  }

  function reveal(pile) {
    const top = last(pile);
    if (top) top.up = true;
  }

  function collectSpiderRuns(game, pile, onComplete) {
    while (pile.length >= 13) {
      const run = pile.slice(-13);
      if (!run.every((card, i) => card.up && card.rank === 13 - i && card.suit === run[0].suit)) return;
      const cards = pile.splice(-13);
      game.completed.push(cards);
      onComplete?.({cards, column: game.columns.indexOf(pile), stack: game.completed.length - 1});
      reveal(pile);
    }
  }

  function canMove(game, from, to, cards) {
    const source = getPile(game, from);
    const target = getPile(game, to);
    if (!cards || !target || source === target || to.kind === 'waste') return false;

    const first = cards[0];
    const top = last(target);
    if (to.kind === 'foundation') {
      return cards.length === 1 && first.suit === to.index && first.rank === target.length + 1;
    }
    if (!top) return game.mode !== classic || first.rank === 13;
    return top.up && top.rank === first.rank + 1 &&
      (game.mode !== classic || isRed(top) !== isRed(first));
  }

  function autoTarget(game, from, cards = runAt(game, from)) {
    if (!cards || from.kind === 'foundation') return null;
    const first = cards[0];
    if (game.mode === classic) {
      const foundation = {kind: 'foundation', index: first.suit};
      if (canMove(game, from, foundation, cards)) return foundation;
    }

    let candidate = null;
    let score = -1;
    game.columns.forEach((pile, index) => {
      const slot = {kind: 'column', index};
      const target = last(pile);
      if (!target && from.kind === 'column' && from.offset === 0) return;
      if (!canMove(game, from, slot, cards)) return;
      const priority = target ? (target.suit === first.suit ? 3 : 2) : 1;
      if (priority > score) {
        candidate = slot;
        score = priority;
      }
    });
    return candidate;
  }

  function move(game, from, to, onComplete) {
    const cards = runAt(game, from);
    if (!canMove(game, from, to, cards)) return false;

    const source = getPile(game, from);
    const target = getPile(game, to);
    target.push(...source.splice(-cards.length));
    if (from.kind === 'column') reveal(source);
    if (game.mode !== classic) collectSpiderRuns(game, target, onComplete);
    game.moves++;
    return true;
  }

  function deal(game, onComplete) {
    if (game.mode === classic) {
      if (game.stock.length) {
        const card = game.stock.pop();
        card.up = true;
        game.waste.push(card);
      } else {
        if (!game.waste.length) return 'Il tallone è vuoto.';
        game.stock = game.waste.splice(0).reverse();
        for (const card of game.stock) card.up = false;
      }
    } else {
      if (!game.stock.length) return 'Hai distribuito tutte le carte.';
      if (game.columns.some(pile => pile.length === 0)) return 'Riempi le colonne vuote prima di distribuire altre carte.';
      for (const pile of game.columns) {
        const card = game.stock.pop();
        card.up = true;
        pile.push(card);
        collectSpiderRuns(game, pile, onComplete);
      }
    }
    game.moves++;
    return '';
  }

  function won(game) {
    return game.mode === classic ? game.foundations.every(pile => pile.length === 13) : game.completed.length === 8;
  }

  function finishPlan(game) {
    if (game.mode !== classic || won(game) || game.columns.some(pile => pile.some(card => !card.up))) return null;

    const next = structuredClone(game);
    const plan = [];
    let draws = 0;

    while (!won(next)) {
      const exposed = next.columns.map((pile, index) => ({kind: 'column', index, offset: pile.length - 1}));
      exposed.push({kind: 'waste'});
      const from = exposed.find(slot => {
        const cards = runAt(next, slot);
        return cards && canMove(next, slot, {kind: 'foundation', index: cards[0].suit}, cards);
      });

      if (from) {
        const to = {kind: 'foundation', index: runAt(next, from)[0].suit};
        move(next, from, to);
        plan.push({from, to});
        draws = 0;
      } else {
        // One complete trip through the available cards is enough to detect a stalled plan.
        if (draws >= next.stock.length + next.waste.length + 1 || deal(next)) return null;
        if (draws === 0) plan.push({draws: 0});
        plan[plan.length - 1].draws++;
        draws++;
      }
    }

    return plan;
  }

  window.TwiiceSolitaireRules = { create, runAt, canMove, autoTarget, move, deal, won, finishPlan };
})();
