(() => {
  'use strict';

  const collections = [
    {
      id: 'avvento-e2k',
      title: 'Calendario dell’Avvento E2K',
      description: 'Battute tra colleghi, frasi ricorrenti e piccoli tormentoni diventano una serie di spille tonde, ciascuna con il suo stile.',
      folder: 'spille',
      pins: [
        ['paccheri-al-pistacchio', 'Paccheri al pistacchio'],
        ['e2boomers', 'E2Boomers'],
        ['musica-e-magia', 'Musica e magia'],
        ['miaooo', 'Miaooo'],
        ['coda-sirenetto', 'Coda Sirenetto'],
        ['coda-sirenetto-variante', 'Coda Sirenetto · Variante'],
        ['vaaado', 'Vaaado a caricare la macchina'],
        ['patty-1', 'Patty 1'],
        ['patty-2', 'Patty 2'],
        ['patty-3', 'Patty 3'],
        ['gaia-su-triciclo', 'Gaia su triciclo'],
        ['sono-prina', 'Sono Prina, Patrizia Prina'],
        ['ma-veramente', 'Ma veramente?!'],
        ['gne-gne-gne', 'Gne Gne Gne'],
        ['becchime', 'Becchime'],
        ['il-comandante', 'Il comandante'],
        ['si-gianca-si', 'Sì Gianca, sì'],
        ['col-mondo-di-oggi', 'Col mondo di oggi'],
        ['pangasiooo', 'Pangasiooo'],
        ['ta-ta-ta-pubblicita', 'Ta ta ta – pubblicità'],
        ['acquario', 'Acquario'],
        ['breeeeeam', 'BREEEEEAM'],
        ['gianca-con-la-kappa', 'Gianca con la Kappa'],
        ['mariah-carey', 'Mariah Carey'],
        ['via-milano', 'Via Milano, paletta, patente']
      ]
    }
  ];

  function renderCollection(collection) {
    return `<section id="${collection.id}" class="pin-collection" aria-labelledby="${collection.id}-title">
      <div class="pin-collection-heading">
        <h2 id="${collection.id}-title">${collection.title}</h2>
        <p>${collection.description}</p>
      </div>
      <ul class="pin-grid" role="list">
        ${collection.pins.map(([file, name]) => `<li class="pin-tile">
          <figure>
            <img src="assets/${collection.folder}/${file}.webp" alt="" width="480" height="480" loading="lazy" decoding="async">
            <figcaption>${name}</figcaption>
          </figure>
        </li>`).join('')}
      </ul>
    </section>`;
  }

  function animateOnScroll(detail) {
    if (!('IntersectionObserver' in window) || !Element.prototype.animate) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches) return;

    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        if (motion.matches) continue;
        target.animate([
          { transform: 'translateY(16px)', opacity: 0.62 },
          { transform: 'translateY(0)', opacity: 1 }
        ], {
          duration: 500,
          delay: Number(target.dataset.motionDelay),
          easing: 'cubic-bezier(.2,.7,.3,1)',
          fill: 'backwards'
        });
      }
    }, { threshold: 0.16 });

    detail.querySelectorAll('.pin-tile').forEach((tile, index) => {
      tile.dataset.motionDelay = (index % 4) * 38;
      observer.observe(tile);
    });
  }

  window.renderPinsProject = (detail, project) => {
    detail.classList.add('pin-project');
    document.querySelector('meta[name="description"]').content = project.description;
    detail.innerHTML = `
      <div class="project-breadcrumb"><a href="progetti.html">← Tutti i progetti</a><span>${project.category}</span></div>
      <section class="pin-intro" aria-labelledby="pin-title">
        <div class="pin-intro-copy">
          <h1 id="pin-title">${project.title}</h1>
          <p>${project.subtitle}</p>
          <a class="pin-jump" href="#${collections[0].id}">Esplora la collezione <span aria-hidden="true">↓</span></a>
        </div>
        <img class="pin-cover" src="${project.image}" alt="" width="960" height="540" fetchpriority="high">
      </section>
      ${collections.map(renderCollection).join('')}
    `;
    animateOnScroll(detail);
  };
})();
