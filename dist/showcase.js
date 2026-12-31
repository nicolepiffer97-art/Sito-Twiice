(()=>{
 const all=window.TWIICE_PROJECTS||[];
 const projects=['the-coffin','disney-adv','carte-da-gioco','twiice'].map(id=>all.find(p=>p.id===id)).filter(Boolean);
 const root=document.querySelector('#project-highlight'),thumbnails=document.querySelector('#highlight-thumbnails');
 if(!root||!thumbnails||!projects.length)return;
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function show(id){
   const p=projects.find(p=>p.id===id);if(!p)return;
   root.innerHTML=`<a class="feature-project ${esc(p.imageClass)}" href="progetto.html?id=${encodeURIComponent(p.id)}" aria-label="Apri il progetto ${esc(p.title)}"><div class="feature-art"><img src="${esc(window.twiiceProjectThumbnail(p))}" alt="${esc(p.title+': '+p.kind)}" decoding="async" loading="lazy" fetchpriority="low"></div><div class="feature-copy"><span class="feature-kicker">IN EVIDENZA / ${esc(p.kind)}</span><h3>${esc(p.title)}</h3><p>${esc(p.subtitle)}</p><span class="feature-open action-link">Scopri il progetto <span class="action-arrow" aria-hidden="true"><svg class="twiice-arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 19 19 5M5 5h14v14"/></svg></span></span></div></a>`;
   thumbnails.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.project===id)));
 }
 thumbnails.innerHTML=projects.map(p=>`<button type="button" class="project-thumbnail ${esc(p.imageClass)}" data-project="${esc(p.id)}" aria-pressed="false"><span class="thumbnail-image"><img src="${esc(window.twiiceProjectThumbnail(p))}" alt="" loading="lazy" fetchpriority="low" decoding="async"></span><span class="thumbnail-caption"><strong>${esc(p.title)}</strong><span>${esc(p.kind)}</span></span></button>`).join('');
 thumbnails.addEventListener('click',e=>{const b=e.target.closest('[data-project]');if(b)show(b.dataset.project)});
 show(projects[0].id);
})();
