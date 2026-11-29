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

  function collectSpiderRuns(game, pile) {
    while (pile.length >= 13) {
      const run = pile.slice(-13);
      if (!run.every((card, i) => card.up && card.rank === 13 - i && card.suit === run[0].suit)) return;
      game.completed.push(pile.splice(-13));
      reveal(pile);
    }
  }

  function move(game, from, to) {
    const source = getPile(game, from);
    const target = getPile(game, to);
    const cards = runAt(game, from);
    if (!cards || !target || source === target || to.kind === 'waste') return false;

    const first = cards[0];
    const top = last(target);
    if (to.kind === 'foundation') {
      if (cards.length !== 1 || first.suit !== to.index || first.rank !== target.length + 1) return false;
    } else if (top) {
      if (!top.up || top.rank !== first.rank + 1) return false;
      if (game.mode === classic && isRed(top) === isRed(first)) return false;
    } else if (game.mode === classic && first.rank !== 13) {
      return false;
    }

    target.push(...source.splice(-cards.length));
    if (from.kind === 'column') reveal(source);
    if (game.mode !== classic) collectSpiderRuns(game, target);
    game.moves++;
    return true;
  }

  function deal(game) {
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
        collectSpiderRuns(game, pile);
      }
    }
    game.moves++;
    return '';
  }

  function won(game) {
    return game.mode === classic ? game.foundations.every(pile => pile.length === 13) : game.completed.length === 8;
  }

  window.TwiiceSolitaireRules = { create, runAt, move, deal, won };
})();
