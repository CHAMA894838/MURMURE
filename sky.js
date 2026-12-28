// Une texture fractale, calculée une seule fois à très basse résolution.
// Aucun téléchargement, aucune boucle de rendu JavaScript.
const WIDTH=192, HEIGHT=120;
function hash(x,y){
  let n=Math.imul(x,374761393)+Math.imul(y,668265263)+888;
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967295;
}
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);
  return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);
}
function fractal(x,y){
  let value=0,amplitude=.56,frequency=1;
  for(let i=0;i<4;i++){value+=amplitude*noise(x*frequency,y*frequency);frequency*=2;amplitude*=.5;}
  return value;
}
export function installSky(){
  const sky=document.querySelector('.sky') || document.createElement('div');
  sky.className='sky';sky.setAttribute('aria-hidden','true');
  const clouds=document.createElement('canvas');
  clouds.className='sky-clouds';clouds.width=WIDTH;clouds.height=HEIGHT;
  try{
    const ctx=clouds.getContext('2d');
    if(ctx){
      const pixels=ctx.createImageData(WIDTH,HEIGHT);
      for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
        const f=fractal(x/WIDTH*4.4,y/HEIGHT*3.1);
        const p=4*(y*WIDTH+x);
        pixels.data[p]=255;pixels.data[p+1]=255;pixels.data[p+2]=255;
        pixels.data[p+3]=Math.round(255*smooth(Math.max(0,Math.min(1,(f-.29)/.44))));
      }
      ctx.putImageData(pixels,0,0);sky.append(clouds);
    }
  }catch{/* Le gradient CSS suffit si Canvas n'est pas disponible. */}
  if(!sky.isConnected)document.body.prepend(sky);
  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  const toggle=document.createElement('button');
  toggle.type='button';toggle.className='motion-toggle';toggle.id='motion-toggle';
  document.querySelector('main')?.append(toggle);
  let paused=false;
  try{paused=localStorage.getItem('murmures-motion')==='paused';}catch{}
  function update(){
    document.body.dataset.motion=paused||preference.matches?'paused':'active';
    toggle.textContent=paused?'Reprendre les mouvements':'Suspendre les mouvements';
    toggle.hidden=preference.matches;
  }
  toggle.addEventListener('click',()=>{
    paused=!paused;
    try{localStorage.setItem('murmures-motion',paused?'paused':'active');}catch{}
    update();
  });
  preference.addEventListener('change',update);
  document.addEventListener('visibilitychange',()=>{
    document.body.classList.toggle('inactive',document.hidden);
  });
  update();
}
