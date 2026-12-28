/* Test navigateur local ; données fictives, aucune publication extérieure.
   Exécuter avec Playwright et Chromium installés. */
const {chromium}=require('playwright');
const {createServer}=require('node:http');
const {readFile}=require('node:fs/promises');
const {join,extname}=require('node:path');
const assert=require('node:assert/strict');
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.jpg':'image/jpeg'};
const expire=new Date(Date.now()+72*3600000).toISOString();
const id=n=>('00000000-0000-4000-8000-'+String(n).padStart(12,'0'));
const data=Array.from({length:35},(_,i)=>({id:id(i),text:i===0?'Une phrase <img src=x onerror=alert(1)>':('Murmure '+i+' : un moment de calme.'),expiresAt:expire}));
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(url.pathname==='/api/murmures'){
   let payload='';
   for await(const chunk of req)payload+=chunk;
   const body=payload?JSON.parse(payload):{};
   if(req.method==='POST'&&body.text){data.unshift({id:id(100),text:body.text,expiresAt:expire});}
   res.setHeader('content-type','application/json');
   let response={ok:true};
   if(req.method==='GET'){
      if(url.searchParams.get('mode')==='weather')response={weather:'accalmie'};
      else if(url.searchParams.get('mode')==='random')response={murmure:data.find(x=>x.id!==url.searchParams.get('exclude')),now:new Date().toISOString()};
      else if(url.searchParams.get('mode')==='config')response={accepting:true,contact:'contact@example.com'};
      else {const offset=Number(url.searchParams.get('cursor')||0);response={murmures:data.slice(offset,offset+30),cursor:offset+30<data.length?String(offset+30):null,now:new Date().toISOString()};}
   }
   return res.end(JSON.stringify(response));
 }
 let path=url.pathname.slice(1)||'index.html';
 try{const content=await readFile(join(__dirname,'..',path));res.setHeader('content-type',types[extname(path)]||'application/octet-stream');res.end(content);}catch{res.statusCode=404;res.end();}
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined,headless:true,args:['--no-sandbox']});
 try{
  const a=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
  const b=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
  const page=await a.newPage();const desktop=await b.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));desktop.on('pageerror',e=>errors.push(String(e)));
  await page.goto(origin);
  assert.equal(await page.locator('#share').count(),1);
  await page.getByText('Les mots trouvent un endroit où se poser.').waitFor();
  assert.equal(await page.locator('#weather').getAttribute('data-weather'),'accalmie');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:'/tmp/murmures-home-mobile.png'});
  await desktop.goto(origin);
  await desktop.waitForFunction(()=>document.body.dataset.weather==='accalmie');
  assert.equal(await desktop.locator('.sky-clouds').count(),1);
  assert.equal(await desktop.locator('.sky-clouds canvas').count(),2);
  assert.equal(await desktop.locator('.cloud-layer.visible').getAttribute('width'),'192');
  assert.equal(await desktop.locator('.weather-orb').count(),0);
  assert.equal(await desktop.locator('.sky-clouds').evaluate(el=>getComputedStyle(el).animationDuration),'18s');
  await desktop.locator('#motion-toggle').click();
  assert.equal(await desktop.locator('body').getAttribute('data-motion'),'paused');
  assert.equal(await desktop.locator('.sky').evaluate(el=>getComputedStyle(el,'::before').animationPlayState),'paused');
  assert.equal(await page.locator('body').getAttribute('data-motion'),'paused');
  for(const width of [320,390,768,1440]){
    await desktop.setViewportSize({width,height:900});
    assert.ok(await desktop.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  const buttons=await desktop.locator('.home-actions .button').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {width:r.width,x:r.x,y:r.y};}));
  assert.ok(buttons.every(b=>Math.abs(b.width-buttons[0].width)<1&&Math.abs(b.y-buttons[0].y)<1));
  assert.ok(Math.abs((buttons[0].x+buttons[2].x+buttons[2].width)/2-720)<1);
  await desktop.screenshot({path:'/tmp/murmures-home-desktop.png'});
  await page.getByText('Écrire un murmure').click();
  await page.locator('textarea').fill('Ce mot est écrit depuis un autre navigateur.');
  await page.getByRole('button',{name:'Soumettre'}).click();
  await page.getByText('Ton murmure a trouvé sa place, pour trois jours.').waitFor();
  await desktop.goto(origin+'/mur.html');
  await desktop.getByText('Ce mot est écrit depuis un autre navigateur.').waitFor();
  await desktop.waitForFunction(()=>document.body.dataset.weather==='accalmie');
  assert.equal(await desktop.locator('body').getAttribute('data-motion'),'paused');
  const wallSky=await desktop.evaluate(()=>{
    const sky=document.querySelector('.sky'), main=document.querySelector('main');
    return {gradient:getComputedStyle(sky,'::before').backgroundImage,layer:getComputedStyle(sky).zIndex,
      mainLayer:getComputedStyle(main).zIndex,skyOpacity:getComputedStyle(sky).opacity,
      background:getComputedStyle(document.body).backgroundColor,bubble:getComputedStyle(document.querySelector('.murmur')).backgroundColor};
  });
  assert.match(wallSky.gradient,/radial-gradient/);
  assert.equal(await desktop.locator('body').evaluate(el=>getComputedStyle(el).getPropertyValue('--sky-a-source').trim()),'#f2d5cb'); // Accalmie : rose poudré.
  assert.equal(await desktop.locator('#weather').count(),1);
  assert.equal(await desktop.locator('.weather-orb').count(),0);
  assert.ok(Number(wallSky.mainLayer)>Number(wallSky.layer));
  assert.equal(wallSky.skyOpacity,'1');
  assert.equal(wallSky.background,'rgb(255, 255, 255)');
  assert.equal(wallSky.bubble,'rgb(255, 255, 255)');
  assert.equal(await desktop.locator('.murmur').count(),30);
  await desktop.locator('#load-more').click();
  await desktop.getByText('Murmure 34 : un moment de calme.').waitFor();
  assert.equal(await desktop.locator('.murmur').count(),36);
  assert.equal(await desktop.locator('.murmur img[src="x"]').count(),0);
  assert.equal(await desktop.locator('.murmur .murmure-icon').count(),0);
  assert.equal(await desktop.locator('.murmur .murmure-text').first().locator(':scope > *').count(),1);
  await desktop.screenshot({path:'/tmp/murmures-wall-desktop.png'});
  await page.goto(origin+'/mur.html');
  await page.locator('.murmur').first().waitFor();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:'/tmp/murmures-wall-mobile.png'});
  await page.locator('.report').first().click();await page.getByRole('button',{name:'Signaler ce murmure'}).first().waitFor();
  await page.waitForFunction(()=>document.querySelector('.report')?.textContent==='Signalé');
  await page.goto(origin+'/read.html');
  await page.locator('.murmur .message').waitFor();
  const prev=await page.locator('.murmur .message').textContent();
  await page.locator('#another').click();
  await page.waitForFunction(old=>document.querySelector('.murmur .message')?.textContent!==old,prev);
  assert.equal(errors.length,0);
  console.log('OK : mobile, navigation, dépôt, partage des données simulé entre deux contextes, pagination, bulles sans pictogramme, injection HTML, signalement, lecture aléatoire.');
 }finally{await browser.close();server.close();}
})().catch(err=>{console.error(err);server.close();process.exitCode=1;});
