(() => {
  'use strict';

  const rules = window.TwiiceSolitaireRules;
  const art = window.TwiiceCardArt;
  const board = document.querySelector('#game-board');
  const status = document.querySelector('#game-status');
  const undo = document.querySelector('#game-undo');
  const finish = document.querySelector('#game-finish');
  const newGame = document.querySelector('#game-new');
  const clock = document.querySelector('#game-time');
  const victory = window.TwiiceSolitaireVictory;
  const manual = document.querySelector('#game-manual');
  const level = document.querySelector('#game-level');
  const suitSelect = document.querySelector('#game-suits');
  const modeButtons = document.querySelectorAll('[data-mode]');
  const instructions = {
    classic: 'Tocca o trascina una carta scoperta o una sequenza decrescente a colori alterni. Con Mossa manuale puoi scegliere anche la destinazione. Solo i Re possono occupare colonne vuote. Completa le quattro basi dall’Asso al Re, una per seme.',
    spider: 'Tocca o trascina una carta o una sequenza decrescente dello stesso seme. Puoi appoggiarle su una carta di valore superiore di uno, anche di un altro seme, o in una colonna vuota. Completa otto sequenze dal Re all’Asso. Per distribuire una nuova fila, tutte le colonne devono contenere almeno una carta.'
  };

  const saveKey = 'twiice-solitaire-v1';
  const modes = ['classic', 'spider'];
  const saved = loadGames();
  const games = saved.games;
  let mode = saved.mode;
  let selection = null;
  let message = '';
  let current;
  let activeSince = null;
  let shownSeconds = -1;
  let pendingFinish = null;
  let finishing = false;
  const top = pile => pile[pile.length - 1];
  const key = slot => `${slot.kind}-${slot.index ?? 0}-${slot.offset ?? 0}`;
  const isManual = () => manual.getAttribute('aria-pressed') === 'true';

  function loadGames() {
    const fallback = {mode: 'classic', games: {}, manual: false};
    try {
      const data = JSON.parse(localStorage.getItem(saveKey));
      if (!data) return fallback;
      for (const name of modes) {
        const session = data.games?.[name];
        if (session?.game?.mode === name && Array.isArray(session.history)) {
          session.elapsedMs = Number.isFinite(session.elapsedMs) && session.elapsedMs >= 0 ? session.elapsedMs : 0;
          fallback.games[name] = session;
        }
      }
      if (fallback.games[data.mode]) fallback.mode = data.mode;
      fallback.manual = data.manual === true;
    } catch {
      // The game is still playable if storage is unavailable.
    }
    return fallback;
  }

  function saveGames() {
    const sessions = {};
    for (const name of modes) {
      const session = games[name];
      if (session) {
        // Preserve undo across reloads without letting long sessions fill storage.
        sessions[name] = {game: session.game, history: session.history.slice(-40), elapsedMs: elapsed(session)};
      }
    }
    try {
      localStorage.setItem(saveKey, JSON.stringify({mode, games: sessions, manual: isManual()}));
    } catch {
      // Storage can be unavailable in private browsing or over quota.
    }
  }

  function elapsed(session) {
    const active = session === current && activeSince !== null ? performance.now() - activeSince : 0;
    return session.elapsedMs + active;
  }

  function showClock() {
    const seconds = Math.floor(elapsed(current) / 1000);
    if (seconds === shownSeconds) return;
    shownSeconds = seconds;
    const pad = n => String(n).padStart(2, '0');
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    clock.textContent = hours ? `${hours}:${pad(minutes % 60)}:${pad(seconds % 60)}` : `${pad(minutes)}:${pad(seconds % 60)}`;
    clock.dateTime = `PT${seconds}S`;
  }

  function pauseClock() {
    if (activeSince !== null) current.elapsedMs = elapsed(current);
    activeSince = null;
  }

  function syncClock() {
    if (document.hidden || rules.won(current.game)) {
      pauseClock();
    } else if (activeSince === null) {
      activeSince = performance.now();
    }
    showClock();
  }

  function start() {
    pauseClock();
    victory.reset();
    current = {game: rules.create(mode, Number(suitSelect.value)), history: [], elapsedMs: 0};
    games[mode] = current;
    selection = null;
    message = '';
    render();
    saveGames();
  }

  function accessibleCard(card) {
    return art.face(art.suits[card.suit].id, card.rank - 1);
  }

  function cardButton(slot, card, glyph = '', position = 0) {
    const id = key(slot);
    const selected = selection && key(selection) === id;
    const name = card ? art.label(card) : slot.kind === 'foundation'
      ? `Base di ${art.suits[slot.index].id} vuota` : `Colonna ${slot.index + 1} vuota`;
    const marker = glyph ? `<span aria-hidden="true">${glyph}</span>` : '';
    return `<button class="game-card${card ? '' : ' game-slot'}" type="button"
      data-kind="${slot.kind}" data-index="${slot.index ?? 0}" data-offset="${slot.offset ?? 0}" data-key="${id}"
      ${card ? `data-card-id="${card.id}" data-face-up="true"` : ''} style="--step:${position}" aria-label="${name}" aria-pressed="${Boolean(selected)}">${card ? accessibleCard(card) : marker}</button>`;
  }

  function stock(game) {
    const empty = !game.stock.length;
    const canRecycle = mode === 'classic' && game.waste.length > 0;
    const name = empty ? canRecycle ? 'Ricomincia il tallone' : 'Tallone vuoto'
      : mode === 'classic' ? 'Pesca una carta' : 'Distribuisci una fila';
    return `<button class="game-card${empty ? ' game-slot' : ''}" type="button" data-deal data-key="stock"
      aria-label="${name}" title="${name}" ${empty && !canRecycle ? 'disabled' : ''}>
      ${empty ? '<span aria-hidden="true">↻</span>' : art.back('blu')}
    </button>`;
  }

  function renderWaste(waste) {
    if (!waste.length) return '<div class="game-card game-slot" aria-label="Scarto vuoto"></div>';

    const previous = waste.slice(-3, -1).map((card, i) =>
      `<span class="game-card" data-card-id="${card.id}" data-face-up="true"
        style="--step:${i}" aria-hidden="true">${accessibleCard(card)}</span>`);
    return `<div class="game-waste">${previous.join('')}
      ${cardButton({kind: 'waste'}, top(waste), '', previous.length)}</div>`;
  }

  function renderTop(game) {
    if (mode === 'classic') {
      return `<div class="game-top" aria-label="Tallone e basi">
        <div class="game-pile">${stock(game)}<span>Tallone</span></div>
        <div class="game-pile">${renderWaste(game.waste)}<span>Scarto</span></div>
        <div class="game-bases" aria-label="Basi">
          ${game.foundations.map((pile, index) =>
            `<div class="game-pile">${cardButton({kind: 'foundation', index}, top(pile), art.suits[index].symbol)}</div>`).join('')}
        </div>
      </div>`;
    }

    const stacks = game.completed.map((run, index) => {
      const king = run[0];
      return `<li class="spider-stack" data-spider-stack="${index}" aria-label="Sequenza di ${art.suits[king.suit].id}">
        ${accessibleCard(king)}</li>`;
    }).join('');
    return `<div class="game-top" aria-label="Tallone e sequenze completate">
      <div class="game-pile">${stock(game)}<span>${game.stock.length / 10} file</span></div>
      <div class="game-completed"><strong>${game.completed.length}/8</strong><span>Sequenze completate</span></div>
      <ul class="spider-stacks" aria-label="Pile di sequenze completate">${stacks}</ul>
    </div>`;
  }

  function renderColumn(pile, index) {
    let step = 0;
    const cards = pile.map((card, offset) => {
      const position = step;
      step += card.up ? 1 : 0.58;
      if (card.up) return cardButton({kind: 'column', index, offset}, card, '', position);
      return `<span class="game-card" data-card-id="${card.id}" data-face-up="false" style="--step:${position}" aria-hidden="true">${art.back('bordeaux')}</span>`;
    }).join('');
    const content = cards || cardButton({kind: 'column', index, offset: 0});
    return `<div class="game-column" data-column="${index}" role="group" aria-label="Colonna ${index + 1}" style="--depth:${step}">${content}</div>`;
  }

  function render(focusKey, focusCard) {
    const game = current.game;
    const isSpider = mode === 'spider';
    board.classList.toggle('is-spider', isSpider);
    document.querySelector('#game-title').textContent = isSpider ? 'Spider' : 'Solitario';
    document.querySelector('#game-rules').textContent = instructions[mode];
    level.hidden = !isSpider;
    if (isSpider) suitSelect.value = game.suitCount;
    for (const button of modeButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
      button.disabled = finishing;
    }
    newGame.disabled = finishing;
    manual.disabled = finishing;
    undo.disabled = finishing || current.history.length === 0;
    pendingFinish = finishing ? null : rules.finishPlan(game);
    finish.hidden = !pendingFinish && !finishing;
    finish.disabled = finishing;
    board.inert = finishing;
    syncClock();
    status.textContent = rules.won(game) ? `Hai vinto in ${game.moves} mosse. Tempo ${clock.textContent}.`
      : finishing ? 'Completamento in corso…'
      : message || (isManual() ? 'Tocca una carta scoperta, poi scegli la destinazione.' : 'Tocca una carta scoperta per spostarla, oppure trascinala.');
    board.innerHTML = `${renderTop(game)}<div class="game-tableau" aria-label="Tavolo">
      ${game.columns.map(renderColumn).join('')}
    </div>`;
    const movedCard = focusCard && board.querySelector(`button[data-card-id="${focusCard}"]`);
    const focus = movedCard || (focusKey && board.querySelector(`[data-key="${focusKey}"]`));
    if (focus) focus.focus({preventScroll: true});
  }

  function play(action, success, sourceKey, fromStock = false, origins) {
    const animate = window.captureSolitaireMotion(board, fromStock, origins);
    const focusCard = document.activeElement?.dataset.cardId;
    const snapshot = structuredClone(current.game);
    const completions = [];
    if (action(result => completions.push(result))) {
      current.history.push(snapshot);
      selection = null;
      message = success;
      render(sourceKey, focusCard);
      saveGames();
      animate(completions);
      if (rules.won(current.game)) victory.celebrate(completions.length ? 730 : 270);
      return true;
    }
    return false;
  }

  async function autoFinish() {
    const plan = pendingFinish;
    if (!plan || finishing) return;
    finishing = true;
    selection = null;
    current.history.push(structuredClone(current.game));
    render();
    saveGames();

    try {
      for (const step of plan) {
        const animate = window.captureSolitaireMotion(board, Boolean(step.draws));
        if (step.draws) {
          for (let i = 0; i < step.draws; i++) rules.deal(current.game);
        } else {
          rules.move(current.game, step.from, step.to);
        }
        render();
        saveGames();
        animate([], true);
        await new Promise(resolve => setTimeout(resolve, step.draws ? 150 : 110));
      }
    } finally {
      finishing = false;
      render();
      saveGames();
    }

    if (rules.won(current.game)) victory.celebrate(30);
  }

  function select(slot, run) {
    selection = slot;
    message = run.length === 1 ? `Selezionata: ${art.label(run[0])}.`
      : `${run.length} carte selezionate da ${art.label(run[0])}.`;
  }

  window.installSolitaireDrag(board, {
    readGame: () => current.game,
    drop: (from, target, origins) =>
      play(complete => rules.move(current.game, from, target, complete), 'Mossa eseguita.', key(from), false, origins)
  });

  board.addEventListener('click', event => {
    if (finishing || rules.won(current.game)) return;
    const dealButton = event.target.closest('[data-deal]');
    if (dealButton) {
      let error;
      if (!play(complete => !(error = rules.deal(current.game, complete)), '', 'stock', true)) {
        message = error;
        render('stock');
      }
      return;
    }

    const button = event.target.closest('button[data-kind]');
    if (!button) return;
    const slot = {kind: button.dataset.kind, index: Number(button.dataset.index), offset: Number(button.dataset.offset)};
    const id = key(slot);
    const run = rules.runAt(current.game, slot);
    if (selection && key(selection) === id) {
      selection = null;
      message = '';
    } else if (selection && slot.kind !== 'waste') {
      const targetPile = current.game.columns[slot.index];
      const topTarget = slot.kind === 'foundation' || slot.offset >= (targetPile?.length ?? 0) - 1;
      if (topTarget && play(complete => rules.move(current.game, selection, slot, complete), 'Mossa eseguita.', id)) return;
      if (run) select(slot, run);
      else message = 'Mossa non valida. Scegli un’altra destinazione.';
    } else if (run) {
      if (!isManual()) {
        const target = rules.autoTarget(current.game, slot, run);
        if (target && play(complete => rules.move(current.game, slot, target, complete), 'Mossa eseguita.', id)) return;
        message = 'Nessuna destinazione automatica. Puoi scegliere la mossa a mano.';
      } else {
        select(slot, run);
      }
    } else {
      message = 'Scegli una carta scoperta o una sequenza valida.';
    }
    render(id);
  });

  for (const button of modeButtons) {
    button.addEventListener('click', () => {
      if (finishing || button.dataset.mode === mode) return;
      pauseClock();
      victory.reset();
      mode = button.dataset.mode;
      current = games[mode];
      if (!current) { start(); return; }
      selection = null;
      message = '';
      saveGames();
      render();
    });
  }

  manual.addEventListener('click', () => {
    manual.setAttribute('aria-pressed', String(!isManual()));
    selection = null;
    message = '';
    saveGames();
    render();
  });

  newGame.addEventListener('click', start);
  finish.addEventListener('click', autoFinish);
  suitSelect.addEventListener('change', start);
  undo.addEventListener('click', () => {
    const previous = current.history.pop();
    if (!previous) return;
    current.game = previous;
    victory.reset();
    selection = null;
    message = 'Ultima mossa annullata.';
    render();
    saveGames();
  });

  manual.setAttribute('aria-pressed', String(saved.manual));
  current = games[mode];
  if (current) {
    render();
  } else {
    start();
  }

  setInterval(showClock, 250);
  document.addEventListener('visibilitychange', () => {
    syncClock();
    saveGames();
  });
  window.addEventListener('pagehide', () => {
    pauseClock();
    saveGames();
  });
  window.addEventListener('pageshow', syncClock);
})();
