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
if(form) form.addEventListener('submit',async e=>{
  e.preventDefault();
  const field=$('murmureInput'),button=$('submit'),status=$('write-status');
  button.disabled=true; status.textContent='Un instant…';
  try {
    await request('',{text:field.value});
    field.value='';status.textContent='Ton murmure a trouvé sa place, pour trois jours.';
  }catch(error){status.textContent=error.message;}
  finally{button.disabled=false;}
});
function card(item) {
  const article=document.createElement('article');
  article.className='murmur';article.dataset.expires=item.expiresAt;article.dataset.id=item.id;
  const line=document.createElement('p');line.className='murmure-text';
  const icon=document.createElement('img');icon.src='murmure-icon.jpg';icon.alt='';icon.className='murmure-icon';icon.width=28;icon.height=28;
  const message=document.createElement('span');message.className='message';
  // Ne jamais injecter les textes anonymes comme HTML.
  message.textContent=item.text;line.append(icon,message);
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
