(()=>{
'use strict';
const icons={home:'<path d="m3 10 9-7 9 7v10H15v-6H9v6H3Z"/>',search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',plus:'<path d="M12 4v16M4 12h16"/>',check:'<path d="m5 12 4 4L19 6"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',layers:'<path d="m12 3 10 5-10 5L2 8Zm-10 9 10 5 10-5M2 16l10 5 10-5"/>',left:'<path d="m15 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',play:'<path d="m7 4 14 8-14 8Z" fill="currentColor" stroke="none"/>',pause:'<path d="M8 5v14M16 5v14" stroke-width="4"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',arrow:'<path d="M5 19 19 5M5 5h14v14"/>',star:'<path d="m12 2 2.8 6.5L22 9l-5.5 4.5L18 21l-6-4-6 4 1.5-7.5L2 9l7.2-.5Z"/>'};
const icon=name=>`<span class="tc-icon"><svg viewBox="0 0 24 24" aria-hidden="true">${icons[name]||icons.grid}</svg></span>`;
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const categories=[
 {id:'brand',title:'Identità e comunicazione'},
 {id:'images',title:'Immagini e movimento'},
 {id:'web',title:'Esperienze e interazione'},
 {id:'tools',title:'AI & tools'}
];
const worlds=[
 {id:'originals',title:'Originals',description:'Le nostre creazioni indipendenti: cortometraggi, visual storytelling, illustrazioni ed esperienze digitali. Nascono da idee che scegliamo di esplorare in prima persona.'},
 {id:'labs',title:'Labs',description:'Il nostro laboratorio di ricerca e sviluppo. Uniamo AI, programmazione e curiosità per sperimentare nuove possibilità e creare prototipi, applicazioni e strumenti open source.'},
 {id:'projects',title:'Projects',description:'Le collaborazioni con brand, persone e altre realtà. Mettiamo design, direzione creativa e tecnologia al servizio di esigenze concrete, dando forma a progetti su misura.'}
];
// A world identifies why a project exists; a competence describes what we do.
const studioSkills={
 'disney-adv':['images','tools'],'the-coffin':['images','tools'],
 'bib':['tools','images','web'],'spille-personalizzate':['brand','images'],
 'carte-da-gioco':['brand','images'],'twiice':['web','brand'],
 'repo-camera-motion-studio':['web','images','tools']
};
function skillsFor(project){
 const raw=studioSkills[project.id]||project.categories||[];
 const normalized=raw.map(id=>id==='video'?'images':id).filter(id=>categories.some(c=>c.id===id));
 return [...new Set(normalized.length?normalized:['images'])];
}
const skillTitle=id=>categories.find(c=>c.id===id)?.title||'';
const projectWorlds={'disney-adv':'originals','the-coffin':'originals','twiice':'originals','bib':'labs','spille-personalizzate':'projects','carte-da-gioco':'projects'};
const studio=(window.TWIICE_PROJECTS||[]).map(p=>({...p,name:p.id,author:p.author||(p.id==='twiice'?'TWIICE':'Nicole Piffer'),type:'project',url:`progetto.html?id=${encodeURIComponent(p.id)}`,external:false}));
const projects=[...studio,...(window.TWIICE_REPOSITORIES||[])].map(p=>({...p,world:projectWorlds[p.id]||'labs',categories:skillsFor(p)}));
const main=document.querySelector('#catalog-view');
const header=document.querySelector('.portfolio-header');
const light=document.querySelector('#portfolio-light');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let night=false;
const params=new URLSearchParams(location.search);
const requestedCategory=params.get('category'),requestedWorld=params.get('world');
// The two browsing modes are intentionally exclusive, including on old deep links.
let activeWorld=worlds.some(w=>w.id===requestedWorld)?requestedWorld:'all';
let activeCategory=activeWorld==='all'&&categories.some(c=>c.id===requestedCategory)?requestedCategory:'all',query='';
try{night=JSON.parse(sessionStorage.getItem('twiice-night'))===true}catch{}
function setTheme(value){night=value;document.body.classList.toggle('night',night);light.setAttribute('aria-pressed',String(night));document.querySelector('#portfolio-light-label').textContent=night?'Accendi la luce':'Spegni la luce';document.querySelectorAll('[data-brand-logo]').forEach(img=>img.src=night?'twiice-logo-hq-dark.svg':'twiice-logo-hq-day.svg');document.querySelector('meta[name="theme-color"]').content=night?'#10205A':'#F7F8FC';try{sessionStorage.setItem('twiice-night',JSON.stringify(night))}catch{}}
setTheme(night);light.addEventListener('click',()=>setTheme(!night));
function syncHeader(){header.classList.toggle('is-scrolled',scrollY>16)}
addEventListener('scroll',syncHeader,{passive:true});addEventListener('pageshow',()=>{try{setTheme(JSON.parse(sessionStorage.getItem('twiice-night'))===true)}catch{}syncHeader()});syncHeader();

function target(p){return p.external?' target="_blank" rel="noopener noreferrer"':''}
function actionLabel(p){return p.type==='repository'?'Apri repository':'Esplora il progetto'}
function projectTitle(p){return p.displayTitle||p.title||p.name}
function card(p){return `<article class="tc-card"><a class="tc-poster tc-art-${esc(p.imageClass)}" href="${esc(p.url)}"${target(p)} aria-label="${esc(actionLabel(p)+' '+projectTitle(p)+(p.external?' su GitHub (nuova scheda)':''))}"><img src="${esc(window.twiiceProjectThumbnail(p))}" loading="eager" decoding="async" alt="" width="640" height="360"><span class="tc-card-arrow" aria-hidden="true"><svg class="twiice-arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 19 19 5M5 5h14v14"/></svg></span></a><div class="tc-card-meta"><div class="tc-card-caption"><h3 class="tc-card-name"><a href="${esc(p.url)}"${target(p)}>${esc(projectTitle(p))}</a></h3><p class="tc-card-kind">${esc(p.kind||categories.find(c=>c.id===p.categories[0])?.title)}</p><p class="tc-card-description">${esc(p.description||p.subtitle||'')}</p><p class="tc-card-skills" aria-label="Competenze: ${esc(p.categories.map(skillTitle).join(', '))}">${esc(p.categories.map(skillTitle).join(' · '))}</p></div></div></article>`}
function hero(){const featured=['disney-adv','the-coffin','carte-da-gioco','twiice'].map(id=>projects.find(p=>p.id===id)).filter(Boolean);if(!featured.length)return '';return `<section class="tc-hero" aria-labelledby="projects-title" aria-roledescription="carosello"><div class="tc-window"><div class="tc-slides" aria-hidden="true">${featured.map((p,i)=>`<div class="tc-slide tc-art-${esc(p.imageClass)}" ${i?'inert aria-hidden="true"':'aria-hidden="false"'}><img src="${esc(window.twiiceProjectThumbnail(p))}" alt="" width="1600" height="650" ${i?'loading="eager" decoding="async"':'fetchpriority="high"'}></div>`).join('')}</div><div class="tc-hero-copy"><h1 id="projects-title">Progetti</h1><p>Creazioni indipendenti, ricerca tecnologica e collaborazioni professionali. Esplora ciò che prende forma nei tre mondi TWIICE.</p></div></div><button type="button" class="tc-hero-arrow prev" data-slide="-1" aria-label="Immagine precedente">${icon('left')}</button><button type="button" class="tc-hero-arrow next" data-slide="1" aria-label="Immagine successiva">${icon('right')}</button></section>`}
function setupHero(){
 const root=main.querySelector('.tc-hero');if(!root)return;
 const slides=[...root.querySelectorAll('.tc-slide')],track=root.querySelector('.tc-slides');
 let current=0,hover=false,focused=false,timer;
 function show(index){current=(index+slides.length)%slides.length;const width=slides[0].getBoundingClientRect().width,gap=parseFloat(getComputedStyle(track).gap);track.style.transform=`translateX(-${current*(width+gap)}px)`;slides.forEach((slide,i)=>{slide.inert=i!==current;slide.setAttribute('aria-hidden',String(i!==current))})}
 function refresh(){clearInterval(timer);if(!reduced.matches&&!hover&&!focused&&!document.hidden)timer=setInterval(()=>show(current+1),7000)}
 root.querySelectorAll('[data-slide]').forEach(button=>button.addEventListener('click',()=>{show(current+Number(button.dataset.slide));refresh()}));
 root.addEventListener('mouseenter',()=>{hover=true;refresh()});root.addEventListener('mouseleave',()=>{hover=false;refresh()});
 root.addEventListener('focusin',()=>{focused=true;refresh()});root.addEventListener('focusout',e=>{if(!root.contains(e.relatedTarget)){focused=false;refresh()}});
 root.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show(current+(e.key==='ArrowRight'?1:-1));refresh()}});
 let start=null;root.addEventListener('touchstart',e=>{start={x:e.touches[0].clientX,y:e.touches[0].clientY}},{passive:true});root.addEventListener('touchend',e=>{if(!start)return;const dx=e.changedTouches[0].clientX-start.x,dy=e.changedTouches[0].clientY-start.y;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)){show(current+(dx<0?1:-1));refresh()}start=null},{passive:true});
 const observer=new ResizeObserver(()=>show(current));observer.observe(root);
 document.addEventListener('visibilitychange',refresh);reduced.addEventListener('change',refresh);addEventListener('pagehide',()=>clearInterval(timer));addEventListener('pageshow',refresh);refresh();
}

function filters(){return `<p class="tc-filter-label">Esplora per mondo</p><div class="tc-world-tabs" role="group" aria-label="Esplora per mondo"><button type="button" class="tc-world-tab" data-world="all" aria-pressed="false" aria-controls="project-grid">Tutti</button>${worlds.map(w=>`<button type="button" class="tc-world-tab" data-world="${w.id}" aria-pressed="false" aria-controls="project-grid">${esc(w.title)}</button>`).join('')}</div>`}
function writeFilters(){const url=new URL(location.href);if(activeCategory==='all')url.searchParams.delete('category');else url.searchParams.set('category',activeCategory);if(activeWorld==='all')url.searchParams.delete('world');else url.searchParams.set('world',activeWorld);history.replaceState(null,'',url.pathname+url.search+url.hash)}
function update(){
 const words=query.trim().toLocaleLowerCase('it').split(/\s+/).filter(Boolean);
 const items=projects.filter(p=>{
  const text=[p.name,p.title,p.displayTitle,p.subtitle,p.description,p.author,p.kind,...(p.tags||[]),worlds.find(w=>w.id===p.world)?.title,...p.categories.map(id=>categories.find(c=>c.id===id)?.title)].join(' ').toLocaleLowerCase('it');
  return (activeWorld==='all'||p.world===activeWorld)&&(activeCategory==='all'||p.categories.includes(activeCategory))&&words.every(word=>text.includes(word));
 });
 main.querySelectorAll('[data-world]').forEach(b=>{const active=activeCategory==='all'&&b.dataset.world===activeWorld;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});
 main.querySelector('#tc-category').value=activeCategory;
 const scope=activeCategory!=='all'?'Competenza: '+skillTitle(activeCategory):(activeWorld!=='all'?worlds.find(w=>w.id===activeWorld).title:'');
 main.querySelector('.tc-result-count').textContent=`${items.length} ${items.length===1?'progetto':'progetti'}${words.length?(items.length===1?' trovato':' trovati'):''}${scope?' · '+scope:''}`;
 main.querySelector('[data-clear-filters]').hidden=activeWorld==='all'&&activeCategory==='all'&&!query.trim();
 main.querySelector('#project-grid').innerHTML=items.length?worlds.map(w=>{
   const group=items.filter(p=>p.world===w.id);if(!group.length)return '';
   return `<section class="tc-world-group" data-group="${w.id}" aria-labelledby="group-${w.id}"><header class="tc-group-head"><div><h2 id="group-${w.id}">${esc(w.title)}</h2><p>${esc(w.description)}</p></div><span class="tc-group-count">${group.length} ${group.length===1?'progetto':'progetti'}</span></header><div class="tc-grid">${group.map(card).join('')}</div></section>`;
 }).join(''):`<div class="tc-empty"><h2>Nessun progetto trovato</h2><p>Prova un’altra parola o cambia filtro.</p><button type="button" class="tc-btn" data-reset>Mostra tutti i progetti</button></div>`;
 main.querySelector('.tc-search-clear').hidden=!query;
}
main.innerHTML=`<div class="tc-page">${hero()}<div class="tc-page-head">${filters()}<div class="tc-toolbar"><div class="tc-search-field">${icon('search')}<label class="sr-only" for="tc-search">Cerca tra i progetti</label><input id="tc-search" type="search" autocomplete="off" placeholder="Cerca un progetto…" aria-controls="project-grid"><button type="button" class="tc-search-clear" aria-label="Cancella ricerca" hidden>${icon('close')}</button></div><div class="tc-category-field"><label for="tc-category">Oppure per competenza</label><select id="tc-category" aria-controls="project-grid"><option value="all">Tutte le competenze</option>${categories.map(c=>`<option value="${c.id}">${esc(c.title)}</option>`).join('')}</select></div></div></div><div class="tc-results-bar"><p class="tc-result-count" role="status" aria-live="polite"></p><button class="tc-clear-filters" type="button" data-clear-filters hidden>Mostra tutti</button></div><div id="project-grid" aria-label="Progetti"></div></div>`;
const input=main.querySelector('#tc-search');
input.addEventListener('input',()=>{query=input.value;update()});
function selectScope(world='all',category='all'){
 activeWorld=world;
 activeCategory=world==='all'?category:'all';
 query=input.value='';
 writeFilters();update();
}
main.querySelector('#tc-category').addEventListener('change',e=>selectScope('all',e.target.value));
main.addEventListener('click',e=>{
 const filter=e.target.closest('[data-world]');
 if(filter){selectScope(filter.dataset.world);return}
 if(e.target.closest('.tc-search-clear')){query=input.value='';update();input.focus({preventScroll:true});return}
 if(e.target.closest('[data-reset],[data-clear-filters]')){selectScope();main.querySelector('[data-world=all]').focus({preventScroll:true})}
});
// Old catalog hashes now resolve to this same grid; there are no separate views.
function clearLegacyHash(){if(location.hash&&location.hash!=='#catalog-view')history.replaceState(null,'',location.pathname+location.search)}
addEventListener('hashchange',clearLegacyHash);clearLegacyHash();
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon).replace('<span class="tc-icon">','').replace('</span>',''));
document.querySelector('.skip-link').addEventListener('click',e=>{e.preventDefault();main.focus();main.scrollIntoView({block:'start'})});
writeFilters();update();setupHero();
})();
