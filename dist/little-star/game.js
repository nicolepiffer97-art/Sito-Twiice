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
 black:{name:'Buco nero',temp:null,color:[.04,.025,.02],size:1.24,goal:18,min:32,power:'magnet'}
};
const powers={
 magnet:{name:'Gravità amplificata',description:'Attrazione della materia +10% iniziale',icon:'✦'},
 shield:{name:'Scudo stellare',description:'Protegge da una collisione pericolosa',duration:18,icon:'◇'},
 pulse:{name:'Resistenza cosmica',description:'Riduce il richiamo gravitazionale degli ostacoli',icon:'◎'},
 glide:{name:'Deriva stellare',description:'Velocità di manovra +5% iniziale',icon:'<svg class="site-arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 19 19 5M5 5h14v14"/></svg>'},
 harvest:{name:'Raccolta cosmica',description:'Materia raccolta +8% iniziale',icon:'✧'},
 insight:{name:'Orizzonte cosmico',description:'Frecce sul bordo superiore per i pericoli in arrivo',icon:'◉'},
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
function activatePower(name){const p=powers[name];if(!p)return;if(name==='shield'){shieldUntil=elapsed+p.duration;shield=true}else upgrades[name]=rank(name)+1;document.body.classList.toggle('has-horizon',rank('insight')>0);announce('✦ '+p.name.toUpperCase()+(name==='shield'?'':' · POTENZIAMENTO PERMANENTE'),3)}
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
function drawSparkles(){const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,1,Math.sqrt(720000/Math.max(1,w*h)));if(fx.width!==Math.floor(w*dpr)||fx.height!==Math.floor(h*dpr)){fx.width=Math.floor(w*dpr);fx.height=Math.floor(h*dpr)}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.globalCompositeOperation='lighter';for(const s of sparks){const depth=42*.777+(34-s.z)*.629,up=-42*.629+(34-s.z)*.777;const x=w/2+s.x/depth/.62*h/2,y=h/2-up/depth/.62*h/2,k=s.age/.65,spread=5+k*30;ctx.globalAlpha=(1-k)**2;ctx.strokeStyle='#c2fdc7';ctx.shadowColor='#c2fdc7';ctx.shadowBlur=0;ctx.lineWidth=1.5;for(let i=0;i<6;i++){const a=i*Math.PI/3+s.seed,px=x+Math.cos(a)*spread,py=y+Math.sin(a)*spread;ctx.beginPath();ctx.moveTo(px-3,py);ctx.lineTo(px+3,py);ctx.moveTo(px,py-3);ctx.lineTo(px,py+3);ctx.stroke()}ctx.strokeStyle='#fff6dc';ctx.beginPath();ctx.arc(x,y,4+k*16,0,Math.PI*2);ctx.stroke()}ctx.globalAlpha=1;ctx.shadowBlur=0;ctx.globalCompositeOperation='source-over'}

const massRadius=m=>.70+.76*(1-Math.exp(-Math.log1p(Math.max(0,m-1))*.29));
const radius=()=>Math.min(massRadius(visualMass)*visualSize,1.9,xBound()*.24);
const xBound=()=>Math.min(32,Math.max(8,canvas.clientWidth/canvas.clientHeight*22));
const targetReach=()=>Math.min(5.5,radius()+Math.min(2.8,2.45+Math.log1p(visualMass)*.12)+perk('magnet',.2));const reach=()=>Math.min(5.5,Math.max(radius()+.7,visualReach||targetReach()));const hazardRadius=h=>h.r*(h.star||h.black?1:.76);const threatening=h=>!!h.black||hazardRadius(h)>radius()+.035;
function gravityField(h){if(!h.black&&!h.star)return 0;const ratio=hazardRadius(h)/Math.max(.3,radius());return hazardRadius(h)+1.08*Math.min(h.black?12:9,(h.black?6:3)+ratio*2.6)}
function gravityPull(h,d){const field=gravityField(h);if(!field||d>=field)return 0;const ratio=hazardRadius(h)/Math.max(.3,radius()),strength=Math.min(h.black?13:10,(h.black?7:4)*Math.pow(ratio,.85));const u=Math.max(0,1-d/field);return strength*1.20*Math.pow(u,.7)*(1-perk('pulse',.5))}
const rnd=(a,b)=>a+Math.random()*(b-a);
// Distances are representative astronomical milestones, compressed into arcade time.
// Planet distances vary with orbital positions. This is a symbolic route, not a physical trajectory.
const LY=9.46073047258e12;
const journeyStops=[
 ['Terra',0,0,'earth'],['Luna',384400,150,'moon'],['Venere',42e6,330,'venus'],['Marte',78e6,520,'mars'],['Mercurio',92e6,710,'mercury'],['Sole',149.6e6,910,'sun'],['Giove',628e6,1160,'jupiter'],['Saturno',1.28e9,1430,'saturn'],['Urano',2.72e9,1710,'uranus'],['Nettuno',4.5e9,2010,'neptune'],['Eliopausa',18e9,2350,'space'],['Proxima Centauri',4.24*LY,2750,'star'],['Centro galattico',26000*LY,3240,'galaxy'],['Scala Via Lattea',100000*LY,3800,'galaxy'],['Andromeda',2.5e6*LY,4500,'galaxy'],['Gruppo Locale',1e7*LY,5300,'galaxy']
];
// Distances below are arcade milestones, not a physical trajectory. A faster
// symbolic clock changes the journey only, never hazard or player physics.
const journeyPace=3.0;
const zones=[
 {at:0,name:'Terra · Luna',palette:[.025,.055,.10],band:0,planet:1,density:.9},
 {at:2,name:'Sistema solare interno',palette:[.10,.055,.028],band:.1,planet:1,density:.85},
 {at:6,name:'Sistema solare esterno',palette:[.025,.075,.15],band:.22,planet:.85,density:1.15},
 {at:10,name:'Spazio interstellare',palette:[.038,.023,.10],band:.14,planet:0,density:.6},
 {at:11,name:'Via Lattea',palette:[.085,.11,.22],band:1,planet:0,density:1.65},
 {at:12,name:'Centro galattico',palette:[.25,.095,.07],band:1.3,planet:0,density:1.9},
 {at:13.6,name:'Spazio intergalattico',palette:[.018,.025,.06],band:.08,planet:0,density:.45},
 {at:14,name:'Andromeda',palette:[.115,.06,.22],band:1.1,planet:0,density:1.35},
 {at:15,name:'Oltre il Gruppo Locale',palette:[.05,.10,.16],band:.45,planet:0,density:.75}
];
const echoKey='twiice-little-star-echoes-v1';
let echoes=[],echoNodes=[],zoneNodes=[],encountered=new Set();
try{const data=JSON.parse(localStorage.getItem(echoKey)||'[]');if(Array.isArray(data))echoes=data.filter(e=>e&&typeof e.name==='string'&&typeof e.phase==='string'&&Number.isFinite(e.distance)&&e.distance>=0&&Number.isFinite(e.createdAt)).slice(0,8)}catch{}
function zoneAt(p){let index=0;while(index+1<zones.length&&p>=zones[index+1].at)index++;return index}
function environment(){const {i,t}=journeySegment(),p=i+t,k=zoneAt(p),a=zones[k],b=zones[k+1];let u=b?Math.max(0,Math.min(1,(p-(b.at-.4))/.4)):0;u=u*u*(3-2*u);const mix=(x,y)=>x+(y-x)*u;return {palette:a.palette.map((v,j)=>mix(v,b?.palette[j]??v)),band:mix(a.band,b?.band??a.band),planet:mix(a.planet,b?.planet??a.planet),density:mix(a.density,b?.density??a.density)}}
function rememberEcho(){const {i,a,t}=journeySegment();const echo={name:starName,phase:current().name,sector,distance:distance*journeyPace,cosmic:journeyDistance(),journeyLabel:a[0],zone:zones[zoneAt(i+t)].name,score:Math.floor(score),time:elapsed,createdAt:Date.now()};echoes=[echo,...echoes].slice(0,8);try{localStorage.setItem(echoKey,JSON.stringify(echoes))}catch{}return echo}
let journeyIndex=0,journeyNodes=[],journeyLast=-1,zoneIndex=-1;
function formatCosmic(km){if(km>=LY){const ly=km/LY;return (ly>=1000?Math.round(ly).toLocaleString('it-IT'):ly.toLocaleString('it-IT',{maximumFractionDigits:2}))+' a.l.'}if(km>=1e9)return (km/1e9).toLocaleString('it-IT',{maximumFractionDigits:2})+' mld km';if(km>=1e6)return (km/1e6).toLocaleString('it-IT',{maximumFractionDigits:1})+' mln km';return Math.floor(km).toLocaleString('it-IT')+' km'}
function journeySegment(d=distance*journeyPace){let i=0;while(i+1<journeyStops.length&&d>=journeyStops[i+1][2])i++;const a=journeyStops[i],b=journeyStops[i+1];const t=b?Math.max(0,Math.min(1,(d-a[2])/(b[2]-a[2]))):Math.max(0,(d-a[2])/850);return {i,a,b,t}}
function journeyDistance(){const {a,b,t}=journeySegment();return b?(a[1]===0?b[1]*t:a[1]*Math.pow(b[1]/a[1],t)):a[1]*Math.pow(2,Math.min(t,100))}
function resetJourney(){
 journeyIndex=0;journeyLast=-1;zoneIndex=-1;journeyNodes=[];echoNodes=[];zoneNodes=[];encountered=new Set();
 const track=$('journey-stops');track.replaceChildren();
 for(const [name,km,unit,kind] of journeyStops){const item=document.createElement('div');item.className='journey-stop';item.dataset.kind=kind;const dot=document.createElement('i'),label=document.createElement('span');label.textContent=name;item.append(dot,label);track.append(item);journeyNodes.push(item)}
 for(const z of zones.slice(1)){const item=document.createElement('div');item.className='journey-zone';const line=document.createElement('i'),label=document.createElement('span');label.textContent=z.name;item.append(line,label);track.append(item);zoneNodes.push({item,p:z.at-.35})}
 for(const echo of echoes){const item=document.createElement('div');item.className='journey-echo';const icon=document.createElement('i'),label=document.createElement('span'),name=document.createElement('strong'),meta=document.createElement('small');icon.textContent='✦';name.textContent=echo.name;meta.textContent=echo.phase+(echo.sector?' · S'+echo.sector:'');label.append(name,meta);item.append(icon,label);track.append(item);const {i,t}=journeySegment(echo.distance);echoNodes.push({item,p:i+t,echo})}
 $('journey-current').textContent='0 km';$('journey-next').textContent='Prossima · Luna';$('journey-zone-name').textContent=zones[0].name;
}
function updateJourney(){const {i,a,t}=journeySegment(),p=i+t,z=zoneAt(p);if(i>journeyIndex){journeyIndex=i;announce('✦ META RAGGIUNTA · '+a[0].toUpperCase(),3)}if(z!==zoneIndex){if(zoneIndex>=0)announce('✦ '+zones[z].name.toUpperCase(),3);zoneIndex=z}for(const e of echoes){if(!encountered.has(e.createdAt)&&distance*journeyPace>=e.distance){encountered.add(e.createdAt);announce('✦ HAI RITROVATO LA TRACCIA DI '+e.name,3);break}}}
function renderJourney(){
 const {i,b,t}=journeySegment();if(Math.abs(distance-journeyLast)<.35&&journeyLast>=0)return;journeyLast=distance;
 const progress=i+t,height=$('journey-track').clientHeight||210,spacing=Math.min(94,Math.max(65,height*.34)),center=height*.55,occupied=[];
 function place(node,y){node.style.top=y+'px';node.hidden=y<0||y>height}
 journeyNodes.forEach((node,j)=>{const y=center+(progress-j)*spacing;place(node,y);node.classList.toggle('reached',j<=i);if(!node.hidden)occupied.push(y)});
 for(const z of zoneNodes){let y=center+(progress-z.p)*spacing;for(const used of occupied){if(Math.abs(y-used)<17)y=used+17}place(z.item,y);if(!z.item.hidden)occupied.push(y)}
 for(const e of echoNodes){let y=center+(progress-e.p)*spacing;if(y<0||y>height){e.item.hidden=true;continue}const options=[y,y-20,y+20,y-37,y+37].filter(v=>v>=12&&v<=height-12&&occupied.every(o=>Math.abs(o-v)>=19));if(!options.length){e.item.hidden=true;continue}y=options[0];place(e.item,y);occupied.push(y);e.item.classList.toggle('reached',progress>=e.p)}
 $('journey-current').textContent=formatCosmic(journeyDistance());$('journey-next').textContent=b?'Prossima · '+b[0]:'Oltre il Gruppo Locale';$('journey-zone-name').textContent=zones[zoneAt(progress)].name;
}
let runPromise=Promise.resolve(null),starName='',runId=0;
const introMarkup=$('overlay').innerHTML;
function bindIntro(){const form=$('star-form'),input=$('star-name');input.value=starName;input.addEventListener('input',()=>input.setCustomValidity(''));form.onsubmit=e=>{e.preventDefault();const name=input.value.trim();if(name.length<2||name.length>18){input.setCustomValidity('Inserisci un nome da 2 a 18 caratteri.');input.reportValidity();return}starName=name;start()}}
function returnToIntro(){runId++;reset();state='intro';document.body.dataset.state='intro';const o=$('overlay');o.innerHTML=introMarkup;o.hidden=false;$('pause').disabled=true;$('pause-panel').hidden=true;$('pause').textContent='Ⅱ';bindIntro();$('star-name').focus({preventScroll:true})}
function openHall(){if(state==='choosing')return;if(state==='playing')pause();showRanking($('ranking'));$('hall').showModal()}
$('power-choice').addEventListener('cancel',e=>e.preventDefault());$('hallBtn').onclick=openHall;$('closeHall').onclick=$('back').onclick=()=>$('hall').close();
// Objects are already offscreen before they reach the camera.
const MAX_HAZARDS=30,SHADER_HAZARDS=3;
const stellarTypes=['proto','solar','massive','giant','supergiant','white','neutron','nebula','supernova','cloud','black'];
let waveIndex=0,safeLane=0,laneDirection=1,stellarIndex=0,hazardSerial=0,blocks=[],nextBlock=24;
function difficulty(){return level*.85+Math.max(0,(elapsed-20)/35)+Math.max(0,sector-1)*.65}
function waveGap(){return Math.min(xBound()*.48,Math.max(2.4,radius()+1.65))}
function entryZ(){return waveIndex===0?-48:waveIndex===1?-82:-132}
function spawnWave(){
 const bound=xBound(),gap=waveGap(),d=difficulty(),capacity=Math.min(MAX_HAZARDS,5+Math.floor(d*2.7));
 const live=hazards.filter(h=>!h.dead);
 if(live.length>=capacity)return false;
 const z=entryZ(),front=live.reduce((v,h)=>Math.min(v,h.z),Infinity);
 const separation=Math.max(11,25-d*2.1);
 if(front<z+separation)return false;
 const laneLimit=Math.max(0,bound-gap-1.6),oldLane=safeLane;
 const step=Math.min(level>=2?3.1:1.55,laneLimit*.45);safeLane=oldLane+laneDirection*step;if(Math.abs(safeLane)>=laneLimit){safeLane=Math.max(-laneLimit,Math.min(laneLimit,safeLane));laneDirection*=-1}
 const field=level>=1&&(waveIndex%4===2||level>=3&&waveIndex%4===0);
 const desired=field?Math.min(9,4+Math.floor(d*.9)):Math.min(5,1+Math.floor(d*.57));
 const count=Math.min(capacity-live.length,desired),row=[];
 const stellarWave=level>=1&&!field&&(level>=3||waveIndex%3===1);
 for(let i=0;i<count;i++){
  const type=stellarWave&&i===0?stellarTypes[stellarIndex%stellarTypes.length]:null;
  const h={id:++hazardSerial,star:!!type&&type!=='black',black:type==='black',type,danger:false,seed:rnd(1,90),vx:0,vz:0,z:z+(field?(i%3)*3.2:i*.55),wave:waveIndex,field};
  const large=!!type||Math.random()<Math.min(.83,.48+d*.065);
  h.r=type?radius()*rnd(1.28,1.8):radius()*(large?rnd(1.48,1.94):rnd(.45,1.12));
  h.r=Math.min(h.r,bound*.30);
  let placed=false;
  for(let tries=0;tries<24&&!placed;tries++){
   const side=tries%2===0?lastSide:-lastSide,edge=hazardRadius(h),lo=side<0?-bound+edge+.15:safeLane+gap+edge,hi=side<0?safeLane-gap-edge:bound-edge-.15;
   if(lo>hi){if(!type&&tries===3)h.r*=.82;continue}
   h.x=rnd(lo,hi);if(row.some(o=>Math.hypot(o.x-h.x,o.z-h.z)<hazardRadius(o)+edge+.30))continue;placed=true;
  }
  if(placed){h.mass=Math.max(.2,Math.pow(h.r/.7,2.8));row.push(h);lastSide=-lastSide;if(type)stellarIndex++}
 }
 if(!row.length){safeLane=oldLane;return false}
 hazards.push(...row);waveIndex++;return true;
}
function recycle(h){h.dead=true;h.danger=false}
function blockInterval(){return Math.max(4.5,19-Math.min(14.5,level*2.15+sector*.6))}
function blockCapacity(){return Math.min(7,2+Math.floor(level/2)+Math.floor(sector/3))}
function blockReward(){return {matter:1.3+Math.min(3.2,level*.27+sector*.08),points:35+Math.min(145,level*9+sector*3)}}
function spawnBlock(){if(level<1||elapsed<nextBlock||blocks.length>=blockCapacity())return;const count=Math.min(blockCapacity()-blocks.length,level>=5&&Math.random()<.35?2:1);for(let i=0;i<count;i++){const x=Math.max(-xBound()+1,Math.min(xBound()-1,safeLane+rnd(-2,2)+(i?2.8:0)));blocks.push({x,z:-72-i*7,vx:0,vz:0,seed:rnd(0,6.28),...blockReward()})}const interval=blockInterval();nextBlock=elapsed+rnd(interval*.8,interval*1.2)}
function updateBlocks(dt,dustSpeed){spawnBlock();for(const b of blocks){b.z+=dustSpeed*dt;const dx=player.x-b.x,dz=player.z-b.z,d=Math.hypot(dx,dz);if(d<reach()+.4){const a=18.4*(1-d/(reach()+1))*(1+perk('magnet',.5));b.vx+=dx/Math.max(.1,d)*a*dt;b.vz+=dz/Math.max(.1,d)*a*dt}b.vx*=Math.exp(-dt);b.vz*=Math.exp(-dt);b.x+=b.vx*dt;b.z+=b.vz*dt;if(Math.hypot(player.x-b.x,player.z-b.z)<radius()+.9){b.dead=true;const {points,matter}=b;collectSpark(b.x,b.z);grow(matter,points);announce('✦ MATERIA CONDENSATA · +'+points+' PT · +'+matter.toFixed(1)+' MASSA',3);if(state!=='playing')break}}blocks=blocks.filter(b=>!b.dead&&b.z<45)}

// Queue each recycled particle behind the incoming stream, never in a batch.
function recycleDust(p){p.x=rnd(-Math.min(xBound()*.64,12),Math.min(xBound()*.64,12));const tail=dust.filter(other=>other!==p&&other.z<-50).reduce((z,other)=>Math.min(z,other.z),-50);p.z=Math.min(-54,tail-rnd(3.5,5.5));p.vx=0;p.vz=0;for(const h of hazards){if(!h.dead&&Math.abs(p.x-h.x)<h.r+1&&Math.abs(p.z-h.z)<h.r+2)p.x=-Math.sign(h.x||1)*rnd(1,xBound()*.7)}}
function grow(amount,points){if(state!=='playing')return;const gain=amount*(1+perk('harvest',.4));mass+=gain;phaseMatter+=gain;score+=points;checkEvolution()}
function reset(){distance=0;releaseTouch();mass=visualMass=1;phase='cloud';formationMass=0;phaseMatter=0;phaseSince=0;shieldUntil=0;shield=false;upgrades={};sector=0;waveIndex=0;safeLane=0;laneDirection=1;stellarIndex=0;hazardSerial=0;blocks=[];nextBlock=24;resetJourney();document.body.classList.remove('has-horizon');$('horizon').replaceChildren();notice='';noticeUntil=0;warning=false;visualColor=[...current().color];visualSize=current().size;phaseEffects={cloud:1,nebula:0,supernova:0,black:0};pendingChoices=[];if($('power-choice').open)$('power-choice').close();visualReach=targetReach();score=0;elapsed=0;level=0;player={x:0,z:5,vx:0,vz:0};saved=false;distance=0;lastHud=-1;nextEncounter=1.5;sparks=[];hazards=[];dust=[];$('evolution').classList.remove('show');$('danger').hidden=true;$('powerup').hidden=true;for(let i=0;i<18;i++){const p={y:rnd(-.2,.2),vx:0,vz:0};if(i<10){p.x=[.12,-.14,.20,-.26,.08,-.13,.3,-.25,.21,-.18][i]*Math.min(11,xBound());p.z=[3,-2,-7,-13,-19,-25,-31,-37,-43,-49][i]}else recycleDust(p);dust.push(p)}hud()}
function populate(){hazards=hazards.filter(h=>!h.dead&&h.z<45+h.r);if(elapsed<nextEncounter)return;if(spawnWave())nextEncounter=elapsed+Math.max(.95,5.3-difficulty()*.83);else nextEncounter=elapsed+.3}

function start(){if(state!=='intro'||starName.length<2)return;runId++;runPromise=beginRun().catch(()=>null);reset();state='playing';document.body.dataset.state='playing';$('overlay').hidden=true;$('pause').disabled=false;$('pause-panel').hidden=true;$('pause').textContent='Ⅱ';keys.clear();pointer=null;canvas.focus();$('message').textContent='';}
function pause(){if(!['playing','paused'].includes(state))return;releaseTouch();state=state==='playing'?'paused':'playing';$('pause-panel').hidden=state!=='paused';$('pause').textContent=state==='paused'?'▶':'Ⅱ';$('pause').setAttribute('aria-label',state==='paused'?'Riprendi':'Pausa');$('message').textContent=state==='paused'?'PAUSA · P / SPAZIO PER RIPRENDERE':'';keys.clear();pointer=null}
bindIntro();$('pause').onclick=$('resume').onclick=pause;
function end(reason){state='over';warning=false;document.body.dataset.state='over';releaseTouch();$('pause-panel').hidden=true;$('pause').disabled=true;pointer=null;keys.clear();const o=$('overlay'),id=runId,finalScore=Math.floor(score),finalLevel=Math.min(3,level),finalElapsed=elapsed,finalName=starName;let submitting=false;const echo=rememberEcho();o.hidden=false;o.innerHTML='<div class="echo-final-star" aria-hidden="true">✦</div><h2 class="game-over-title">Hai lasciato il tuo segno.</h2><p class="game-over-subtitle">La tua storia ora fa parte dell’universo.</p><p id="reason"></p><p id="final-journey"></p><div class="result"></div><small id="saveNote" role="status" aria-live="polite">Salvataggio del punteggio…</small><h2 class="final-hall-title">Hall of Stars ✦</h2><ol class="result-ranking" id="final-ranking"></ol><button id="retry-save" hidden>Riprova il salvataggio</button><button id="retry" class="primary">Nasci di nuovo <svg class="site-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14"/></svg></button>';
 $('reason').textContent=finalName+' · '+current().name+(sector?' · Settore '+sector:'');o.querySelector('.result').textContent=finalScore.toLocaleString('it-IT')+' pt';$('final-journey').textContent=echo.zone+' · '+formatCosmic(echo.cosmic)+' dalla Terra. Ritroverai questa traccia nei tuoi prossimi viaggi.';
 const note=$('saveNote'),list=$('final-ranking'),retrySave=$('retry-save'),retry=$('retry');retry.onclick=returnToIntro;
 async function submitResult(){if(submitting||saved||runId!==id)return;submitting=true;retrySave.hidden=true;note.textContent='Salvataggio del punteggio…';try{const token=await runPromise;if(!token)throw Error('Partita offline: punteggio non pubblicato.');const items=await saveScore({token,name:finalName,score:finalScore,level:finalLevel,elapsed:finalElapsed});if(runId!==id)return;saved=true;note.textContent='Punteggio inviato alla Hall of Stars.';await showRanking(list,items)}catch(error){if(runId!==id)return;note.textContent=error.message||'Punteggio non pubblicato. Riprova.';retrySave.hidden=false;await showRanking(list)}finally{submitting=false}}
 retrySave.onclick=submitResult;submitResult()
}
function hud(){renderJourney();const next=phase==='proto'?'SEQUENZA PRINCIPALE':nextPhase()?phases[nextPhase()].name.toUpperCase():null;$('nextLevel').textContent=next?'VERSO '+next:'OLTRE LE STELLE · SETTORE '+(sector+1);$('temperature').textContent=current().temp===null?'—':stellarTemperature().toLocaleString('it-IT')+' K';$('distance').textContent=formatCosmic(journeyDistance());$('score').textContent=String(Math.floor(score)).padStart(6,'0');$('mass').textContent=mass.toFixed(1);$('gravity').textContent=(reach()/3.03).toFixed(1)+'×';$('stage').textContent=String(level+1).padStart(2,'0')+' / '+current().name.toUpperCase()+(sector?' · S'+sector:'');$('time').textContent=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(Math.floor(elapsed%60)).padStart(2,'0');const progress=Math.min(1,phaseMatter/goal(),(elapsed-phaseSince)/minTime());$('progress').style.width=Math.max(0,progress*100)+'%';const p=$('powerup'),remaining=shield?Math.max(0,shieldUntil-elapsed):0,permanent=Object.values(upgrades).reduce((a,b)=>a+b,0);p.hidden=!remaining&&!permanent;p.textContent=[permanent?'✦ '+permanent+' potenziamenti permanenti':'',remaining?'◇ Scudo '+Math.ceil(remaining)+'s':''].filter(Boolean).join(' · ');p.title=Object.entries(upgrades).map(([n,k])=>powers[n].name+' ×'+k).join(' · ');$('danger').hidden=!warning;if(elapsed>=noticeUntil&&!warning)$('message').textContent=''}

function update(dt){elapsed+=dt;score+=dt*.25;if(shield&&elapsed>=shieldUntil)shield=false;checkEvolution();if(state!=='playing')return;smoothGrowth(dt);populate();const cruise=7.6+Math.min(elapsed/24,4.2);distance+=cruise*dt;updateJourney();sparks=sparks.filter(s=>{s.age+=dt;s.z+=cruise*dt;return s.age<.65});let ax=0,az=0;const speed=16.5/(1+Math.min(100,mass)*.0015)*(1+perk('glide',.25));if(keys.has('arrowleft')||keys.has('a'))ax--;if(keys.has('arrowright')||keys.has('d'))ax++;if(keys.has('arrowup')||keys.has('w'))az--;if(keys.has('arrowdown')||keys.has('s'))az++;if(touchOrigin){ax=stick.x;az=stick.z}else if(pointer){ax=Math.max(-1,Math.min(1,(pointer.x-player.x)*1.25));az=Math.max(-1,Math.min(1,(pointer.z-player.z)*1.25))}const len=Math.hypot(ax,az);if(len>1){ax/=len;az/=len}const response=1-Math.exp(-dt*(touchOrigin?(len>0?7:13):(len>0?12:19))*(1+perk('precision',.25)));player.vx+=(ax*speed-player.vx)*response;player.vz+=(az*speed-player.vz)*response;
warning=false;let pullX=0,pullZ=0,warningLabel='⚠ PERICOLO · OSTACOLO VICINO';
for(const h of hazards){if(h.dead)continue;h.z+=cruise*dt;if(h.z>45+h.r){recycle(h);continue}const dx=h.x-player.x,dz=h.z-player.z,d=Math.hypot(dx,dz),dangerous=threatening(h),hr=hazardRadius(h),gravityRange=gravityField(h);
 if(gravityRange&&d<gravityRange){const pull=gravityPull(h,d);pullX+=dx/Math.max(.1,d)*pull;pullZ+=dz/Math.max(.1,d)*pull}
 h.danger=dangerous&&d<hr+radius()+8+perk('insight',4);if(h.danger){warning=true;if(h.black)warningLabel='⚠ BUCO NERO · ATTRAZIONE GRAVITAZIONALE';else if(h.star&&!warningLabel.includes('BUCO NERO'))warningLabel='⚠ '+(phases[h.type]?.name||'STELLA MASSICCIA').toUpperCase()+' · ATTRAZIONE'}
 if(d<hr+radius()*.8){if(!dangerous){const bonus=h.star?Math.round(12+h.mass*3):6;collectSpark(h.x,h.z);recycle(h);grow(h.star?Math.min(1.8,h.mass*.18):.22,bonus);if(state!=='playing')return;announce(h.star?'✦ STELLA ASSORBITA':'✦ ASTEROIDE ASSORBITO')}else if(shield){shield=false;shieldUntil=0;collectSpark(h.x,h.z);announce('✦ SCUDO STELLARE UTILIZZATO');recycle(h)}else{explode(h.black?'Catturata da un buco nero':h.star?'Catturata da una stella più grande':'Collisione con un asteroide più grande');return}}}
const pull=Math.hypot(pullX,pullZ),maxPull=speed*.90,scale=pull>maxPull?maxPull/pull:1;player.vx+=pullX*scale*response;player.vz+=pullZ*scale*response;$('danger').textContent=warningLabel;

player.x=Math.max(-xBound(),Math.min(xBound(),player.x+player.vx*dt));player.z=Math.max(-24,Math.min(24,player.z+player.vz*dt));
const dustSpeed=6.5+Math.min(elapsed/40,3.8);for(const p of dust){p.z+=dustSpeed*dt;if(p.z>40){recycleDust(p)}const dx=player.x-p.x,dz=player.z-p.z,d=Math.hypot(dx,dz);if(d<reach()){const acc=1.15*(17+Math.min(5,Math.sqrt(mass)*1.5))*(1-d/(reach()+.9))*(1+perk('magnet',.5));p.vx+=dx/Math.max(d,.1)*acc*dt;p.vz+=dz/Math.max(d,.1)*acc*dt}p.vx*=Math.exp(-dt*.85);p.vz*=Math.exp(-dt*.85);p.x+=p.vx*dt;p.z+=p.vz*dt;for(const h of hazards){if(h.dead)continue;const dx=p.x-h.x,dz=p.z-h.z,distance=Math.hypot(dx,dz),clearance=h.r+.4;if(distance<clearance){p.x=h.x+(dx||1)/Math.max(distance,.01)*clearance;p.z=h.z+dz/Math.max(distance,.01)*clearance}}if(Math.hypot(player.x-p.x,player.z-p.z)<radius()+.85){collectSpark(p.x,p.z);grow(.55+Math.min(1.3,level*.115+sector*.035),3+level);recycleDust(p);if(state!=='playing')return;}}
updateBlocks(dt,dustSpeed);if(state!=='playing')return;
for(let i=0;i<dust.length;i++)for(let j=i+1;j<dust.length;j++){const a=dust[i],b=dust[j],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d<.4){const shift=(.4-d)/2;a.x-=(dx||.1)/Math.max(d,.1)*shift;b.x+=(dx||.1)/Math.max(d,.1)*shift;a.z-=dz/Math.max(d,.1)*shift;b.z+=dz/Math.max(d,.1)*shift}}
if(elapsed-lastHud>=.075){hud();lastHud=elapsed}}
addEventListener('keydown',e=>{if(state==='choosing')return;if(['INPUT','BUTTON'].includes(document.activeElement?.tagName)&&e.key===' ')return;if(document.activeElement?.tagName==='INPUT'||$('hall').open)return;const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();if((k==='p'||k===' ')&&!e.repeat)pause();else keys.add(k)});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>{if(state==='playing')pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='playing')pause()});
// Camera is at (0,42,34), looking toward the origin. Unproject pointers onto y=0.
function point(e){const r=canvas.getBoundingClientRect(),a=r.width/r.height,u=((e.clientX-r.left)/r.width*2-1)*a*.62,v=(1-(e.clientY-r.top-(e.pointerType==='touch'?40:0))/r.height*2)*.62;const dy=-.777+v*.629,dz=-.629-v*.777,t=-42/dy;return{x:Math.max(-xBound(),Math.min(xBound(),u*t)),z:Math.max(-25,Math.min(25,34+dz*t))}}
let touchId=null;
canvas.onpointerdown=e=>{if(state!=='playing')return;if(e.pointerType!=='mouse'){if(touchId!==null)return;touchId=e.pointerId;touchOrigin={x:e.clientX,y:e.clientY};stick={x:0,z:0};pointer=null;canvas.setPointerCapture(e.pointerId);joystick.style.left=e.clientX+'px';joystick.style.top=e.clientY+'px';knob.style.transform='translate(-50%,-50%)';joystick.hidden=false}else pointer=point(e)};
canvas.onpointermove=e=>{if(state!=='playing')return;if(e.pointerType==='mouse')pointer=point(e);else if(e.pointerId===touchId&&touchOrigin){const dx=e.clientX-touchOrigin.x,dy=e.clientY-touchOrigin.y,length=Math.hypot(dx,dy),dead=11,range=58,n=Math.pow(Math.max(0,Math.min(1,(length-dead)/(range-dead))),1.55),ux=length?dx/length:0,uy=length?dy/length:0;stick={x:ux*n,z:uy*n};const travel=Math.min(34,length/range*34);knob.style.transform=`translate(calc(-50% + ${ux*travel}px),calc(-50% + ${uy*travel}px))`}};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===touchId){releaseTouch();pointer=null}};canvas.onpointerleave=e=>{if(e.pointerType==='mouse')pointer=null};
addEventListener('resize',()=>{player.x=Math.max(-xBound(),Math.min(xBound(),player.x));pointer=null;releaseTouch();for(const p of [...dust,...blocks])p.x=Math.max(-xBound(),Math.min(xBound(),p.x));for(const h of hazards){h.r=Math.min(h.r,xBound()*.30);const edge=hazardRadius(h);h.x=Math.max(-xBound()+edge,Math.min(xBound()-edge,h.x))}});
const vertex='attribute vec2 a; varying vec2 uv; void main(){uv=a;gl_Position=vec4(a,0.,1.);}';
// GPU assets are generated once, before the first playable frame.
const planetLooks={
 earth:{base:'#397fba',light:'#b8d7e5',dark:'#102b50',land:'#76a16e'},
 moon:{base:'#8f99a6',light:'#d7dbe0',dark:'#343b50',crater:true},
 venus:{base:'#c39760',light:'#f0d7a4',dark:'#5b443a',bands:true},
 mars:{base:'#af6044',light:'#e6ab83',dark:'#532d31',land:'#9a4438',crater:true},
 mercury:{base:'#8c817b',light:'#c3b9ab',dark:'#363441',crater:true},
 sun:{base:'#e99a36',light:'#fff3ae',dark:'#aa451b',sun:true},
 jupiter:{base:'#bf947a',light:'#f1d7b4',dark:'#725350',bands:true,spot:true},
 saturn:{base:'#c5a77c',light:'#f7e4ba',dark:'#685545',bands:true,rings:true},
 uranus:{base:'#75c7cf',light:'#ccedf0',dark:'#305e78',bands:true},
 neptune:{base:'#436ab2',light:'#96b7ef',dark:'#1f315a',bands:true}
};
const planetKinds=Object.keys(planetLooks),planetCells=128,atlasSide=512;
const planetUniform=new Float32Array(8),planetTiles=new Float32Array(4);
let atlasTexture,surfaceTexture;
function seeded(seed){let n=seed>>>0;return ()=>{n=(1664525*n+1013904223)>>>0;return n/4294967296}}
function makeSurfaceMap(){
 const c=document.createElement('canvas');c.width=c.height=128;
 const x=c.getContext('2d'),rand=seeded(2457),im=x.createImageData(128,128);
 const grids=[8,16,32,64].map(n=>({n,a:Float32Array.from({length:n*n},rand)}));
 function sample(g,u,v){const n=g.n,a=g.a;let xx=u*n,yy=v*n,i=Math.floor(xx),j=Math.floor(yy),s=xx-i,t=yy-j;s=s*s*(3-2*s);t=t*t*(3-2*t);let p=a[(j%n)*n+i%n],q=a[(j%n)*n+(i+1)%n],r=a[((j+1)%n)*n+i%n],z=a[((j+1)%n)*n+(i+1)%n];return (p+(q-p)*s)*(1-t)+(r+(z-r)*s)*t}
 for(let y=0;y<128;y++)for(let u=0;u<128;u++){const p=(y*128+u)*4,v=.46*sample(grids[0],u/128,y/128)+.30*sample(grids[1],u/128,y/128)+.16*sample(grids[2],u/128,y/128)+.08*sample(grids[3],u/128,y/128);im.data[p]=Math.round(v*255);im.data[p+1]=Math.round(sample(grids[2],u/128,y/128)*255);im.data[p+2]=Math.round(sample(grids[3],u/128,y/128)*255);im.data[p+3]=255}x.putImageData(im,0,0);return c
}
function makePlanetAtlas(){
 const c=document.createElement('canvas');c.width=c.height=atlasSide;const x=c.getContext('2d');
 planetKinds.forEach((kind,i)=>{const a=planetLooks[kind],rand=seeded(740+i*913),r=a.rings?36:48; x.save();x.translate((i%4)*planetCells+64,Math.floor(i/4)*planetCells+64);
 if(a.sun){const g=x.createRadialGradient(0,0,r*.5,0,0,63);g.addColorStop(0,'#ffb547aa');g.addColorStop(1,'#ffb54700');x.fillStyle=g;x.fillRect(-63,-63,126,126)}
 if(a.rings){x.save();x.rotate(-.30);for(let n=0;n<6;n++){x.strokeStyle=n%2?'#b9a17c99':'#e5d5ad99';x.lineWidth=2;x.beginPath();x.ellipse(0,0,43+n*2.7,13+n*.9,0,0,Math.PI*2);x.stroke()}x.restore()}
 x.save();x.beginPath();x.arc(0,0,r,0,Math.PI*2);x.clip();
 const g=x.createRadialGradient(-r*.34,-r*.38,r*.06,0,0,r*1.07);g.addColorStop(0,a.light);g.addColorStop(.58,a.base);g.addColorStop(1,a.dark);x.fillStyle=g;x.fillRect(-r,-r,r*2,r*2);
 if(a.bands){for(let j=0;j<17;j++){const y=-r+j*r*2/17,hh=1+rand()*5;x.fillStyle=j%3===0?a.dark+'35':a.light+'39';x.beginPath();x.ellipse(0,y,r*1.08,hh,.02,0,Math.PI*2);x.fill()}if(a.spot){x.fillStyle='#ae5b4877';x.beginPath();x.ellipse(r*.29,r*.22,r*.21,r*.08,-.08,0,Math.PI*2);x.fill()}}
 if(a.land){for(let j=0;j<13;j++){const px=(rand()-.5)*r*1.65,py=(rand()-.5)*r*1.65;x.fillStyle=a.land+'9a';x.beginPath();for(let n=0;n<11;n++){const th=n*Math.PI*2/11,rr=(4+rand()*10)*(j%3===0?1.4:.75);const xx=px+Math.cos(th)*rr,yy=py+Math.sin(th)*rr*.7;if(n===0)x.moveTo(xx,yy);else x.lineTo(xx,yy)}x.closePath();x.fill()}}
 if(a.crater){for(let j=0;j<27;j++){let px=(rand()-.5)*r*2,py=(rand()-.5)*r*2,rr=1.5+rand()*5;x.fillStyle=a.dark+'50';x.beginPath();x.ellipse(px,py,rr,rr*.8,-.4,0,Math.PI*2);x.fill();x.strokeStyle=a.light+'48';x.lineWidth=.6;x.stroke()}}
 if(a.sun){for(let j=0;j<110;j++){x.fillStyle=j%3?'#fff5b92b':'#9e441d36';x.beginPath();x.arc((rand()-.5)*2*r,(rand()-.5)*2*r,.8+rand()*3,0,Math.PI*2);x.fill()}}
 const shade=x.createLinearGradient(-r,-r,r,r);shade.addColorStop(0,'#00000000');shade.addColorStop(.5,'#00000012');shade.addColorStop(1,'#010512b8');x.fillStyle=shade;x.fillRect(-r,-r,r*2,r*2);x.restore();
 if(a.rings){x.save();x.rotate(-.30);for(let n=0;n<6;n++){x.strokeStyle=n%2?'#b9a17cb0':'#e5d5adb0';x.lineWidth=2;x.beginPath();x.ellipse(0,0,43+n*2.7,13+n*.9,0,0,Math.PI);x.stroke()}x.restore()}x.restore()});
 // Bake depth-of-field into the atlas once; no runtime blur or extra shader samples.
 const soft=document.createElement('canvas');soft.width=soft.height=atlasSide;const out=soft.getContext('2d');const tileCanvas=document.createElement('canvas');tileCanvas.width=tileCanvas.height=48;const mini=tileCanvas.getContext('2d');mini.imageSmoothingEnabled=true;mini.imageSmoothingQuality='high';out.imageSmoothingEnabled=true;out.imageSmoothingQuality='high';
 for(let i=0;i<planetKinds.length;i++){const px=(i%4)*planetCells,py=Math.floor(i/4)*planetCells;mini.clearRect(0,0,48,48);mini.drawImage(c,px,py,planetCells,planetCells,0,0,48,48);out.drawImage(tileCanvas,0,0,48,48,px,py,planetCells,planetCells)}return soft
}
function uploadTexture(image,unit,repeat){const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,repeat?gl.REPEAT:gl.CLAMP_TO_EDGE);return tex}
function updatePlanetUniforms(){
 planetUniform.fill(0);planetTiles.fill(0);const {i,t}=journeySegment(),progress=i+t,aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight),clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
 // Each landmark owns its fly-by; the same journey clock drives the sidebar.
 // Approach from the horizon, grow, slide past one side and disappear.
 let slot=0;
 for(let j=0;j<journeyStops.length&&slot<2;j++){
  const kind=journeyStops[j][3],tile=planetKinds.indexOf(kind);if(tile<0)continue;
  const delta=progress-j;if(delta<-.82||delta>.72)continue;
  const u=clamp((delta+.82)/1.54),side=j%2===0?-1:1,bodySize=kind==='sun'?1.24:kind==='moon'||kind==='mercury'?.83:kind==='jupiter'?1.15:kind==='saturn'?1.2:1;
  // Monumental distant bodies: cover much of the sky at passage, then drift beyond the edge.
  const r=(.15+.93*Math.pow(u,1.22))*bodySize;
  const opacity=smooth((delta+.82)/.32)*(1-smooth((delta-.32)/.40))*.76;
  const exit=smooth((delta-.05)/.67);
  const px=side*(aspect*(.25+.35*u)+exit*(aspect*.8+r*.82)),py=.58-.42*u-.18*exit;
  planetUniform.set([px,py,r,opacity],slot*4);
  planetTiles.set([tile%4,Math.floor(tile/4)],slot*2);slot++;
 }
}
const fragment=`precision highp float;
varying vec2 uv;uniform vec2 size;uniform float clock;uniform float travel;uniform vec4 obj[4];uniform vec3 colors[4];uniform vec2 pos;uniform float field;uniform vec2 props[4];uniform vec3 envTint;uniform vec3 envShape;uniform sampler2D surfaceMap;uniform sampler2D planetAtlas;uniform vec4 fly[2];uniform vec2 tile[2];
float hash2(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
vec3 spin(vec3 p,float seed){float a=clock*.12+seed;float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z);}
void main(){
 vec2 q=uv*vec2(size.x/size.y,1.);vec3 ro=vec3(0.,42.,34.),rd=normalize(vec3(q.x*.62,-.777+q.y*.62*.629,-.629-q.y*.62*.777));
 vec3 col=vec3(.010,.017,.039);float neb=exp(-length(q-vec2(-.4,-.1))*1.7);col+=envTint*neb;
 float lane=exp(-abs(uv.y+.57*uv.x+.15+.09*sin(uv.x*5.))*4.3);float haze=texture2D(surfaceMap,uv*.35+.5).r;col+=envTint*envShape.x*lane*(.22+haze*.73);
 vec2 st=(uv+vec2(0.,travel*.0015))*vec2(size.x/3.,size.y/3.);float star=step(1.-.004*envShape.z,hash2(floor(st)))*pow(max(0.,1.-length(fract(st)-.5)*2.),4.);col+=star*vec3(.5,.65,.8);
 for(int j=0;j<2;j++){vec4 p=fly[j];if(p.z>0.&&p.w>0.){vec2 k=(q-p.xy)/(p.z*2.)+.5;if(k.x>0.&&k.x<1.&&k.y>0.&&k.y<1.){k.y=1.-k.y;vec4 image=texture2D(planetAtlas,(tile[j]+clamp(k,vec2(.004),vec2(.996)))*.25);col=mix(col,image.rgb*.63+envTint*.22,image.a*p.w);}}}
 float closest=1000.;vec3 surface=col,glow=vec3(0.);
 // Analytic sphere intersections replace iterative ray marching. A cached
 // seamless texture supplies granulation; only two inexpensive samples per hit.
 for(int i=0;i<4;i++){vec3 oc=ro-obj[i].xyz;float r=obj[i].w,kind=props[i].x,seed=props[i].y;if(r>0.){
 float b=dot(oc,rd),h=b*b-dot(oc,oc)+r*r;float rayDist=length(oc+rd*max(0.,-b));if(kind<2.5)glow+=colors[i]*exp(-max(0.,rayDist-r)*2.4/max(.3,r))*(kind<.5?.27:.13);
 if(h>0.){float t=-b-sqrt(h);if(t>0.&&t<closest){vec3 n=normalize(ro+rd*t-obj[i].xyz),p=spin(n,seed);vec2 tex=p.xy*.49+.5+vec2(clock*.018,clock*.009);vec3 grain=texture2D(surfaceMap,tex).rgb;float detail=texture2D(surfaceMap,p.yz*.96+grain.r*.12).r;
 if(kind>2.5){float light=.16+.84*max(0.,dot(n,normalize(vec3(-1.,2.,2.))));float edge=.90+.10*grain.g;if(dot(n,-rd)<1.-edge)continue;surface=mix(vec3(.16,.13,.11),vec3(.55,.48,.39),grain.r)*light*(.65+.6*detail);}
 else{float cells=smoothstep(.22,.78,grain.r*.75+detail*.25);float limb=.60+.40*max(0.,dot(n,-rd));surface=colors[i]*(.55+cells*.85+.12*grain.b)*limb;surface*=1.-smoothstep(.68,.87,detail)*.35;}closest=t;}}}}
 if(closest<999.)col=surface;col+=glow;float plane=-ro.y/rd.y;vec3 floorp=ro+rd*plane;float ring=abs(length(floorp.xz-pos)-field);col+=colors[0]*exp(-ring*12.)*.2;col=vec3(1.)-exp(-col*1.35);gl_FragColor=vec4(pow(col,vec3(.85)),1.);
}`;
let program,loc;
function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
function initGL(){program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);loc=Object.fromEntries(['size','clock','travel','obj','colors','pos','field','props','envTint','envShape','surfaceMap','planetAtlas','fly[0]','tile[0]'].map(n=>[n,gl.getUniformLocation(program,n)]));surfaceTexture=uploadTexture(makeSurfaceMap(),0,true);atlasTexture=uploadTexture(makePlanetAtlas(),1,false);gl.uniform1i(loc.surfaceMap,0);gl.uniform1i(loc.planetAtlas,1)}
const objects=new Float32Array(4*4),colors=new Float32Array(4*3),props=new Float32Array(4*2);
let renderScale=Math.min(devicePixelRatio||1,.75),frameMean=16.7,qualityClock=0,lastHud=-1,frameHazards=[],fxDpr=1;
function render(t){
 const cw=canvas.clientWidth,ch=canvas.clientHeight,dpr=Math.min(renderScale,Math.sqrt(550000/Math.max(1,cw*ch))),w=Math.max(1,Math.floor(cw*dpr)),h=Math.max(1,Math.floor(ch*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}
 objects.fill(0);colors.fill(0);props.fill(0);function put(i,x,y,z,r,c,kind,seed=0){objects.set([x,y,z,r],i*4);colors.set(c,i*3);props.set([kind,seed],i*2)}
 put(0,player.x,0,player.z,state==='dying'?radius()*Math.max(0,1-deathAge/.45):radius(),visualColor,0);frameHazards=visibleHazards();frameHazards.slice(0,SHADER_HAZARDS).forEach((h,i)=>put(1+i,h.x,0,h.z,h.r,h.black?[.005,.003,.008]:h.star?(phases[h.type]?.color||stellarColor(h.mass)):[.3,.25,.2],h.black||h.star?2:3,h.seed));
 gl.uniform2f(loc.size,w,h);gl.uniform1f(loc.clock,elapsed);gl.uniform1f(loc.travel,distance);const env=environment();gl.uniform3fv(loc.envTint,env.palette);gl.uniform3f(loc.envShape,env.band,0,env.density);updatePlanetUniforms();gl.uniform4fv(loc['fly[0]'],planetUniform);gl.uniform2fv(loc['tile[0]'],planetTiles);
 gl.uniform4fv(loc.obj,objects);gl.uniform3fv(loc.colors,colors);gl.uniform2fv(loc.props,props);gl.uniform2f(loc.pos,player.x,player.z);gl.uniform1f(loc.field,reach());gl.drawArrays(gl.TRIANGLES,0,6)
}
let lastHorizon=0,projectionWidth=canvas.clientWidth,projectionHeight=canvas.clientHeight;
function frame(t){projectionWidth=canvas.clientWidth;projectionHeight=canvas.clientHeight;const raw=last?Math.max(0,(t-last)/1000):0;last=t;const dt=Math.min(raw,.12);if(state==='playing'){let remaining=dt;while(remaining>0&&state==='playing'){const step=Math.min(remaining,1/60);update(step);remaining-=step}if(raw>0&&raw<.5){frameMean=frameMean*.90+raw*1000*.10;qualityClock+=raw;if(qualityClock>.55){qualityClock=0;const top=Math.min(devicePixelRatio||1,.90);if(frameMean>22)renderScale=Math.max(.40,renderScale-.10);else if(frameMean<17.5)renderScale=Math.min(top,renderScale+.025)}}}if(state==='dying'){deathAge+=dt;if(deathAge>=1.05)end(deathReason)}render(t);drawSparkles();drawDust();drawExtraHazards(t);drawGravityObstacles(t);drawMatterBlocks(t);drawHazardWarnings(t);if(t-lastHorizon>80){updateHorizon();lastHorizon=t}drawPhaseEffects(t);drawExplosion();requestAnimationFrame(frame)}
function signalIntroReady(){if(window.parent!==window)window.parent.postMessage({type:'twiice:little-star-ready'},location.origin)}
try{if(!gl)throw Error('WebGL non disponibile');initGL();reset();requestAnimationFrame(t=>{frame(t);requestAnimationFrame(signalIntroReady)})}catch(e){$('overlay').innerHTML='<h2>Serve un cielo 3D.</h2><p>WebGL non disponibile. Prova un browser con accelerazione grafica attiva.</p>';$('pause').disabled=true;console.error(e);requestAnimationFrame(signalIntroReady)}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(state==='playing')pause();$('message').textContent='CONTESTO GRAFICO PERSO · RICARICA LA PAGINA'});


function project(x,z){const w=projectionWidth||canvas.clientWidth,h=projectionHeight||canvas.clientHeight,depth=42*.777+(34-z)*.629,up=-42*.629+(34-z)*.777;return{x:w/2+x/depth/.62*h/2,y:h/2-up/depth/.62*h/2,scale:h/(1.24*depth)}}
function visibleHazards(){const w=canvas.clientWidth,h=canvas.clientHeight;return hazards.filter(o=>{if(o.dead)return false;const p=project(o.x,o.z),r=o.r*p.scale;return p.y+r>0&&p.y-r<h&&p.x+r>0&&p.x-r<w}).sort((a,b)=>Math.abs(a.z-player.z)-Math.abs(b.z-player.z))}
// Cached sprite textures: only the player and three closest hazards use per-pixel 3D ray tracing.
const spriteCache=new Map();
function warmSprites(){makeSprite('dust','dust');for(let i=0;i<12;i++)makeSprite('rock'+i,'rock',i);for(const type of Object.keys(phases))makeSprite(type,type)}
function makeSprite(key,type,seed=0){if(spriteCache.has(key))return spriteCache.get(key);const im=document.createElement('canvas');im.width=im.height=96;const c=im.getContext('2d'),r=31;c.translate(48,48);if(type==='dust'){const g=c.createRadialGradient(0,0,0,0,0,22);g.addColorStop(0,'#e3ffdc');g.addColorStop(.24,'#c2fdc7');g.addColorStop(.6,'#80e5ad66');g.addColorStop(1,'#80e5ad00');c.fillStyle=g;c.fillRect(-24,-24,48,48)}else if(type==='rock'){const g=c.createLinearGradient(-r,-r,r,r);g.addColorStop(0,'#b2a796');g.addColorStop(.45,'#766b5c');g.addColorStop(1,'#30303b');c.fillStyle=g;c.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI*2/10,rr=r*(.72+.18*Math.sin(i*12.7+seed));const x=Math.cos(a)*rr,y=Math.sin(a)*rr;if(i===0)c.moveTo(x,y);else c.lineTo(x,y)}c.closePath();c.fill();c.save();c.clip();for(let i=0;i<30;i++){const a=i*2.399+seed,rr=r*Math.sqrt((i+.5)/30)*.8;c.fillStyle=i%3?'#1f1b1c35':'#d7c7ad40';c.beginPath();c.ellipse(Math.cos(a)*rr,Math.sin(a)*rr,2+(i%5),1+(i%3),a,0,Math.PI*2);c.fill()}c.restore()}else{const col=(phases[type]?.color||[.7,.75,1]).map(v=>Math.round(v*255));const halo=c.createRadialGradient(0,0,0,0,0,46);halo.addColorStop(0,'rgba('+col.join(',')+',.48)');halo.addColorStop(1,'rgba('+col.join(',')+',0)');c.fillStyle=halo;c.fillRect(-48,-48,96,96);const g=c.createRadialGradient(-r*.22,-r*.25,0,0,0,r);g.addColorStop(0,type==='black'?'#020309':'#fff3d4');g.addColorStop(.55,'rgb('+col.join(',')+')');g.addColorStop(1,'#111a30');c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill()}spriteCache.set(key,im);return im}
function drawDust(){const img=makeSprite('dust','dust');for(const d of dust){const p=project(d.x,d.z),r=Math.max(2,p.scale*.22);if(p.y+r<0||p.y-r>canvas.clientHeight||p.x+r<0||p.x-r>canvas.clientWidth)continue;ctx.drawImage(img,p.x-r*2,p.y-r*2,r*4,r*4)}}
function drawExtraHazards(t){const list=frameHazards.slice(SHADER_HAZARDS).sort((a,b)=>a.z-b.z);for(const h of list){const p=project(h.x,h.z),r=h.r*p.scale;if(r<.4)continue;const type=h.black?'black':h.star?h.type||'massive':'rock',variant=Math.floor(h.seed)%12,img=makeSprite(type==='rock'?'rock'+variant:type,type,variant);ctx.save();ctx.translate(p.x,p.y);if(type==='rock')ctx.rotate(h.seed+elapsed*.07);const size=r*96/31;ctx.drawImage(img,-size/2,-size/2,size,size);ctx.restore()}}

function drawMatterBlocks(t){for(const b of blocks){const p=project(b.x,b.z),r=Math.max(4,p.scale*.52);if(p.y+r<0||p.y-r>canvas.clientHeight)continue;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(b.seed+elapsed*.65);ctx.shadowColor='#a4ffe2';ctx.shadowBlur=0;ctx.fillStyle='#a5ffd7';ctx.beginPath();ctx.moveTo(0,-r*1.25);ctx.lineTo(r*.9,-r*.2);ctx.lineTo(r*.65,r*.9);ctx.lineTo(-r*.65,r*.9);ctx.lineTo(-r*.9,-r*.2);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#4dbda9';ctx.beginPath();ctx.moveTo(0,-r*1.25);ctx.lineTo(r*.9,-r*.2);ctx.lineTo(0,r*.3);ctx.lineTo(-r*.9,-r*.2);ctx.closePath();ctx.fill();ctx.strokeStyle='#e3fff3';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,-r*1.25);ctx.lineTo(0,r*.3);ctx.lineTo(r*.65,r*.9);ctx.stroke();ctx.restore()}}
function horizonThreats(){if(!rank('insight')||state!=='playing')return [];const w=canvas.clientWidth;return hazards.filter(h=>!h.dead&&threatening(h)&&h.z> -132-10*rank('insight')).map(h=>{const p=project(h.x,h.z);return {h,x:Math.max(9,Math.min(w-9,p.x)),outside:p.y+hazardRadius(h)*p.scale<0}}).filter(o=>o.outside).sort((a,b)=>a.x-b.x)}
function updateHorizon(){const root=$('horizon'),items=horizonThreats(),w=canvas.clientWidth;const existing=new Map([...root.children].map(el=>[Number(el.dataset.id),el]));const spacing=Math.min(15,Math.max(4,(w-20)/Math.max(1,items.length)));let x=9-spacing;for(const o of items){o.x=Math.max(o.x,x+spacing);x=o.x}if(items.length&&items.at(-1).x>w-9){let max=w-9;for(let i=items.length-1;i>=0;i--){items[i].x=Math.min(items[i].x,max);max=items[i].x-spacing}}for(const o of items){let el=existing.get(o.h.id);if(!el){el=document.createElement('span');el.className='horizon-arrow';el.dataset.id=o.h.id;root.append(el)}el.style.left=o.x+'px';el.dataset.kind=o.h.black?'black':o.h.star?'star':'rock';el.title=phases[o.h.type]?.name||'Asteroide';existing.delete(o.h.id)}for(const el of existing.values())el.remove()}
function drawGravityObstacles(t){for(const h of hazards){if(h.dead||(!h.black&&!h.star))continue;const p=project(h.x,h.z),r=hazardRadius(h)*p.scale;if(p.x+r*3<0||p.x-r*3>canvas.clientWidth||p.y+r*3<0||p.y-r*3>canvas.clientHeight)continue;ctx.save();if(h.black){ctx.fillStyle='#020309';ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#ffba75';ctx.shadowColor='#ff9550';ctx.shadowBlur=0;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(p.x,p.y,r*1.9,r*.55,-.32,0,Math.PI*2);ctx.stroke();ctx.shadowBlur=0}else if(['cloud','nebula','supernova','proto'].includes(h.type)){const col=(phases[h.type].color).map(v=>Math.round(v*255)).join(',');ctx.strokeStyle='rgba('+col+',.52)';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(p.x,p.y,r*1.55,r*.62,-.28,0,Math.PI*2);ctx.stroke()}else if(h.type==='neutron'){ctx.strokeStyle='rgba(155,205,255,.7)';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(p.x-r*1.5,p.y+r);ctx.lineTo(p.x+r*1.5,p.y-r);ctx.stroke()}const field=gravityField(h);if(field){ctx.strokeStyle=h.black?'rgba(255,172,111,.36)':'rgba(170,196,255,.30)';ctx.lineWidth=1;ctx.beginPath();for(let i=0;i<=24;i++){const a=i*Math.PI*2/24,q=project(h.x+Math.cos(a)*field,h.z+Math.sin(a)*field);if(i===0)ctx.moveTo(q.x,q.y);else ctx.lineTo(q.x,q.y)}ctx.stroke()}ctx.restore()}}
function drawHazardWarnings(t){if(state!=='playing')return;for(const h of hazards){if(h.dead||!h.danger)continue;const p=project(h.x,h.z),r=Math.max(9,hazardRadius(h)*p.scale+4);if(p.x+r<0||p.x-r>canvas.clientWidth||p.y+r<0||p.y-r>canvas.clientHeight)continue;ctx.save();ctx.globalAlpha=matchMedia('(prefers-reduced-motion: reduce)').matches?.85:.55+.4*Math.sin(t*.008)**2;ctx.strokeStyle='#ff4747';ctx.shadowColor='#ff2525';ctx.shadowBlur=0;ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.stroke();ctx.restore()}}
function drawPhaseEffects(t){if(!['playing','intro','choosing','paused'].includes(state))return;const p=project(player.x,player.z),r=radius()*p.scale;ctx.save();if(shield){ctx.strokeStyle='rgba(194,253,199,.65)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(p.x,p.y,r+6+Math.sin(t*.004),0,Math.PI*2);ctx.stroke()}const colors={cloud:'255,157,94',nebula:'90,220,235',supernova:'200,165,255',black:'255,186,100'};for(const id of Object.keys(colors)){const a=phaseEffects[id]||0;if(a<.005)continue;const rr=Math.max(5,r*1.65);ctx.strokeStyle='rgba('+colors[id]+','+(.60*a)+')';ctx.shadowColor='rgba('+colors[id]+','+(.5*a)+')';ctx.shadowBlur=7*a;ctx.lineWidth=id==='black'?2:1.1;ctx.beginPath();ctx.ellipse(p.x,p.y,rr,rr*(id==='black'?.43:.7),-.28,0,Math.PI*2);ctx.stroke();if(id==='black'){ctx.fillStyle='rgba(2,4,11,'+a+')';ctx.beginPath();ctx.arc(p.x,p.y,Math.max(2,r*.94),0,Math.PI*2);ctx.fill()}}ctx.restore()}

function drawExplosion(){if(state!=='dying')return;const w=canvas.clientWidth,h=canvas.clientHeight,depth=42*.777+(34-player.z)*.629,up=-42*.629+(34-player.z)*.777,x=w/2+player.x/depth/.62*h/2,y=h/2-up/depth/.62*h/2,t=deathAge;ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.max(0,1-t/1.05);ctx.strokeStyle='#ffbb78';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,10+t*150,0,Math.PI*2);ctx.stroke();for(let i=0;i<36;i++){const a=i*2.39996,r=t*(65+(i%7)*21),px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;ctx.fillStyle=i%3?'#ffdca4':'#c2fdc7';ctx.beginPath();ctx.arc(px,py,Math.max(.5,4*(1-t)),0,Math.PI*2);ctx.fill()}ctx.restore()}

// Populate the lightweight 2D cache before the first animation callback.
warmSprites();
