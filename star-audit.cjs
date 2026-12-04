const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const server=http.createServer((req,res)=>{let file=path.join(__dirname,'dist',decodeURIComponent(req.url.split('?')[0]));if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');try{res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHANNEL?{channel:process.env.PLAYWRIGHT_CHANNEL}:{})});try{for(const width of (process.env.STAR_WIDTHS||'1440,1024,768,600,390,320').split(',').map(Number)){const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'no-preference'});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route(/https:\/\//,r=>r.abort());await page.addInitScript(()=>{try{sessionStorage.setItem('twiice-night','true')}catch{}});const base=`http://127.0.0.1:${server.address().port}/`;const ids=new Set();
await page.goto(base+'wonder/');assert.equal(new URL(page.url()).pathname,'/wonder/');
for(const id of ['astrocane','engineering-2k','coreve','twiice','the-coffin','bib','spille-personalizzate','carte-da-gioco']){
 await page.goto(base+'progetto.html?id='+id);
 assert.equal(await page.locator('.site-star,#counter').count(),0);
}
for(const url of ['index.html','progetti.html']){await page.goto(base+url);await page.waitForTimeout(200);if(url==='index.html')assert.equal(await page.locator('#universo h2 button[data-star-id="6"]').count(),1);const buttons=page.locator('.site-star');
assert.equal(await buttons.count(),url==='index.html'?6:2);
for(let i=0;i<await buttons.count();i++){const b=buttons.nth(i);const id=Number(await b.getAttribute('data-star-id'));assert(!ids.has(id));ids.add(id);await b.scrollIntoViewIfNeeded();await page.waitForTimeout(350);await b.scrollIntoViewIfNeeded();await page.waitForTimeout(350);assert(await b.isVisible(),`hidden ${id} at ${width}`);const box=await b.boundingBox();assert(box.width>=44&&box.height>=44);assert(box.x>=0&&box.x+box.width<=width,`clipped ${id}`);const overlaps=await b.evaluate(el=>{const a=el.getBoundingClientRect();return [...document.querySelectorAll('img,video,iframe,button,a,input,textarea,select,summary,h1,h2,h3,p,label,legend,figcaption,.detail-tags')].filter(other=>{if(other===el||other.contains(el)||other.closest('.site-star,.backdrop,dialog'))return false;const style=getComputedStyle(other),r=other.getBoundingClientRect();if(style.visibility!=='visible'||style.opacity==='0'||!r.width||!r.height||!other.checkVisibility())return false;return a.left<r.right&&a.right>r.left&&a.top<r.bottom&&a.bottom>r.top}).map(other=>other.tagName+'.'+other.className)});assert.deepEqual(overlaps,[],`content overlap for ${id} at ${width}`);const hit=await b.evaluate(el=>{const r=el.getBoundingClientRect();return [[.5,.5],[.12,.12],[.88,.88]].every(([x,y])=>el.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height*y)))});if(!hit)console.log(await b.evaluate(el=>{const r=el.getBoundingClientRect();return {rect:r.toJSON(),hits:[[.5,.5],[.12,.12],[.88,.88]].map(([x,y])=>document.elementFromPoint(r.x+r.width*x,r.y+r.height*y)?.outerHTML.slice(0,350))}}));assert(hit,`overlay intercepts ${id} at ${width}`);await b.click({position:{x:5,y:5}});await page.waitForFunction(n=>window.TwiiceStars.read().length===n,ids.size);await page.waitForFunction(n=>document.querySelector('#count').textContent===String(n),ids.size);assert(await b.isDisabled());}console.log('PASS',width,url,'collected',ids.size);}
assert.equal(ids.size,8);
assert(await page.locator('.secret-level-dialog').isVisible());
assert.equal(await page.locator('#count').textContent(),'8');
assert.equal(await page.locator('.tw-caption,.tw-finish,.secret-enter').count(),0);
const overlap=await page.locator('.tw-header').evaluate(el=>{const a=el.querySelector('.tw-mark').getBoundingClientRect(),b=el.querySelector('.tw-controls').getBoundingClientRect();return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top});
assert(!overlap,'cinematic controls overlap at '+width);
if(width!==768)await page.locator('.tw-skip').click();
await page.waitForFunction(()=>{const scene=document.querySelector('.tw-scene');const alpha=Number(scene?.style.opacity);return alpha>0&&alpha<1&&!!document.querySelector('.tw-game')?.contentDocument?.querySelector('#start')},{},{timeout:15000});
await page.waitForURL('**/little-star/',{timeout:15000});
assert(await page.locator('.tw-game-active').isVisible());
assert(await page.frameLocator('.tw-game').locator('#start').isVisible());
assert(await page.locator('.tw-scene').isHidden());
await page.goto(base+'progetti.html');assert.equal(await page.locator('#count').textContent(),'8');assert.equal(await page.locator('.secret-level-dialog').count(),0);
assert(await page.locator('.wonder-replay-link').isVisible());await page.locator('.wonder-found').click();await page.waitForURL('**/little-star/');
assert.deepEqual(errors,[]);console.log('PASS',width,'8/8, no captions or intermediate screen, direct entry, persistence');
await context.close();}}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
