import {beginRun,saveScore,showRanking} from './leaderboard.js?v=20261204-evolution-ranks';
// Little Star: self-contained WebGL ray/sphere renderer; no runtime CDN dependencies.
const $=id=>document.getElementById(id), canvas=$('sky');
const gl=canvas.getContext('webgl',{alpha:false,antialias:false});
let state='intro',mass=1,score=0,elapsed=0,level=0,player={x:0,z:0,vx:0,vz:0},dust=[],hazards=[],keys=new Set(),pointer=null,last=0,saved=false;
// Real evolutionary branches, compressed into arcade time. Mass is measured in game units.
const phases={
 cloud:{name:'Nube molecolare',temp:null,color:[.65,.28,.18],size:0.78,goal:2.4,min:10},
 proto:{name:'Protostella',temp:2500,color:[1,.24,.05],size:0.88,goal:5.5,min:23,power:'magnet'},
 solar:{name:'Sequenza principale · solare',temp:5800,color:[1,.87,.49],size:1,goal:10,min:30,power:'shield'},
 massive:{name:'Sequenza principale · massiccia',temp:18000,color:[.24,.49,1],size:1.05,goal:10,min:30,power:'shield'},
 giant:{name:'Gigante rossa',temp:3700,color:[1,.14,.035],size:1.18,goal:13,min:35,power:'magnet'},
 supergiant:{name:'Supergigante rossa',temp:3500,color:[1,.10,.018],size:1.25,goal:13,min:35,power:'magnet'},
 nebula:{name:'Nebulosa planetaria',temp:80000,color:[.35,.8,.85],size:1.1,goal:14,min:30,power:'pulse'},
 supernova:{name:'Supernova',temp:null,color:[.85,.72,1],size:1.15,goal:14,min:30,power:'pulse'},
 white:{name:'Nana bianca',temp:25000,color:[.84,.92,1],size:0.85,goal:18,min:32,power:'shield'},
 neutron:{name:'Stella di neutroni',temp:600000,color:[.48,.67,1],size:0.82,goal:18,min:32,power:'shield'},
 black:{name:'Buco nero',temp:null,color:[.04,.025,.02],size:0.85,goal:18,min:32,power:'magnet'}
};
const powers={
 magnet:{name:'Gravità amplificata',description:'Attrazione della materia +10% iniziale',icon:'✦'},
 shield:{name:'Scudo stellare',description:'Protegge da una collisione pericolosa',duration:18,icon:'◇'},
 pulse:{name:'Resistenza cosmica',description:'Riduce il richiamo gravitazionale degli ostacoli',icon:'◎'},
 glide:{name:'Deriva stellare',description:'Velocità di manovra +5% iniziale',icon:'↗'},
 harvest:{name:'Raccolta cosmica',description:'Materia raccolta +8% iniziale',icon:'✧'},
 insight:{name:'Orizzonte cosmico',description:'Avviso di pericolo più anticipato',icon:'◉'},
 precision:{name:'Equilibrio orbitale',description:'Risposta dei comandi +5% iniziale',icon:'⊹'}
};
let phase='cloud',formationMass=0,phaseMatter=0,phaseSince=0,shieldUntil=0,shield=false,notice='',noticeUntil=0,warning=false,visualColor=[...phases.cloud.color],visualSize=phases.cloud.size,visualReach=0,phaseEffects={},pendingChoices=[],upgrades={},sector=0;
const rank=name=>upgrades[name]||0;
const perk=(name,max)=>max*(1-Math.pow(.8,rank(name)));
const goal=()=>isRemnant()?18+Math.min(24,sector*2):current().goal;
const minTime=()=>isRemnant()?32+Math.min(18,sector*2):current().min;
const choiceSets=[['magnet','harvest','glide'],['precision','harvest','magnet'],['shield','pulse','glide'],['insight','harvest','shield'],['magnet','pulse','precision'],['shield','glide','insight']];

const current=()=>phases[phase];
const nextPhase=()=>({cloud:'proto',proto:formationMass>=12?'massive':'solar',solar:'giant',massive:'supergiant',giant:'nebula',supergiant:'supernova',nebula:'white',supernova:formationMass>=17?'black':'neutron'})[phase];
const isRemnant=()=>['white','neutron','black'].includes(phase);
function announce(text,seconds=3){notice=text;noticeUntil=elapsed+seconds;$('message').textContent=text}
function activatePower(name){const p=powers[name];if(!p)return;if(name==='shield'){shieldUntil=elapsed+p.duration;shield=true}else upgrades[name]=rank(name)+1;announce('✦ '+p.name.toUpperCase()+(name==='shield'?'':' · POTENZIAMENTO PERMANENTE'),3)}
function choosePower(name){if(state!=='choosing'||!pendingChoices.includes(name))return;pendingChoices=[];if($('power-choice').open)$('power-choice').close();activatePower(name);state='playing';document.body.dataset.state='playing';$('pause').disabled=false;pointer=null;keys.clear();canvas.focus();hud()}
function powerOptions(){const allowed=n=>n!=='shield'||level>=3;const preferred=choiceSets[(level-1)%choiceSets.length].filter(allowed);for(const n of Object.keys(powers)){if(preferred.length>=3)break;if(allowed(n)&&!preferred.includes(n))preferred.push(n)}return preferred}
function evolve(id){if(state!=='playing')return;const continuing=id===phase&&isRemnant();if(continuing)sector++;else{phase=id;if(isRemnant())sector=1}level++;phaseMatter=0;phaseSince=elapsed;state='choosing';document.body.dataset.state='choosing';releaseTouch();pointer=null;keys.clear();player.vx=player.vz=0;$('pause').disabled=true;pendingChoices=powerOptions();const panel=$('power-choice'),list=$('power-options');$('choice-phase').textContent=continuing?'Oltre le stelle · Settore '+sector:current().name;list.replaceChildren();for(const name of pendingChoices){const p=powers[name],b=document.createElement('button');b.type='button';b.className='power-card';b.dataset.power=name;b.innerHTML='<span class="power-icon">'+p.icon+'</span><strong>'+p.name+'</strong><span>'+p.description+'</span><small>'+(name==='shield'?p.duration+' secondi':'Permanente · grado '+(rank(name)+1))+'</small>';b.onclick=()=>choosePower(name);list.append(b)}hud();panel.showModal()}
function checkEvolution(){if(state!=='playing'||phaseMatter<goal()||elapsed-phaseSince<minTime())return;if(isRemnant()){evolve(phase);return}const next=nextPhase();if(!next)return;if(phase==='proto'){formationMass=mass;evolve(nextPhase())}else evolve(next)}

let nextEncounter=0,lastSide=1;
let distance=0,sparks=[],visualMass=1,deathAge=0,deathReason='',touchOrigin=null,stick={x:0,z:0};
const joystick=$('joystick'),knob=$('joystick-knob');
function releaseTouch(){touchId=null;touchOrigin=null;stick={x:0,z:0};joystick.hidden=true}
function smoothGrowth(dt){const k=1-Math.exp(-dt*.85),g=1-Math.exp(-dt*1.1);visualMass+=(mass-visualMass)*g;visualSize+=(current().size-visualSize)*k;visualColor=visualColor.map((v,i)=>v+(current().color[i]-v)*k);for(const id of ['cloud','nebula','supernova','black'])phaseEffects[id]=(phaseEffects[id]||0)+((phase===id?1:0)-(phaseEffects[id]||0))*k;visualReach+=(targetReach()-visualReach)*g}
function stellarColor(m){return m<3?[1,.19,.04]:m<8?[1,.75,.32]:[.25,.48,1]}
function stellarTemperature(){return current().temp}

function explode(reason){state='dying';deathAge=0;deathReason=reason;releaseTouch();pointer=null;keys.clear();$('pause').disabled=true}

const fx=document.createElement('canvas');fx.className='collect-fx';fx.setAttribute('aria-hidden','true');canvas.after(fx);const ctx=fx.getContext('2d');
function collectSpark(x,z){sparks.push({x,z,age:0,seed:Math.random()*6.28});if(sparks.length>24)sparks.shift()}
function drawSparkles(){const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,1.1);if(fx.width!==Math.floor(w*dpr)||fx.height!==Math.floor(h*dpr)){fx.width=Math.floor(w*dpr);fx.height=Math.floor(h*dpr)}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.globalCompositeOperation='lighter';for(const s of sparks){const depth=42*.777+(34-s.z)*.629,up=-42*.629+(34-s.z)*.777;const x=w/2+s.x/depth/.62*h/2,y=h/2-up/depth/.62*h/2,k=s.age/.65,spread=5+k*30;ctx.globalAlpha=(1-k)**2;ctx.strokeStyle='#c2fdc7';ctx.shadowColor='#c2fdc7';ctx.shadowBlur=10;ctx.lineWidth=1.5;for(let i=0;i<6;i++){const a=i*Math.PI/3+s.seed,px=x+Math.cos(a)*spread,py=y+Math.sin(a)*spread;ctx.beginPath();ctx.moveTo(px-3,py);ctx.lineTo(px+3,py);ctx.moveTo(px,py-3);ctx.lineTo(px,py+3);ctx.stroke()}ctx.strokeStyle='#fff6dc';ctx.beginPath();ctx.arc(x,y,4+k*16,0,Math.PI*2);ctx.stroke()}ctx.globalAlpha=1;ctx.shadowBlur=0;ctx.globalCompositeOperation='source-over'}

const massRadius=m=>.70+.76*(1-Math.exp(-Math.log1p(Math.max(0,m-1))*.29));
const radius=()=>Math.min(massRadius(visualMass)*visualSize,1.9,xBound()*.24);
const xBound=()=>Math.min(32,Math.max(8,canvas.clientWidth/canvas.clientHeight*22));
const targetReach=()=>Math.min(5.5,radius()+Math.min(2.6,2.25+Math.log1p(visualMass)*.12)+perk('magnet',.2));const reach=()=>Math.min(5.5,Math.max(radius()+.7,visualReach||targetReach()));const hazardRadius=h=>h.r*(h.star||h.black?1:.76);const threatening=h=>!!h.black||hazardRadius(h)>radius()+.035;
const rnd=(a,b)=>a+Math.random()*(b-a);
let runPromise=Promise.resolve(null);
function openHall(){if(state==='choosing')return;if(state==='playing')pause();showRanking($('ranking'));$('hall').showModal()}
$('power-choice').addEventListener('cancel',e=>e.preventDefault());$('hallBtn').onclick=openHall;$('closeHall').onclick=$('back').onclick=()=>$('hall').close();
// Objects are already offscreen before they reach the camera.
const entryZ=()=>elapsed<12?-48:-88;
const MAX_HAZARDS=11;
let waveIndex=0,safeLane=0;
function difficulty(){return Math.max(0,(elapsed-35)/50)+Math.max(0,sector-1)*.65}
function waveGap(){return Math.min(xBound()*.48,Math.max(2.6,radius()+2.1))}
function spawnWave(){
 const bound=xBound(),gap=waveGap(),d=difficulty(),capacity=Math.min(MAX_HAZARDS,(canvas.clientWidth<650?2:3)+Math.floor(d*1.35));
 if(hazards.length>=capacity)return false;
 const z=entryZ(),front=hazards.filter(h=>!h.dead).reduce((v,h)=>Math.min(v,h.z),Infinity);
 if(front<z+Math.max(12,21-Math.min(8,d*2)))return false;
 const laneLimit=Math.max(0,bound-gap-1.6);
 safeLane=Math.max(-laneLimit,Math.min(laneLimit,safeLane+(waveIndex%2===0?1:-1)*Math.min(laneLimit,1.3)));
 const count=Math.min(capacity-hazards.length,1+Math.floor(Math.min(3,d*.75)));
 const row=[];
 for(let i=0;i<count;i++){
  const h={star:false,black:false,danger:false,seed:rnd(1,90),vx:0,vz:0,z:z-i*.75};
  const special=elapsed>=85&&level>=3&&i===0&&waveIndex%5===3;
  h.black=special&&elapsed>=145&&waveIndex%10===8;
  h.star=(!h.black&&(special||(elapsed>=22&&level>=2&&waveIndex%4===2&&i===0)));
  const large=h.black||h.star||Math.random()<Math.min(.72,.48+d*.06);
  h.r=radius()*(large?rnd(1.48,1.95):rnd(.45,1.12));if(h.star)h.r*=.85;if(h.black)h.r*=.8;
  h.r=Math.min(h.r,bound*.34);
  h.mass=Math.max(.2,Math.pow(h.r/.7,2.8));
  let placed=false;
  for(let tries=0;tries<14&&!placed;tries++){
   const side=(tries%2===0?lastSide:-lastSide),edge=hazardRadius(h),lo=side<0?-bound+edge+.25:safeLane+gap+edge,hi=side<0?safeLane-gap-edge:bound-edge-.25;
   if(lo>hi){if(tries===1)h.r*=.8;continue}
   h.x=rnd(lo,hi);if(row.some(o=>Math.abs(o.x-h.x)<hazardRadius(o)+edge+.45))continue;placed=true;
  }
  if(placed){row.push(h);lastSide=-lastSide}
 }
 if(!row.length)return false;
 hazards.push(...row);waveIndex++;return true;
}
function recycle(h){h.dead=true;h.danger=false}

// Queue each recycled particle behind the incoming stream, never in a batch.
function recycleDust(p){p.x=rnd(-Math.min(xBound()*.64,12),Math.min(xBound()*.64,12));const tail=dust.filter(other=>other!==p&&other.z<-50).reduce((z,other)=>Math.min(z,other.z),-50);p.z=Math.min(-54,tail-rnd(3.5,5.5));p.vx=0;p.vz=0;for(const h of hazards){if(!h.dead&&Math.abs(p.x-h.x)<h.r+1&&Math.abs(p.z-h.z)<h.r+2)p.x=-Math.sign(h.x||1)*rnd(1,xBound()*.7)}}
function grow(amount,points){if(state!=='playing')return;const gain=amount*(1+perk('harvest',.4));mass+=gain;phaseMatter+=gain;score+=points;checkEvolution()}
function reset(){releaseTouch();mass=visualMass=1;phase='cloud';formationMass=0;phaseMatter=0;phaseSince=0;shieldUntil=0;shield=false;upgrades={};sector=0;waveIndex=0;safeLane=0;notice='';noticeUntil=0;warning=false;visualColor=[...current().color];visualSize=current().size;phaseEffects={cloud:1,nebula:0,supernova:0,black:0};pendingChoices=[];if($('power-choice').open)$('power-choice').close();visualReach=targetReach();score=0;elapsed=0;level=0;player={x:0,z:5,vx:0,vz:0};saved=false;distance=0;lastHud=-1;nextEncounter=1.5;sparks=[];hazards=[];dust=[];$('evolution').classList.remove('show');$('danger').hidden=true;$('powerup').hidden=true;for(let i=0;i<18;i++){const p={y:rnd(-.2,.2),vx:0,vz:0};if(i<10){p.x=[.12,-.14,.20,-.26,.08,-.13,.3,-.25,.21,-.18][i]*Math.min(11,xBound());p.z=[3,-2,-7,-13,-19,-25,-31,-37,-43,-49][i]}else recycleDust(p);dust.push(p)}hud()}
function populate(){hazards=hazards.filter(h=>!h.dead&&h.z<45+h.r);if(elapsed<nextEncounter)return;if(spawnWave())nextEncounter=elapsed+Math.max(1.8,Math.max(3.8,6-level*.35)-difficulty()*.52);else nextEncounter=elapsed+.3}

function start(){runPromise=beginRun().catch(()=>null);reset();state='playing';document.body.dataset.state='playing';$('overlay').hidden=true;$('pause').disabled=false;$('pause-panel').hidden=true;$('pause').textContent='Ⅱ';keys.clear();pointer=null;canvas.focus();$('message').textContent='';}
function pause(){if(!['playing','paused'].includes(state))return;releaseTouch();state=state==='playing'?'paused':'playing';$('pause-panel').hidden=state!=='paused';$('pause').textContent=state==='paused'?'▶':'Ⅱ';$('pause').setAttribute('aria-label',state==='paused'?'Riprendi':'Pausa');$('message').textContent=state==='paused'?'PAUSA · P / SPAZIO PER RIPRENDERE':'';keys.clear();pointer=null}
$('start').onclick=start;$('pause').onclick=$('resume').onclick=pause;
function end(reason){state='over';warning=false;document.body.dataset.state='over';releaseTouch();$('pause-panel').hidden=true;$('pause').disabled=true;pointer=null;keys.clear();const o=$('overlay');o.hidden=false;o.innerHTML='<h2 class="game-over-title">Game over</h2><p class="game-over-subtitle">Every star has a story.</p><p id="reason"></p><div class="result"></div><form class="save"><input aria-label="Nome della tua stella" placeholder="Il nome della tua stella" maxlength="18" minlength="2" required><button type="submit">Salva punteggio</button></form><small id="saveNote" role="status">Il nome e il punteggio saranno pubblici.</small><button id="retry" class="primary">Nasci di nuovo <svg class="site-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14"/></svg></button>';$('reason').textContent=current().name+(sector?' · Settore '+sector:'');o.querySelector('.result').textContent=Math.floor(score).toLocaleString('it-IT')+' pt';o.querySelector('form').onsubmit=async e=>{e.preventDefault();if(saved)return;const name=o.querySelector('input').value.trim(),button=o.querySelector('form button'),note=$('saveNote');if(!name)return;button.disabled=true;note.textContent='Controllo del nome e salvataggio…';try{const token=await runPromise;if(!token)throw Error('Partita offline: inizia una nuova partita per entrare in classifica.');const items=await saveScore({token,name,score:Math.floor(score),level:Math.min(3,level),elapsed});saved=true;const retry=$('retry'),heading=document.createElement('h2'),list=document.createElement('ol');heading.textContent='Hall of Stars';list.className='result-ranking';o.replaceChildren(heading,list,retry);showRanking(list,items)}catch(error){note.textContent=error.message||'Salvataggio non disponibile. Riprova.';button.disabled=false}};$('retry').onclick=start}
function hud(){const next=phase==='proto'?'SEQUENZA PRINCIPALE':nextPhase()?phases[nextPhase()].name.toUpperCase():null;$('nextLevel').textContent=next?'VERSO '+next:'OLTRE LE STELLE · SETTORE '+(sector+1);$('temperature').textContent=current().temp===null?'—':stellarTemperature().toLocaleString('it-IT')+' K';$('distance').textContent=Math.floor(distance)+' u';$('score').textContent=String(Math.floor(score)).padStart(6,'0');$('mass').textContent=mass.toFixed(1);$('gravity').textContent=(reach()/3.03).toFixed(1)+'×';$('stage').textContent=String(level+1).padStart(2,'0')+' / '+current().name.toUpperCase()+(sector?' · S'+sector:'');$('time').textContent=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(Math.floor(elapsed%60)).padStart(2,'0');const progress=Math.min(1,phaseMatter/goal(),(elapsed-phaseSince)/minTime());$('progress').style.width=Math.max(0,progress*100)+'%';const p=$('powerup'),remaining=shield?Math.max(0,shieldUntil-elapsed):0,permanent=Object.values(upgrades).reduce((a,b)=>a+b,0);p.hidden=!remaining&&!permanent;p.textContent=[permanent?'✦ '+permanent+' potenziamenti permanenti':'',remaining?'◇ Scudo '+Math.ceil(remaining)+'s':''].filter(Boolean).join(' · ');p.title=Object.entries(upgrades).map(([n,k])=>powers[n].name+' ×'+k).join(' · ');$('danger').hidden=!warning;if(elapsed>=noticeUntil&&!warning)$('message').textContent=''}

function update(dt){elapsed+=dt;score+=dt*.25;if(shield&&elapsed>=shieldUntil)shield=false;checkEvolution();if(state!=='playing')return;smoothGrowth(dt);populate();const cruise=7.6+Math.min(elapsed/24,4.2);distance+=cruise*dt;sparks=sparks.filter(s=>{s.age+=dt;s.z+=cruise*dt;return s.age<.65});let ax=0,az=0;const speed=16.5/(1+Math.min(100,mass)*.0015)*(1+perk('glide',.25));if(keys.has('arrowleft')||keys.has('a'))ax--;if(keys.has('arrowright')||keys.has('d'))ax++;if(keys.has('arrowup')||keys.has('w'))az--;if(keys.has('arrowdown')||keys.has('s'))az++;if(touchOrigin){ax=stick.x;az=stick.z}else if(pointer){ax=Math.max(-1,Math.min(1,(pointer.x-player.x)*1.25));az=Math.max(-1,Math.min(1,(pointer.z-player.z)*1.25))}const len=Math.hypot(ax,az);if(len>1){ax/=len;az/=len}const response=1-Math.exp(-dt*(touchOrigin?(len>0?7:13):(len>0?12:19))*(1+perk('precision',.25)));player.vx+=(ax*speed-player.vx)*response;player.vz+=(az*speed-player.vz)*response;
warning=false;let pullX=0,pullZ=0,warningLabel='⚠ PERICOLO · OSTACOLO VICINO';
for(const h of hazards){if(h.dead)continue;h.z+=cruise*dt;if(h.z>45+h.r){recycle(h);continue}const dx=h.x-player.x,dz=h.z-player.z,d=Math.hypot(dx,dz),dangerous=threatening(h),hr=hazardRadius(h),gravityRange=h.black?hr+12:h.star&&dangerous?hr+7:0;
 if(gravityRange&&d<gravityRange){const pull=(h.black?7:4.2)*(1-d/gravityRange)*(1-perk('pulse',.5));pullX+=dx/Math.max(.1,d)*pull;pullZ+=dz/Math.max(.1,d)*pull}
 h.danger=dangerous&&d<hr+radius()+8+perk('insight',4);if(h.danger){warning=true;if(h.black)warningLabel='⚠ BUCO NERO · ATTRAZIONE GRAVITAZIONALE';else if(h.star&&!warningLabel.includes('BUCO NERO'))warningLabel='⚠ STELLA MASSICCIA · ATTRAZIONE GRAVITAZIONALE'}
 if(d<hr+radius()*.8){if(!dangerous){const bonus=h.star?Math.round(12+h.mass*3):6;collectSpark(h.x,h.z);recycle(h);grow(h.star?Math.min(1.8,h.mass*.18):.22,bonus);if(state!=='playing')return;announce(h.star?'✦ STELLA ASSORBITA':'✦ ASTEROIDE ASSORBITO')}else if(shield){shield=false;shieldUntil=0;collectSpark(h.x,h.z);announce('✦ SCUDO STELLARE UTILIZZATO');recycle(h)}else{explode(h.black?'Catturata da un buco nero':h.star?'Catturata da una stella più grande':'Collisione con un asteroide più grande');return}}}
const pull=Math.hypot(pullX,pullZ),scale=pull>7?7/pull:1;player.vx+=pullX*scale*dt*5;player.vz+=pullZ*scale*dt*5;$('danger').textContent=warningLabel;

player.x=Math.max(-xBound(),Math.min(xBound(),player.x+player.vx*dt));player.z=Math.max(-24,Math.min(24,player.z+player.vz*dt));
const dustSpeed=6.5+Math.min(elapsed/40,3.8);for(const p of dust){p.z+=dustSpeed*dt;if(p.z>40){recycleDust(p)}const dx=player.x-p.x,dz=player.z-p.z,d=Math.hypot(dx,dz);if(d<reach()){const acc=(17+Math.min(5,Math.sqrt(mass)*1.5))*(1-d/(reach()+.9))*(1+perk('magnet',.5));p.vx+=dx/Math.max(d,.1)*acc*dt;p.vz+=dz/Math.max(d,.1)*acc*dt}p.vx*=Math.exp(-dt*.85);p.vz*=Math.exp(-dt*.85);p.x+=p.vx*dt;p.z+=p.vz*dt;for(const h of hazards){if(h.dead)continue;const dx=p.x-h.x,dz=p.z-h.z,distance=Math.hypot(dx,dz),clearance=h.r+.4;if(distance<clearance){p.x=h.x+(dx||1)/Math.max(distance,.01)*clearance;p.z=h.z+dz/Math.max(distance,.01)*clearance}}if(Math.hypot(player.x-p.x,player.z-p.z)<radius()+.85){collectSpark(p.x,p.z);grow(level<2?.55:level<4?.70:.85,3+level);recycleDust(p);if(state!=='playing')return;}}
for(let i=0;i<dust.length;i++)for(let j=i+1;j<dust.length;j++){const a=dust[i],b=dust[j],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d<.4){const shift=(.4-d)/2;a.x-=(dx||.1)/Math.max(d,.1)*shift;b.x+=(dx||.1)/Math.max(d,.1)*shift;a.z-=dz/Math.max(d,.1)*shift;b.z+=dz/Math.max(d,.1)*shift}}
if(elapsed-lastHud>=.075){hud();lastHud=elapsed}}
addEventListener('keydown',e=>{if(state==='choosing')return;if(['INPUT','BUTTON'].includes(document.activeElement?.tagName)&&e.key===' ')return;if(document.activeElement?.tagName==='INPUT'||$('hall').open)return;const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();if((k==='p'||k===' ')&&!e.repeat)pause();else keys.add(k)});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>{if(state==='playing')pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='playing')pause()});
// Camera is at (0,42,34), looking toward the origin. Unproject pointers onto y=0.
function point(e){const r=canvas.getBoundingClientRect(),a=r.width/r.height,u=((e.clientX-r.left)/r.width*2-1)*a*.62,v=(1-(e.clientY-r.top-(e.pointerType==='touch'?40:0))/r.height*2)*.62;const dy=-.777+v*.629,dz=-.629-v*.777,t=-42/dy;return{x:Math.max(-xBound(),Math.min(xBound(),u*t)),z:Math.max(-25,Math.min(25,34+dz*t))}}
let touchId=null;
canvas.onpointerdown=e=>{if(state!=='playing')return;if(e.pointerType!=='mouse'){if(touchId!==null)return;touchId=e.pointerId;touchOrigin={x:e.clientX,y:e.clientY};stick={x:0,z:0};pointer=null;canvas.setPointerCapture(e.pointerId);joystick.style.left=e.clientX+'px';joystick.style.top=e.clientY+'px';knob.style.transform='translate(-50%,-50%)';joystick.hidden=false}else pointer=point(e)};
canvas.onpointermove=e=>{if(state!=='playing')return;if(e.pointerType==='mouse')pointer=point(e);else if(e.pointerId===touchId&&touchOrigin){const dx=e.clientX-touchOrigin.x,dy=e.clientY-touchOrigin.y,length=Math.hypot(dx,dy),dead=11,range=58,n=Math.pow(Math.max(0,Math.min(1,(length-dead)/(range-dead))),1.55),ux=length?dx/length:0,uy=length?dy/length:0;stick={x:ux*n,z:uy*n};const travel=Math.min(34,length/range*34);knob.style.transform=`translate(calc(-50% + ${ux*travel}px),calc(-50% + ${uy*travel}px))`}};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===touchId){releaseTouch();pointer=null}};canvas.onpointerleave=e=>{if(e.pointerType==='mouse')pointer=null};
addEventListener('resize',()=>{player.x=Math.max(-xBound(),Math.min(xBound(),player.x));pointer=null;releaseTouch();for(const p of dust)p.x=Math.max(-xBound(),Math.min(xBound(),p.x));for(const h of hazards){h.r=Math.min(h.r,xBound()*.34);const edge=hazardRadius(h);h.x=Math.max(-xBound()+edge,Math.min(xBound()-edge,h.x))}});
const vertex='attribute vec2 a; varying vec2 uv; void main(){uv=a;gl_Position=vec4(a,0.,1.);}';
const fragment=`precision highp float;
varying vec2 uv;uniform vec2 size;uniform float clock;uniform float travel;uniform vec4 obj[30];uniform vec3 colors[30];uniform vec2 pos;uniform float field;uniform vec2 props[30];
float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return .56*noise(p)+.28*noise(p*2.03)+.12*noise(p*4.1)+.04*noise(p*8.3);}
vec3 turn(vec3 p,float seed){float a=clock*.09+seed;float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z);}
float rock(vec3 p,float r,float seed){vec3 q=turn(p/r,seed);vec3 scale=vec3(.68+.17*sin(seed),.64+.16*cos(seed*2.),.72+.13*sin(seed*3.));return (length(q/scale)-(.86+.16*noise(q*4.+seed)))*r*.55;}
void main(){vec2 q=uv*vec2(size.x/size.y,1.);vec3 ro=vec3(0.,42.,34.),rd=normalize(vec3(q.x*.62,-.777+q.y*.62*.629,-.629-q.y*.62*.777));vec3 col=vec3(.014,.025,.062);float neb=exp(-length(q-vec2(-.4,-.1))*1.7);col+=vec3(.015,.045,.065)*neb;vec2 st=(uv+vec2(0.,travel*.0015))*vec2(size.x/3.,size.y/3.);vec2 cell=floor(st);float star=step(.996,hash(vec3(cell,0.)))*pow(max(0.,1.-length(fract(st)-.5)*2.),4.);col+=star*vec3(.5,.65,.8);float closest=1000.;vec3 surface=col,glow=vec3(0.);
for(int i=0;i<30;i++){vec3 oc=ro-obj[i].xyz;float r=obj[i].w,kind=props[i].x,seed=props[i].y;if(r>0.){float b=dot(oc,rd),h=b*b-dot(oc,oc)+r*r;float distanceRay=length(oc+rd*max(0.,-b));if(kind<2.5){float halo=exp(-max(0.,distanceRay-r)*2.4/max(.3,r));glow+=colors[i]*halo*(kind<.5?.27:.13);}if(h>0.){float t=-b-sqrt(h);bool hit=true;vec3 normal;if(kind>2.5){hit=false;float far=-b+sqrt(h);for(int k=0;k<22;k++){vec3 rp=ro+rd*t-obj[i].xyz;float d=rock(rp,r,seed);if(d<.008*r){hit=true;break;}t+=max(d,.012*r);if(t>far)break;}vec3 rp=ro+rd*t-obj[i].xyz;float e=.015*r;normal=normalize(vec3(rock(rp+vec3(e,0,0),r,seed)-rock(rp-vec3(e,0,0),r,seed),rock(rp+vec3(0,e,0),r,seed)-rock(rp-vec3(0,e,0),r,seed),rock(rp+vec3(0,0,e),r,seed)-rock(rp-vec3(0,0,e),r,seed)));}else{normal=normalize(ro+rd*t-obj[i].xyz);}if(hit&&t>0.&&t<closest){closest=t;vec3 p=turn((ro+rd*t-obj[i].xyz)/r,seed);if(kind>2.5){float grain=fbm(p*17.+seed),veins=fbm(p*5.+seed);float pits=smoothstep(.35,.62,noise(p*28.+seed));float light=.13+.87*max(0.,dot(normal,normalize(vec3(-1.,2.,2.))));surface=mix(vec3(.18,.15,.12),vec3(.53,.48,.40),grain)*light*(.62+pits*.38);surface*=.65+.55*veins;}else if(kind>1.5||kind<.5){vec3 flowing=p*11.+vec3(clock*.16,clock*.1,0.);float cells=fbm(flowing+fbm(p*4.+clock*.06)*2.);float granules=smoothstep(.28,.76,cells);float filaments=pow(1.-abs(noise(p*23.+clock*.15)*2.-1.),5.);float limb=.60+.40*max(0.,dot(normal,-rd));surface=colors[i]*(.55+granules*.65+filaments*.2)*limb;float spot=smoothstep(.67,.79,fbm(p*5.+seed));surface*=1.-spot*.6;}else surface=colors[i];}}}}
if(closest<999.)col=surface;col+=glow;float plane=-ro.y/rd.y;vec3 floorp=ro+rd*plane;float ring=abs(length(floorp.xz-pos)-field);col+=colors[0]*exp(-ring*12.)*.2;col=vec3(1.)-exp(-col*1.35);gl_FragColor=vec4(pow(col,vec3(.85)),1.);}`;
let program,loc;
function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
function initGL(){program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);loc=Object.fromEntries(['size','clock','travel','obj','colors','pos','field','props'].map(n=>[n,gl.getUniformLocation(program,n)]))}
const objects=new Float32Array(30*4),colors=new Float32Array(30*3),props=new Float32Array(30*2);
let renderScale=Math.min(devicePixelRatio||1,1.1),frameMean=16.7,qualityClock=0,lastHud=-1;
function render(t){const dpr=renderScale,w=Math.max(1,Math.floor(canvas.clientWidth*dpr)),h=Math.max(1,Math.floor(canvas.clientHeight*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}objects.fill(0);colors.fill(0);props.fill(0);function put(i,x,y,z,r,c,kind,seed=0){objects.set([x,y,z,r],i*4);colors.set(c,i*3);props.set([kind,seed],i*2)}put(0,player.x,0,player.z,state==='dying'?radius()*Math.max(0,1-deathAge/.45):radius(),visualColor,0);dust.forEach((p,i)=>put(i+1,p.x,p.y+Math.sin(t*.001+i)*.15,p.z,.15,[.5,.9,.65],1));hazards.filter(h=>!h.dead&&h.z>-100&&h.z<46).slice(0,MAX_HAZARDS).forEach((h,i)=>put(19+i,h.x,0,h.z,h.r,h.black?[.005,.003,.008]:h.star?stellarColor(h.mass):[.3,.25,.2],h.black||h.star?2:3,h.seed));gl.uniform2f(loc.size,w,h);gl.uniform1f(loc.clock,elapsed);gl.uniform1f(loc.travel,distance);gl.uniform4fv(loc.obj,objects);gl.uniform3fv(loc.colors,colors);gl.uniform2fv(loc.props,props);gl.uniform2f(loc.pos,player.x,player.z);gl.uniform1f(loc.field,reach());gl.drawArrays(gl.TRIANGLES,0,6)}
function frame(t){const raw=last?Math.max(0,(t-last)/1000):0;last=t;const dt=Math.min(raw,.12);if(state==='playing'){let remaining=dt;while(remaining>0&&state==='playing'){const step=Math.min(remaining,1/60);update(step);remaining-=step}if(raw>0&&raw<.2){frameMean=frameMean*.94+raw*1000*.06;qualityClock+=raw;if(qualityClock>1.5){qualityClock=0;const top=Math.min(devicePixelRatio||1,1.1);if(frameMean>24)renderScale=Math.max(.55,renderScale-.1);else if(frameMean<17.5)renderScale=Math.min(top,renderScale+.05)}}}if(state==='dying'){deathAge+=dt;if(deathAge>=1.05)end(deathReason)}render(t);drawSparkles();drawGravityObstacles(t);drawHazardWarnings(t);drawPhaseEffects(t);drawExplosion();requestAnimationFrame(frame)}
function signalIntroReady(){if(window.parent!==window)window.parent.postMessage({type:'twiice:little-star-ready'},location.origin)}
try{if(!gl)throw Error('WebGL non disponibile');initGL();reset();requestAnimationFrame(t=>{frame(t);requestAnimationFrame(signalIntroReady)})}catch(e){$('overlay').innerHTML='<h2>Serve un cielo 3D.</h2><p>WebGL non disponibile. Prova un browser con accelerazione grafica attiva.</p>';$('pause').disabled=true;console.error(e);requestAnimationFrame(signalIntroReady)}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(state==='playing')pause();$('message').textContent='CONTESTO GRAFICO PERSO · RICARICA LA PAGINA'});


function project(x,z){const w=canvas.clientWidth,h=canvas.clientHeight,depth=42*.777+(34-z)*.629,up=-42*.629+(34-z)*.777;return{x:w/2+x/depth/.62*h/2,y:h/2-up/depth/.62*h/2,scale:h/(1.24*depth)}}
function drawGravityObstacles(t){for(const h of hazards){if(h.dead||(!h.black&&!h.star))continue;const p=project(h.x,h.z),r=hazardRadius(h)*p.scale;if(p.x+r*3<0||p.x-r*3>canvas.clientWidth||p.y+r*3<0||p.y-r*3>canvas.clientHeight)continue;ctx.save();if(h.black){ctx.fillStyle='#020309';ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#ffba75';ctx.shadowColor='#ff9550';ctx.shadowBlur=10;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y,r*1.9,r*.55,-.32,0,Math.PI*2);ctx.stroke();ctx.shadowBlur=0}if(threatening(h)){ctx.strokeStyle=h.black?'rgba(255,172,111,.28)':'rgba(170,196,255,.23)';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(p.x,p.y,(hazardRadius(h)+(h.black?12:7))*p.scale,(hazardRadius(h)+(h.black?12:7))*p.scale*.7,0,0,Math.PI*2);ctx.stroke()}ctx.restore()}}
function drawHazardWarnings(t){if(state!=='playing')return;for(const h of hazards){if(h.dead||!h.danger)continue;const p=project(h.x,h.z),r=Math.max(9,hazardRadius(h)*p.scale+4);if(p.x+r<0||p.x-r>canvas.clientWidth||p.y+r<0||p.y-r>canvas.clientHeight)continue;ctx.save();ctx.globalAlpha=matchMedia('(prefers-reduced-motion: reduce)').matches?.85:.55+.4*Math.sin(t*.008)**2;ctx.strokeStyle='#ff4747';ctx.shadowColor='#ff2525';ctx.shadowBlur=12;ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.stroke();ctx.restore()}}
function drawPhaseEffects(t){if(!['playing','intro','choosing','paused'].includes(state))return;const p=project(player.x,player.z),r=radius()*p.scale;ctx.save();if(shield){ctx.strokeStyle='rgba(194,253,199,.65)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(p.x,p.y,r+6+Math.sin(t*.004),0,Math.PI*2);ctx.stroke()}const colors={cloud:'255,157,94',nebula:'90,220,235',supernova:'200,165,255',black:'255,186,100'};for(const id of Object.keys(colors)){const a=phaseEffects[id]||0;if(a<.005)continue;const rr=Math.max(5,r*1.65);ctx.strokeStyle='rgba('+colors[id]+','+(.60*a)+')';ctx.shadowColor='rgba('+colors[id]+','+(.5*a)+')';ctx.shadowBlur=7*a;ctx.lineWidth=id==='black'?2:1.1;ctx.beginPath();ctx.ellipse(p.x,p.y,rr,rr*(id==='black'?.43:.7),-.28,0,Math.PI*2);ctx.stroke();if(id==='black'){ctx.fillStyle='rgba(2,4,11,'+a+')';ctx.beginPath();ctx.arc(p.x,p.y,Math.max(2,r*.78),0,Math.PI*2);ctx.fill()}}ctx.restore()}

function drawExplosion(){if(state!=='dying')return;const w=canvas.clientWidth,h=canvas.clientHeight,depth=42*.777+(34-player.z)*.629,up=-42*.629+(34-player.z)*.777,x=w/2+player.x/depth/.62*h/2,y=h/2-up/depth/.62*h/2,t=deathAge;ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.max(0,1-t/1.05);ctx.strokeStyle='#ffbb78';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,10+t*150,0,Math.PI*2);ctx.stroke();for(let i=0;i<36;i++){const a=i*2.39996,r=t*(65+(i%7)*21),px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;ctx.fillStyle=i%3?'#ffdca4':'#c2fdc7';ctx.beginPath();ctx.arc(px,py,Math.max(.5,4*(1-t)),0,Math.PI*2);ctx.fill()}ctx.restore()}
