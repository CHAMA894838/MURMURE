import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const file=name=>readFileSync(new URL('../'+name,import.meta.url));
function jpegSize(buffer){
  for(let i=2;i+8<buffer.length;){
    if(buffer[i++]!==0xff)throw Error('JPEG invalide');
    while(buffer[i]===0xff)i++;
    const marker=buffer[i++];
    if(marker===0xc0||marker===0xc2)return [buffer.readUInt16BE(i+5),buffer.readUInt16BE(i+3)];
    i+=buffer.readUInt16BE(i);
  }
  throw Error('dimensions JPEG introuvables');
}
test('favicon m. sur toutes les pages et léger',()=>{
  const icon=file('favicon-m.png');
  assert.equal(icon.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.deepEqual([icon.readUInt32BE(16),icon.readUInt32BE(20)],[64,64]);
  assert.ok(icon.length<10000);
  for(const name of ['index','mur','read','write','espace']){
    const html=file(name+'.html').toString('utf8');
    assert.match(html,/rel="icon"[^>]+href="favicon-m\.png"/);
  }
});
test('carte de partage versionnée et message natif approuvé, sans nouveau bouton',()=>{
  const image=file('partage-v2.jpg');
  assert.deepEqual(jpegSize(image),[1200,630]);
  assert.ok(image.length<50000);
  const html=file('index.html').toString('utf8');
  for(const prop of ['og:image','og:image:secure_url','twitter:image']){
    assert.ok(html.includes(`${prop}" content="https://murmure-xi.vercel.app/partage-v2.jpg"`));
  }
  assert.match(html,/og:description" content="Un espace pour déposer ce que l’on ne dit pas\."/);
  assert.match(html,/Un mot, puis le silence\./);
  assert.equal((html.match(/id="share"/g)||[]).length,1);
  assert.match(file('murmures.js').toString('utf8'),/navigator\.share\(\{title:'MURMURES',text:'Je te laisse cet espace\. 🤍',url:url\.href\}\)/);
  assert.match(html,/<h1>MURMURES<\/h1>/);
});
