const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const server=http.createServer((req,res)=>{let file=path.join(__dirname,'dist',decodeURIComponent(req.url.split('?')[0]));if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,'index.html');try{res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));}catch{res.writeHead(404).end();}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});const base='http://127.0.0.1:'+server.address().port+'/';try{
 for(const width of [1440,768,390,320]){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});const page=await context.newPage();const errors=[];const missing=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base))missing.push(r.url())});await page.route(/^https:\/\//,r=>r.abort());
  await page.goto(base+'index.html');await page.locator('.universe-door').first().waitFor();
  assert.equal(await page.locator('.universe-door').count(),3);
  assert.equal(await page.locator('#reveal h1 svg.hero-logo').count(),1);
  assert.equal(await page.locator('#sky .backdrop img').getAttribute('fetchpriority'),'high');
  assert.equal(await page.locator('#sky .backdrop img').getAttribute('src'),'assets/sky-clear-3840.webp');
  assert.equal(await page.locator('#sky .backdrop img').getAttribute('srcset'),null);
  assert.equal(await page.locator('.universe-door img[loading="lazy"]').count(),3);
  assert.equal(await page.locator('.people-portrait img[loading="lazy"]').count(),2);
  assert(await page.locator('#sky .backdrop img').evaluate(async img=>{await img.decode();return img.naturalWidth>0}));

  assert.equal(await page.locator('.nav-contact .twiice-arrow path').getAttribute('d'),'M5 19 19 5M5 5h14v14');
  assert.equal(await page.locator('.door-arrow .twiice-arrow').count(),3);
  assert.equal(await page.locator('.feature-open .twiice-arrow').count(),1);
  assert.equal(await page.locator('#highlight-thumbnails button').count(),4);
  assert.equal(await page.getByText('Astrocane',{exact:true}).count(),0);
  assert.equal(await page.getByText('Engineering 2K',{exact:true}).count(),0);
  assert.equal(await page.getByText('CoReVe',{exact:true}).count(),0);
  assert.equal(await page.locator('.people-card').count(),2);
  assert.equal(await page.getByText('Giulia',{exact:true}).count(),0);
  assert(await page.locator('.people-card').first().getByRole('heading',{name:'Nicole'}).isVisible());
  assert(await page.locator('.people-card').last().getByRole('heading',{name:'Raffaele'}).isVisible());
  const checkOverflow=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow at '+width+' '+page.url());
  await checkOverflow();
  await page.locator('#highlight-thumbnails button').last().click();assert.equal(await page.locator('.feature-copy h3').textContent(),'TWIICE');
  await page.locator('#light').click();assert(await page.locator('body').evaluate(el=>el.classList.contains('night')));
  assert.equal(await page.locator('.site-star').count(),6);
  await page.locator('#light').click();
  if(process.env.SCREENSHOTS){await page.locator('#persone').screenshot({path:'qa-people-'+width+'.png'});await page.locator('.universe-doors').screenshot({path:'qa-worlds-'+width+'.png'});await page.locator('#sky').screenshot({path:'qa-hero-'+width+'.png'});}
  await page.goto(base+'progetti.html');await page.locator('.tc-card').first().waitFor();assert.equal(await page.locator('.tc-card-arrow .twiice-arrow').count(),13);assert.equal(await page.locator('.tc-card').count(),13);assert.deepEqual(await page.locator('.tc-world-group').evaluateAll(els=>els.map(e=>e.dataset.group)),['originals','labs','projects']);assert.equal(await page.locator('.tc-world-group[data-group="originals"] .tc-card').count(),3);
  assert.equal(await page.locator('.tc-world-group[data-group="labs"] .tc-card').count(),8);assert.equal(await page.locator('.tc-world-group[data-group="projects"] .tc-card').count(),2);
  await page.locator('#project-grid img').evaluateAll(async imgs=>await Promise.all(imgs.map(async img=>{try{await img.decode()}catch{};if(!img.naturalWidth)throw Error('Missing thumbnail: '+img.src)})));
  await checkOverflow();
  if(process.env.SCREENSHOTS){await page.locator('.tc-page').screenshot({path:'qa-catalog-'+width+'.png'});}
  // The actual homepage-to-portfolio path must not leave a hidden competence filter.
  await page.goto(base+'index.html');
  await page.locator('.world-brand a').click();
  await page.locator('.tc-card').first().waitFor();
  assert.equal(await page.locator('.tc-card').count(),3);
  assert.equal(await page.locator('#tc-category').inputValue(),'brand');
  assert.equal(new URL(page.url()).searchParams.get('category'),'brand');
  assert.deepEqual(await page.locator('.tc-world-group').evaluateAll(els=>els.map(e=>e.dataset.group)),['originals','projects']);
  await checkOverflow();
  await page.locator('[data-world=all]').click();
  assert.equal(await page.locator('.tc-card').count(),13);
  assert.equal(await page.locator('#tc-category').inputValue(),'all');
  assert.equal(new URL(page.url()).searchParams.has('category'),false);
  await page.goto(base+'progetti.html?category=brand');
  await page.locator('[data-world=labs]').click();
  assert.equal(await page.locator('.tc-card').count(),8);
  assert.equal(new URL(page.url()).searchParams.get('world'),'labs');
  assert.equal(new URL(page.url()).searchParams.has('category'),false);
  assert.equal(await page.locator('#tc-category').inputValue(),'all');
  await page.locator('#tc-category').selectOption('web');
  assert.equal(await page.locator('.tc-card').count(),3);
  assert.equal(new URL(page.url()).searchParams.has('world'),false);
  assert.equal(new URL(page.url()).searchParams.get('category'),'web');
  assert.equal(await page.locator('[data-world][aria-pressed=true]').count(),0);
  await page.locator('[data-world=originals]').click();assert.equal(await page.locator('.tc-card').count(),3);
  await page.locator('[data-world=projects]').click();assert.equal(await page.locator('.tc-card').count(),2);
  await page.locator('[data-world=all]').click();assert.equal(await page.locator('.tc-card').count(),13);
  await page.locator('[data-world=labs]').click();
  await page.locator('#tc-search').fill('comfyui');assert.equal(await page.locator('.tc-card').count(),1);
  await page.locator('#tc-search').fill('CoReVe');assert.equal(await page.locator('.tc-card').count(),0);
  await page.locator('#tc-search').fill('Astrocane');assert.equal(await page.locator('.tc-card').count(),0);
  await page.locator('[data-reset]').click();assert.equal(await page.locator('.tc-card').count(),13);
  await page.goto(base+'progetti.html?world=projects');assert.equal(await page.locator('.tc-card').count(),2);
  await page.goto(base+'progetti.html?world=labs&category=brand');assert.equal(await page.locator('.tc-card').count(),8);
  assert.equal(new URL(page.url()).searchParams.has('category'),false);
  await page.locator('[data-clear-filters]').click();assert.equal(await page.locator('.tc-card').count(),13);
  for(const [skill,count] of [['brand',3],['images',10],['web',3],['tools',10]]){await page.locator('#tc-category').selectOption(skill);assert.equal(await page.locator('.tc-card').count(),count);}
  await checkOverflow();
  for(const id of ['astrocane','engineering-2k','coreve']){await page.goto(base+'progetto.html?id='+id);assert(await page.getByRole('heading',{name:'Progetto non trovato.'}).isVisible());}
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);console.log('PASS',width,'home, portfolio, filters, images, removed projects, theme');await context.close();
 }
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
