(() => {
  'use strict';

  const assetFolder = 'assets/carte/';
  const backs = [
    ['blu', 'Dorso blu'],
    ['bordeaux', 'Dorso bordeaux']
  ];
  const suits = [
    { id: 'picche', title: 'Picche', symbol: '♠' },
    { id: 'cuori', title: 'Cuori', symbol: '♥', red: true },
    { id: 'fiori', title: 'Fiori', symbol: '♣' },
    { id: 'quadri', title: 'Quadri', symbol: '♦', red: true }
  ];
  const ranks = ['Asso', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Fante', 'Donna', 'Re'];
  const jokers = ['Jolly nero', 'Jolly rosso'];

  function renderTile(label, art) {
    return `<li class="pin-tile"><figure>${art}<figcaption>${label}</figcaption></figure></li>`;
  }

  function renderSection({id, title, cards, symbol = '', red = false}) {
    const mark = symbol ? `<span class="playing-card-suit${red ? ' playing-card-suit-red' : ''}" aria-hidden="true">${symbol}</span>` : '';
    return `<section class="pin-collection playing-card-collection" id="${id}" aria-labelledby="${id}-title">
      <div class="pin-collection-heading"><h2 id="${id}-title">${mark}${title}</h2></div>
      <ul class="pin-grid playing-card-grid" role="list">${cards.join('')}</ul>
    </section>`;
  }

  function renderFaces(section, labels) {
    const cards = labels.map((label, i) => renderTile(label,
      `<span class="playing-card-art playing-card-face" aria-hidden="true"
        style="--card-sheet:url('${assetFolder}${section.id}.webp');--card-sheet-width:${labels.length * 100}%;--card-position:${i * 100 / (labels.length - 1)}%"></span>`));
    return renderSection({...section, cards});
  }

  window.renderCardsProject = (detail, project) => {
    detail.classList.add('pin-project', 'cards-project');
    document.querySelector('meta[name="description"]').content = project.description;

    const backTiles = backs.map(([color, label]) => renderTile(label,
      `<img class="playing-card-art" src="${assetFolder}dorso-${color}.webp" alt="" width="416" height="580" loading="lazy" decoding="async">`));
    const links = [{id: 'dorsi', title: 'Dorsi'}, ...suits, {id: 'jolly', title: 'Jolly'}];

    detail.innerHTML = `
      <div class="project-breadcrumb"><a href="progetti.html">← Tutti i progetti</a><span>${project.category}</span></div>
      <section class="pin-intro" aria-labelledby="cards-title">
        <div class="pin-intro-copy">
          <h1 id="cards-title">${project.title}</h1>
          <p>${project.subtitle}</p>
          <a class="pin-jump" href="#dorsi">Esplora il mazzo <span aria-hidden="true">↓</span></a>
        </div>
        <img class="pin-cover" src="${project.image}" alt="" width="960" height="540" fetchpriority="high">
      </section>
      <nav class="playing-card-nav" aria-label="Vai a una sezione del mazzo">
        ${links.map(({id, title}) => `<a href="#${id}">${title}</a>`).join('')}
      </nav>
      ${renderSection({id: 'dorsi', title: 'Dorsi', cards: backTiles})}
      ${suits.map(suit => renderFaces(suit, ranks.map(rank => `${rank} di ${suit.title.toLowerCase()}`))).join('')}
      ${renderFaces({id: 'jolly', title: 'Jolly'}, jokers)}
    `;

    window.animateProjectGallery(detail);
  };
})();
