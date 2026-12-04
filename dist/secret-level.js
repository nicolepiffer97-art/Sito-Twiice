/* TWIICE: the eight stars cinematic. */
(()=>{
'use strict';
const key='twiice-little-star-unlocked-v1',game=new URL('wonder/',document.currentScript.src).href;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const seenKey='twiice-wonder-cinematic-seen-v4';
let unlocked=false,dialog=null,previousCount=-1,seen=false;
try{seen=sessionStorage.getItem(seenKey)==='true'}catch{}
function readUnlock(){for(const n of ['localStorage','sessionStorage'])try{unlocked=unlocked||window[n].getItem(key)==='true'}catch{}}
readUnlock();
const shortcut=document.createElement('a');shortcut.className='wonder-found';shortcut.href=game;shortcut.textContent='✦ WONDER FOUND';shortcut.hidden=!unlocked;shortcut.setAttribute('aria-label','Wonder Found: gioca a Little Star');document.body.append(shortcut);
const replayLink=document.createElement('button');replayLink.type='button';replayLink.className='wonder-replay-link';replayLink.textContent='↻ Rivivi la magia';replayLink.hidden=true;document.body.append(replayLink);replayLink.addEventListener('click',()=>reveal(true));
function remember(){unlocked=true;shortcut.hidden=false;for(const n of ['localStorage','sessionStorage'])try{window[n].setItem(key,'true')}catch{}}
const style=document.createElement('style');style.textContent='.wonder-replay-link{position:fixed;left:3%;bottom:calc(max(20px,env(safe-area-inset-bottom)) + 48px);z-index:50;padding:8px 13px;border:1px solid #c2fdc755;border-radius:30px;background:#10205aeb;color:#c2fdc7;font:11px Arial,sans-serif;cursor:pointer}.wonder-replay-link[hidden]{display:none!important}@media(max-width:600px){.wonder-replay-link{left:14px;bottom:calc(max(14px,env(safe-area-inset-bottom)) + 44px)}}.secret-level-dialog.tw-cinema{width:100%;height:100dvh;max-width:none;max-height:none;inset:0;background:#050b23;color:#fff4d6;overflow:hidden}.tw-cinema canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.tw-cinema .tw-vignette{position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 35%,#03081977 100%);pointer-events:none}.tw-cinema .tw-mark{position:absolute;top:30px;left:50%;transform:translateX(-50%);font:500 10px/1.5 Arial,sans-serif;letter-spacing:5px;color:#fff4d6b3;white-space:nowrap}.tw-cinema .tw-caption{position:absolute;left:8%;right:8%;bottom:13%;text-align:center;pointer-events:none;font:italic 400 clamp(15px,2.1vw,22px)/1.45 Georgia,serif;color:#f3e6c9;letter-spacing:.2px;text-shadow:0 0 10px rgba(230,187,118,.18);opacity:0;transition:none}.tw-cinema .tw-controls{position:absolute;z-index:5;right:20px;top:20px;display:flex;gap:8px}.tw-cinema .tw-controls .secret-close{position:static;width:auto;height:auto;z-index:auto}.tw-cinema .tw-controls button,.tw-cinema .tw-replay{font:400 11px/1.4 Arial,sans-serif;color:#f9edce;background:rgba(7,17,42,.46);border:1px solid rgba(255,244,214,.16);border-radius:30px;padding:10px 15px;cursor:pointer;backdrop-filter:blur(10px)}.tw-cinema .tw-finish{position:absolute;inset:0;display:grid;place-content:center;text-align:center;padding:24px;opacity:0;visibility:hidden;transform:translateY(12px);transition:opacity 1.4s,transform 1.4s;pointer-events:none}.tw-cinema.tw-ready .tw-finish{opacity:1;visibility:visible;transform:none;pointer-events:auto}.tw-cinema.tw-revealing .tw-finish{visibility:visible;pointer-events:none;transition:none}.tw-cinema[open]{animation:tw-cinema-in .65s ease both}.tw-cinema[open]::backdrop{animation:tw-cinema-in .65s ease both}.tw-cinema.tw-departing::after{content:"";position:absolute;inset:0;background:#080f24;z-index:10;animation:tw-cinema-in .55s ease both;pointer-events:auto}@keyframes tw-cinema-in{from{opacity:0}to{opacity:1}}.tw-cinema .tw-eyebrow{font:500 10px/1.5 Arial,sans-serif;letter-spacing:4px;color:#e5ca87;margin:0 0 20px}.tw-cinema .tw-finish h2{position:static!important;inset:auto!important;margin:0!important;font:400 clamp(42px,8vw,95px)/1.05 Georgia,serif!important;letter-spacing:-.045em!important;color:#fff7e2!important;text-shadow:0 0 50px #e9c99166;opacity:1!important;transform:none!important}.tw-cinema .tw-finish h2 em{font-weight:400;color:#f5d992}.tw-cinema .tw-finish p:not(.tw-eyebrow){font:400 14px/1.7 Arial,sans-serif;color:#f6e8cd;margin:25px 0 30px}.tw-cinema .tw-enter{opacity:1;visibility:visible;transform:none;display:inline-block;justify-self:center;padding:16px 27px;background:#f7e0a0;color:#101c43!important;border-radius:40px;text-decoration:none;font:600 13px/1.3 Arial,sans-serif;box-shadow:0 0 36px #f4d68c55}.tw-cinema .tw-replay{justify-self:center;margin-top:18px}.tw-cinema button:focus-visible,.tw-cinema a:focus-visible{outline:2px solid #f7e0a0;outline-offset:4px}@media(max-width:600px){.tw-cinema .tw-mark{top:75px}.tw-cinema .tw-caption{bottom:17%}.tw-cinema .tw-controls{right:12px;top:14px}.tw-cinema .tw-finish h2{font-size:clamp(38px,11vw,76px)!important}}@media(prefers-reduced-motion:reduce){.tw-cinema *{transition:none!important;animation:none!important}.tw-cinema[open]::backdrop{animation:none!important}}';document.head.append(style);
function reveal(forceMotion=false){
 if(dialog)return;
 const previousFocus=document.activeElement;
 const d=dialog=document.createElement('dialog');d.className='secret-level-dialog tw-cinema';d.setAttribute('aria-label','Wonder Found: il viaggio delle otto stelle');
 d.innerHTML='<canvas aria-hidden="true"></canvas><div class="tw-vignette"></div><div class="tw-mark">T W I I C E</div><div class="tw-controls"><button type="button" class="tw-sound" aria-pressed="false">♪ Audio off</button><button type="button" class="tw-skip">Salta</button><button type="button" class="tw-exit secret-close" aria-label="Chiudi animazione">×</button></div><div class="tw-caption" aria-hidden="true"></div><div class="tw-finish" inert><p class="tw-eyebrow">8 / 8 · WONDER FOUND</p><h2>Every great thing<br>starts <em>small.</em></h2><p>Hai trovato tutte le stelle.<br>Ora scopri ciò che hai reso possibile.</p><a class="tw-enter secret-enter" href="'+game+'">Entra in Little Star ↗</a><button type="button" class="tw-replay">Rivivi la magia</button></div>';
 document.body.append(d);try{d.showModal()}catch(error){d.remove();dialog=null;console.error('Wonder dialog:',error);return}document.body.classList.add('secret-is-open');remember();replayLink.hidden=false;
 const c=d.querySelector('canvas'),ctx=c.getContext('2d'),caption=d.querySelector('.tw-caption'),finish=d.querySelector('.tw-finish'),skip=d.querySelector('.tw-skip'),sound=d.querySelector('.tw-sound');
 let w=1,h=1,raf=0,start=0,done=false,lastCaption='',audio=null,master=null,isSound=false;
 const duration=8.4,TAU=Math.PI*2;
 let seed=8127;
 function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
 const stars=Array.from({length:170},()=>({x:rnd(),y:rnd(),s:.18+rnd()*.85,a:.10+rnd()*.32,p:rnd()*TAU}));
 const dust=Array.from({length:120},()=>({a:rnd()*TAU,r:rnd(),v:.45+rnd(),p:rnd(),s:.35+rnd()*1.0}));
 const warp=Array.from({length:180},()=>({x:(rnd()-.5)*2,y:(rnd()-.5)*2,z:.12+rnd()*1.6,s:.25+rnd()*.65,p:rnd()}));
 // Exactly eight collected stars form a constellation.
 const nodes=Array.from({length:8},(_,i)=>[Math.cos(i*TAU/8-Math.PI/2)*.40,Math.sin(i*TAU/8-Math.PI/2)*.40]);
 const origins=[[-.42,-.34],[.39,-.31],[.46,.17],[.31,.45],[-.40,.38],[-.46,.03],[.04,-.43],[.08,.48]];
 // The eight sparks orbit, then merge into one complete five-point star.
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
 function resize(){w=Math.max(1,c.clientWidth);h=Math.max(1,c.clientHeight);const D=Math.min(1.75,devicePixelRatio||1);c.width=Math.round(w*D);c.height=Math.round(h*D);if(ctx){ctx.setTransform(D,0,0,D,0,0);if(done)draw(duration)}}
 function glow(x,y,r,alpha,colour='255,220,147'){if(alpha<=0||r<=0)return;const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+colour+','+alpha+')');g.addColorStop(.24,'rgba('+colour+','+(alpha*.35)+')');g.addColorStop(1,'rgba('+colour+',0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
 function flare(x,y,r,a){if(a<=0)return;glow(x,y,r*5,a*.62);ctx.save();ctx.translate(x,y);ctx.globalAlpha=a;ctx.fillStyle='#fff4cc';ctx.beginPath();ctx.moveTo(0,-r*2.7);ctx.quadraticCurveTo(r*.17,-r*.17,r*2.1,0);ctx.quadraticCurveTo(r*.17,r*.17,0,r*2.7);ctx.quadraticCurveTo(-r*.17,r*.17,-r*2.1,0);ctx.quadraticCurveTo(-r*.17,-r*.17,0,-r*2.7);ctx.fill();ctx.restore()}
 function drawStarShape(x,y,r,a){if(a<=0)return;ctx.save();ctx.translate(x,y);ctx.globalAlpha=a;ctx.beginPath();for(let i=0;i<10;i++){const ang=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.46:r,px=Math.cos(ang)*rr,py=Math.sin(ang)*rr;if(!i)ctx.moveTo(px,py);else ctx.lineTo(px,py)}ctx.closePath();ctx.fillStyle='#fff8ec';ctx.shadowColor='#fff3d6';ctx.shadowBlur=r*1.6;ctx.fill();ctx.shadowBlur=0;ctx.restore()}
 function nebula(x,y,rx,ry,col,a){ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba('+col+','+a+')');g.addColorStop(1,'rgba('+col+',0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()}
 function draw(t){
 if(!ctx)return;
 const cx=w*.5,cy=h*.46,m=Math.min(w,h),scale=m*.50,ending=ease((t-6.2)/1.5);
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle='#050b23';ctx.fillRect(0,0,w,h);
 nebula(cx,cy,w*.63,h*.61,'23,64,126',.64);nebula(w*.22,h*.77,w*.5,h*.36,'30,86,125',.22);nebula(w*.83,h*.14,w*.45,h*.50,'66,49,117',.21);
 for(const s of stars){const x=((s.x+t*.0006)%1)*w,y=s.y*h,tw=.72+.28*Math.sin(t*1.7+s.p);ctx.fillStyle='rgba(220,232,255,'+(s.a*tw*(1-ending*.42))+')';ctx.beginPath();ctx.arc(x,y,s.s,0,TAU);ctx.fill()}
 if(t<7.6){
 const dissolve=1-ease((t-2.95)/.85);
 const posAt=(i,u,at=t)=>{const a=i*TAU/8-Math.PI/2+ease((at-.8)/2.5)*Math.PI*1.25,rr=.40*scale*(1-ease((at-1.85)/1.4));return [cx+mix(origins[i][0]*w,Math.cos(a)*rr,u)+Math.sin(u*Math.PI)*Math.cos(i*2.4)*m*.16,cy+mix(origins[i][1]*h,Math.sin(a)*rr,u)+Math.sin(u*Math.PI)*Math.sin(i*2.4)*m*.12]};
 const pos=nodes.map((p,i)=>posAt(i,ease((t-.18-i*.055)/1.75)));
 ctx.globalCompositeOperation='lighter';
 for(let i=0;i<pos.length;i++){
 const [x,y]=pos[i],u=ease((t-.18-i*.055)/1.75),a=ease(t*2)*dissolve;
 for(let j=1;j<=16;j++){const at=Math.max(0,t-j*.024),v=ease((at-.18-i*.055)/1.75),[xx,yy]=posAt(i,v,at);ctx.fillStyle='rgba(255,215,140,'+(a*(1-j/17)*.58)+')';ctx.beginPath();ctx.arc(xx,yy,.85*(1-j/18),0,TAU);ctx.fill()}
 drawStarShape(x,y,3.0+Math.sin(t*2+i)*.12,a*.95);
 }

 // A complete, independently drawn five-point star is born from the eight lights.
 const born=ease((t-2.65)/1.0),starFade=born*(1-ease((t-4.5)/1.0));
 if(starFade>0){const r=m*(.022+.070*born);glow(cx,cy,r*2.1,starFade*.35);ctx.save();ctx.translate(cx,cy);ctx.rotate((1-born)*.18);ctx.beginPath();for(let j=0;j<10;j++){const a=-Math.PI/2+j*Math.PI/5,rr=j%2?r*.43:r,x=Math.cos(a)*rr,y=Math.sin(a)*rr;if(!j)ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.closePath();const g=ctx.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,'rgba(255,251,240,'+starFade+')');g.addColorStop(1,'rgba(245,214,156,'+(starFade*.82)+')');ctx.fillStyle=g;ctx.shadowColor='#ffe2a0';ctx.shadowBlur=10;ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='rgba(255,248,213,'+(starFade*.8)+')';ctx.lineWidth=.75;ctx.stroke();ctx.restore()}

 const portal=ease((t-3.4)/1.0),warpFade=1-ease((t-5.6)/1.2);
 if(portal>0){const r=m*(.045+.22*portal+.36*ease((t-4.5)/1.45));glow(cx,cy,r*1.9,portal*.43*warpFade,'101,159,230');for(let k=0;k<3;k++){ctx.beginPath();ctx.ellipse(cx,cy,r*(1+k*.11),r*(.85+k*.1),-.17,0,TAU);ctx.strokeStyle='rgba(255,218,148,'+(portal*warpFade*(.32-k*.08))+')';ctx.lineWidth=1+k*.5;ctx.stroke()}
 for(const p of dust){const a=p.a+t*p.v*.43,rr=r*(.66+p.r*.65);const x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr*.88;ctx.fillStyle='rgba(255,226,169,'+(portal*warpFade*(.16+p.p*.5))+')';ctx.beginPath();ctx.arc(x,y,p.s*.65,0,TAU);ctx.fill()}}
 const travel=ease((t-4.15)/1.15)*(1-ease((t-6.45)/1.15));
 if(travel>0){const q=Math.max(0,t-4.15),speed=.28*q*q;for(const p of warp){const z=((p.z-speed)%1.6+1.6)%1.6+.045,z2=z+.10+.13*travel;const focal=m*.48,x=cx+p.x*focal/z,y=cy+p.y*focal/z,x2=cx+p.x*focal/z2,y2=cy+p.y*focal/z2;if(x<-100||x>w+100||y<-100||y>h+100)continue;ctx.beginPath();ctx.moveTo(x2,y2);ctx.lineTo(x,y);ctx.strokeStyle='rgba('+(p.p>.64?'255,221,152':'169,213,255')+','+(travel*.66*(1-z/1.7)*ease((z-.045)/.14)*ease((1.645-z)/.20))+')';ctx.lineWidth=p.s*1.5;ctx.stroke()}}
 ctx.globalCompositeOperation='source-over';
 }
 if(ending>0){nebula(cx,cy,w*.46,h*.48,'42,93,155',ending*.35);const y=h*.18;glow(cx,y,m*.13,ending*.4);flare(cx,y,5.5,ending);for(let i=0;i<100;i++){const p=dust[i],a=p.a+t*.018,r=m*(.25+p.r*.45);ctx.fillStyle='rgba(255,222,155,'+(ending*.35*p.p)+')';ctx.beginPath();ctx.arc(cx+Math.cos(a)*r,cy+Math.sin(a)*r*.8,p.s*.55,0,TAU);ctx.fill()}}
 }
 function clearAudio(){if(master&&audio){try{master.gain.cancelScheduledValues(audio.currentTime);master.gain.setTargetAtTime(0,audio.currentTime,.08)}catch{}}}
 function playMusic(offset){if(!audio||!isSound)return;clearAudio();master=audio.createGain();master.gain.value=.18;master.connect(audio.destination);const melody=[[0,60],[.45,67],[.9,72],[1.4,74],[1.9,76],[2.4,79],[2.9,77],[3.4,81],[3.85,84],[4.3,79],[4.9,86],[5.5,84],[6.2,79],[6.7,72],[7.05,76],[7.4,79],[7.75,84]];
 for(const [at,n] of melody){if(at<offset)continue;const s=audio.currentTime+at-offset,o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=440*2**((n-69)/12);g.gain.setValueAtTime(0,s);g.gain.linearRampToValueAtTime(.22,s+.055);g.gain.exponentialRampToValueAtTime(.001,s+1.7);o.connect(g);g.connect(master);o.start(s);o.stop(s+1.8)}}
 function setCaption(t){
 const lines=[[.35,1.95,'Some things are waiting to be found.'],[1.95,3.75,'Together, they become something more.'],[3.75,5.45,'And then... everything changes.']];
 const line=lines.find(([a,b])=>t>=a&&t<b);
 const text=line?line[2]:'';
 if(text!==lastCaption){lastCaption=text;caption.textContent=text}
 caption.style.opacity=line?String(ease((t-line[0])/.35)*(1-ease((t-line[1]+.35)/.35))):'0';
 const f=ease((t-5.95)/1.65);if(f>0){d.classList.add('tw-revealing');finish.style.opacity=String(f);finish.style.transform='translateY('+((1-f)*12)+'px)'}
 }
 function complete(){cancelAnimationFrame(raf);raf=0;done=true;draw(duration);caption.style.opacity='0';d.classList.remove('tw-revealing');d.classList.add('tw-ready');finish.style.opacity='';finish.style.transform='';finish.inert=false;skip.hidden=true;d.querySelector('.tw-enter').focus({preventScroll:true})}
 function tick(now){const t=(now-start)/1000;if(t>=duration){complete();return}draw(t);setCaption(t);raf=requestAnimationFrame(tick)}
 function replay(){cancelAnimationFrame(raf);done=false;d.classList.remove('tw-ready','tw-revealing');finish.style.opacity='';finish.style.transform='';finish.inert=true;skip.hidden=false;lastCaption='';caption.textContent='';caption.style.opacity='0';start=performance.now();if((reduced.matches&&!forceMotion)||!ctx){complete();return}if(isSound)playMusic(0);raf=requestAnimationFrame(tick)}
 sound.addEventListener('click',async()=>{if(isSound){isSound=false;clearAudio();sound.textContent='♪ Audio off';sound.setAttribute('aria-pressed','false');return}try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();await audio.resume();if(!d.isConnected)return;isSound=true;sound.textContent='♪ Audio on';sound.setAttribute('aria-pressed','true');if(!done)playMusic((performance.now()-start)/1000)}catch{sound.textContent='Audio non disponibile';sound.disabled=true}});
 let departing=false,departureTimer=0;d.querySelector('.tw-enter').addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||reduced.matches)return;e.preventDefault();if(departing)return;departing=true;clearAudio();d.classList.add('tw-departing');departureTimer=setTimeout(()=>location.assign(game),550)});
 skip.addEventListener('click',()=>{clearAudio();complete()});d.querySelector('.tw-replay').addEventListener('click',()=>{forceMotion=true;replay()});d.querySelector('.tw-exit').addEventListener('click',()=>d.close());
 const motionChanged=()=>{if(reduced.matches&&!done){clearAudio();complete()}};
 addEventListener('resize',resize);reduced.addEventListener('change',motionChanged);
 function cleanup(){clearTimeout(departureTimer);cancelAnimationFrame(raf);clearAudio();if(audio)audio.close().catch(()=>{});removeEventListener('resize',resize);reduced.removeEventListener('change',motionChanged);document.body.classList.remove('secret-is-open');d.remove();dialog=null;previousFocus?.focus?.()}
 d.addEventListener('close',cleanup,{once:true});resize();replay();
}
function progress(count){
 if(!Number.isInteger(count)||count<0||count>8)return;
 const justCompleted=previousCount>=0&&previousCount<8&&count===8;
 previousCount=count;
 if(count<8){seen=false;try{sessionStorage.removeItem(seenKey)}catch{}}
 replayLink.hidden=!unlocked&&count!==8;
 if(count===8&&(justCompleted||!seen)&&!dialog){
  reveal();
  if(dialog){seen=true;try{sessionStorage.setItem(seenKey,'true')}catch{}}
 }
}
document.addEventListener('twiice:stars-progress',e=>progress(e.detail.count));
progress(window.TwiiceStars?.read().length??0);
addEventListener('pageshow',()=>{if(!dialog){readUnlock();shortcut.hidden=!unlocked;replayLink.hidden=!unlocked&&previousCount!==8}});
addEventListener('pagehide',()=>{if(dialog)dialog.close()});
})();