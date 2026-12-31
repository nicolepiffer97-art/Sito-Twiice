(() => {
  'use strict';

  const { suits, ranks, label, face, back } = window.TwiiceCardArt;

  function tile(caption, art) {
    return `<li class="pin-tile"><figure>${art}<figcaption>${caption}</figcaption></figure></li>`;
  }

  window.renderCardsProject = (detail, project) => {
    detail.classList.add('pin-project', 'cards-project');
    document.querySelector('meta[name="description"]').content = project.description;

    const cards = suits.flatMap((suit, suitIndex) => ranks.map((_, i) =>
      tile(label({ suit: suitIndex, rank: i + 1 }), face(suit.id, i))));
    const jokers = [tile('Jolly nero', face('jolly', 0, 2)), tile('Jolly rosso', face('jolly', 1, 2))];
    const backs = [tile('Dorso blu', back('blu', true)), tile('Dorso bordeaux', back('bordeaux', true))];

    detail.innerHTML = `
      <div class="project-breadcrumb"><a href="progetti.html">← Tutti i progetti</a><span>${project.category}</span></div>
      <section class="pin-intro" aria-labelledby="cards-title">
        <div class="pin-intro-copy">
          <h1 id="cards-title">${project.title}</h1>
          <p>${project.subtitle}</p>
          <a class="cards-play action-link" href="solitario.html">Prova le carte <span class="action-arrow" aria-hidden="true"><svg class="twiice-arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 19 19 5M5 5h14v14"/></svg></span></a>
        </div>
        <img class="pin-cover" src="${project.image}" alt="" width="960" height="540" fetchpriority="high">
      </section>
      <section class="pin-collection playing-card-collection" aria-label="Mazzo completo">
        <ul class="pin-grid playing-card-grid" role="list">${[...cards, ...jokers, ...backs].join('')}</ul>
      </section>
    `;

    window.animateProjectGallery(detail);
  };
})();
