// Signature 888 : quatre octaves de bruit fractal et deux déformations lentes.
// La texture est calculée une seule fois; les images ne sont pas recalculées
// pendant le mouvement. Seules les couleurs changent avec la météo.
export const WIDTH=192, HEIGHT=120;
function hash(x,y){
  let n=Math.imul(x,374761393)+Math.imul(y,668265263)+888;
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967295;
}
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=t=>Math.max(0,Math.min(1,t));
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
// Deux courants sinueux, dont les ramifications et les bords sont irréguliers.
// L'enveloppe laisse de grands espaces entièrement blancs.
export function makeFractalField(){
  const density=new Float32Array(WIDTH*HEIGHT);
  for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
    const u=x/(WIDTH-1),v=y/(HEIGHT-1);
    const warp=fractal(3.2*u+7,3.8*v+11);
    const bend=.16*(warp-.5);
    const f=fractal(5.2*u+2*warp,7.4*v+3*warp);
    const upper=.24+.13*Math.sin(u*5.2+.45)+bend;
    const lower=.61-.12*Math.sin(u*5.8)+bend;
    const plume=Math.exp(-Math.pow((v-upper)/.16,2))+.44*Math.exp(-Math.pow((v-lower)/.13,2));
    const edges=smooth(clamp(u/.12))*smooth(clamp((1-u)/.12))*smooth(clamp(v/.12))*smooth(clamp((1-v)/.12));
    density[y*WIDTH+x]=clamp(plume*smooth(clamp((f-.25)/.45))*edges);
  }
  return density;
}
export function tintFractal(field,palette){
  const pixels=new Uint8ClampedArray(WIDTH*HEIGHT*4);
  for(let i=0;i<field.length;i++){
    const u=(i%WIDTH)/(WIDTH-1),v=Math.floor(i/WIDTH)/(HEIGHT-1);
    const [a,b,c]=palette;
    const t=smooth(u),s=smooth(clamp((v-.1)*1.3));
    for(let k=0;k<3;k++)pixels[i*4+k]=mix(mix(a[k],b[k],t),c[k],s*.65);
    pixels[i*4+3]=Math.round(255*field[i]*.78);
  }
  return pixels;
}
const hexRgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
function installClouds(sky){
  const flow=document.createElement('div');flow.className='sky-clouds';
  const layers=Array.from({length:2},()=>{
    const canvas=document.createElement('canvas');
    canvas.className='cloud-layer';canvas.width=WIDTH;canvas.height=HEIGHT;
    return {canvas,ctx:canvas.getContext('2d')};
  });
  if(layers.some(layer=>!layer.ctx))return ()=>{};
  const field=makeFractalField();
  flow.append(...layers.map(layer=>layer.canvas));sky.append(flow);
  let current=-1,last='';
  return ()=>{
    // Les variables source restent des couleurs fixes; les variables CSS
    // d'affichage, elles, passent progressivement d'une couleur à l'autre.
    const style=getComputedStyle(document.body);
    const colors=['--sky-a-source','--sky-b-source','--sky-c-source'].map(key=>style.getPropertyValue(key).trim());
    if(colors.some(color=>!/^#[0-9a-f]{6}$/i.test(color)))return;
    const key=colors.join(',');
    if(key===last)return;
    const next=current===0?1:0;
    const {canvas,ctx}=layers[next];
    const image=ctx.createImageData(WIDTH,HEIGHT);
    image.data.set(tintFractal(field,colors.map(hexRgb)));
    ctx.putImageData(image,0,0);
    canvas.classList.add('visible');
    if(current!==-1)layers[current].canvas.classList.remove('visible');
    current=next;last=key;
  };
}
export function installSky(){
  const sky=document.querySelector('.sky') || document.createElement('div');
  sky.className='sky';sky.setAttribute('aria-hidden','true');
  if(!sky.isConnected)document.body.prepend(sky);
  let recolor=()=>{};
  try{recolor=installClouds(sky);recolor();}catch{/* Les halos CSS restent visibles. */}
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
  return recolor;
}
