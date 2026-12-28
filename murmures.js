import {installSky} from './sky.js?v=2.1.3';
const recolorSky=installSky();
const $ = id => document.getElementById(id);
let clockOffset=0;
function updateClock(now){ if(now) clockOffset=Date.parse(now)-Date.now(); }
const expired = item => Date.parse(item.expiresAt)<=Date.now()+clockOffset;
async function request(query='',payload) {
  const response=await fetch('/api/murmures'+query,{
    method:payload?'POST':'GET',
    headers:payload?{'Content-Type':'application/json'}:{},
    body:payload?JSON.stringify(payload):undefined,
    cache:'no-store'
  });
  const result=await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(result.error||'Murmures est momentanément indisponible.');
  updateClock(result.now);
  return result;
}
const share=$('share');
if(share) share.addEventListener('click',async()=>{
  const url=new URL('index.html',location.href);
  url.pathname=url.pathname.replace(/index\.html$/,''); url.search='';url.hash='';
  const status=$('share-status');
  try {
    if(navigator.share){await navigator.share({title:'MURMURES',text:'Quelques mots, en silence.',url:url.href});return;}
    await navigator.clipboard.writeText(url.href);
    status.textContent='Lien copié !';
  }catch(e){
    if(e.name==='AbortError')return;
    try{await navigator.clipboard.writeText(url.href);status.textContent='Lien copié !';}
    catch{status.textContent='Le lien à partager : '+url.href;}
  }
});
const form=$('write-form');
let accepting=true;
if(form) request('?mode=config').then(result=>{
  if(result.accepting===false){
    accepting=false;
    $('submit').disabled=true;
    $('write-status').textContent='Les dépôts sont en pause. Tu peux toujours lire les murmures.';
  }
}).catch(()=>{});

if(form) form.addEventListener('submit',async e=>{
  e.preventDefault();
  if(!accepting)return;
  const field=$('murmureInput'),button=$('submit'),status=$('write-status');
  button.disabled=true; status.textContent='Un instant…';
  try {
    await request('',{text:field.value});
    field.value='';status.textContent='Ton murmure a trouvé sa place, pour trois jours.';
  }catch(error){status.textContent=error.message;}
  finally{button.disabled=!accepting;}
});
function card(item) {
  const article=document.createElement('article');
  article.className='murmur';article.dataset.expires=item.expiresAt;article.dataset.id=item.id;
  const line=document.createElement('p');line.className='murmure-text';
  const message=document.createElement('span');message.className='message';
  // Ne jamais injecter les textes anonymes comme HTML.
  message.textContent=item.text;line.append(message);
  const report=document.createElement('button');report.className='report';report.type='button';report.textContent='Signaler';
  report.setAttribute('aria-label','Signaler ce murmure');
  report.addEventListener('click',async()=>{
    report.disabled=true;
    try{await request('',{action:'report',id:item.id});report.textContent='Signalé';}
    catch(error){report.disabled=false;const feedback=document.createElement('p');feedback.textContent=error.message;feedback.className='subtle';feedback.setAttribute('role','status');article.querySelector('.subtle')?.remove();article.append(feedback);}
  });
  article.append(line,report);return article;
}
let cursor=null,more=false,busy=false;
const wall=$('mur'), loadMore=$('load-more');
const seen=new Set();
async function loadWall(reset=false) {
  if(busy)return;
  busy=true;
  const status=$('wall-status');
  loadMore.disabled=true;
  if(reset){cursor=null;seen.clear();wall.replaceChildren();more=false;}
  status.textContent=reset?'Un instant…':'';
  try{
    const page=await request(cursor?'?cursor='+encodeURIComponent(cursor):'');
    for(const item of page.murmures){
      if(seen.has(item.id)||expired(item))continue;
      seen.add(item.id);wall.append(card(item));
    }
    cursor=page.cursor;more=Boolean(cursor);
    loadMore.hidden=!more;status.textContent=wall.childElementCount?'':more?'':'Le mur est encore silencieux.';
  }catch(error){
    status.textContent=error.message;
    loadMore.hidden=false;loadMore.textContent='Réessayer';
  }finally{busy=false;loadMore.disabled=false;if(more)loadMore.textContent='Lire la suite';}
}
if(wall){
  loadMore.addEventListener('click',()=>loadWall(!cursor&&!wall.childElementCount));
  loadWall(true);
}
const reader=$('murmureAffiche'),another=$('another');
let last=null;
async function readOne(){
  another.disabled=true;
  $('read-status').textContent='';
  try{
    const result=await request('?mode=random'+(last?'&exclude='+encodeURIComponent(last):''));
    reader.replaceChildren();
    if(!result.murmure||expired(result.murmure)){reader.textContent='Le mur est encore silencieux.';last=null;return;}
    last=result.murmure.id;reader.append(card(result.murmure));
  }catch(error){$('read-status').textContent=error.message;}
  finally{another.disabled=false;}
}
if(reader){another.addEventListener('click',readOne);readOne();}
const contact=$('contact-value');
if(contact)request('?mode=config').then(result=>{
  if(result.contact){const link=document.createElement('a');link.href='mailto:'+result.contact;link.textContent=result.contact;contact.replaceChildren(link);}
}).catch(()=>{});
function removeExpired(){
  for(const node of document.querySelectorAll('[data-expires]')){
    if(Date.parse(node.dataset.expires)<=Date.now()+clockOffset)node.remove();
  }
  if(wall&&!wall.childElementCount&&!more&&!busy&&!$('wall-status').textContent)$('wall-status').textContent='Le mur est encore silencieux.';
  if(reader&&!reader.childElementCount&&!reader.textContent.trim())reader.textContent='Ce murmure s’est envolé.';
}
if(wall||reader){
  setInterval(removeExpired,1000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){removeExpired();if(wall&&!busy)loadWall(true);if(reader&&!another.disabled)readOne();}});
}

// Les mots restent prioritaires. Si la météo est indisponible, aucune erreur ne gêne la navigation.
const weather=$('weather');
// Un ciel d'attente explicite et visible dès l'ouverture, puis la météo réelle.
document.body.dataset.weather='attente';
const weatherDescriptions=Object.freeze({
  attente:['En suspension','Le ciel prend couleur au fil des murmures.'],
  eclaircie:['Éclaircie','Un peu de lumière traverse les mots.'],
  brume:['Brume','Tout n’a pas besoin d’être clair aujourd’hui.'],
  pluie:['Pluie','Même la pluie a le droit de tomber.'],
  souffle:['Souffle','Quelque chose de nouveau prend doucement l’air.'],
  accalmie:['Accalmie','Les mots trouvent un endroit où se poser.'],
  changeant:['Ciel changeant','Plusieurs saisons se rencontrent en silence.']
});
// Une lecture de l'état collectif au chargement, puis toutes les deux minutes
// sur l'accueil et le mur visibles. Aucun appel de modération ni d'IA ajouté.
const weatherInterval=120000;
let lastWeatherCheck=0,weatherBusy=false;
async function loadWeather(force=false){
  if(weatherBusy||(!force&&Date.now()-lastWeatherCheck<weatherInterval))return;
  weatherBusy=true;
  lastWeatherCheck=Date.now();
  try {
    const result=await request('?mode=weather');
    const state=Object.hasOwn(weatherDescriptions,result.weather)?result.weather:'attente';
    if(document.body.dataset.weather!==state){
      document.body.dataset.weather=state;
      recolorSky();
    }
    if(weather){
      weather.dataset.weather=state;
      const [name,phrase]=weatherDescriptions[state];
      if($('weather-name').textContent!==name)$('weather-name').textContent=name;
      if($('weather-phrase').textContent!==phrase)$('weather-phrase').textContent=phrase;
    }
  }catch{/* En cas de panne, conserver le dernier ciel connu ou le ciel neutre. */}
  finally{weatherBusy=false;}
}
loadWeather(true);
if(weather){
  setInterval(()=>{if(!document.hidden)loadWeather();},weatherInterval);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)loadWeather();});
}
