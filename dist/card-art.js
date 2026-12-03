(() => {
  'use strict';

  const folder = 'assets/carte/';
  const suits = [
    { id: 'picche', title: 'Picche', symbol: '♠' },
    { id: 'cuori', title: 'Cuori', symbol: '♥', red: true },
    { id: 'fiori', title: 'Fiori', symbol: '♣' },
    { id: 'quadri', title: 'Quadri', symbol: '♦', red: true }
  ];
  const ranks = ['Asso', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Fante', 'Donna', 'Re'];

  function label(card) {
    return `${ranks[card.rank - 1]} di ${suits[card.suit].id}`;
  }

  function face(sheet, index, count = 13) {
    return `<span class="playing-card-art playing-card-face" aria-hidden="true"
      style="--card-sheet:url('${folder}${sheet}.webp');--card-sheet-width:${count * 100}%;--card-position:${index * 100 / (count - 1)}%"></span>`;
  }

  function back(color, lazy = false) {
    return `<img class="playing-card-art" src="${folder}dorso-${color}.webp" alt="" width="416" height="580"${lazy ? ' loading="lazy"' : ''} decoding="async">`;
  }

  window.TwiiceCardArt = { suits, ranks, label, face, back };
})();
