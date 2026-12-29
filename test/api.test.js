import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/murmures.js';
const exampleId='f9ca220e-143c-4c45-8b2f-a171b5e36faa';
Object.assign(process.env,{SUPABASE_URL:'https://demo.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'sb_secret_test',OPENAI_API_KEY:'test',MURMURES_RATE_SECRET:'a'.repeat(40),MURMURES_CONTACT_EMAIL:'contact@example.com'});
let calls=[], resultFlag=false, canPost=true, accepting=true, reportExists=true, moderationAvailable=true;
globalThis.fetch=async (url,options)=>{
 const endpoint=String(url).split('/').at(-1); calls.push({endpoint,body:JSON.parse(options.body),headers:options.headers});
 const row={id:exampleId,body:'Nous sommes ici.',created_at:'2026-12-26T12:00:00Z',expires_at:'2026-12-29T12:00:00Z',visitor_hash:'never expose'};
 const values={murmures_page:[row],murmures_random:[row],murmures_allow:canPost,murmures_insert_v2:exampleId,murmures_weather:'accalmie',murmures_accepting:accepting,murmures_report:reportExists,moderations:{results:[{flagged:resultFlag}]}};
 return {ok:endpoint!=='moderations'||moderationAvailable,json:async()=>values[endpoint]};
};
async function invoke(method='GET',url='/api/murmures',body=undefined,headers={}){
  const res={statusCode:0,headers:{},setHeader(k,v){this.headers[k]=v;},end(raw){this.data=JSON.parse(raw);}};
  await handler({method,url,body,headers:{host:'murmures.test','content-type':'application/json',...headers},socket:{remoteAddress:'127.0.0.1'}},res);
  return res;
}
test('mur public : pas de date de création, IP ou identité dans la réponse',async()=>{
  calls=[];
  const res=await invoke();
  assert.equal(res.statusCode,200);assert.deepEqual(Object.keys(res.data.murmures[0]).sort(),['expiresAt','id','text']);
  assert.equal(res.headers['Cache-Control'],'no-store');
  assert.equal(calls[0].headers.Authorization,undefined);
});
test('lecture aléatoire : exclusion de la dernière lecture',async()=>{
  calls=[];
  const res=await invoke('GET','/api/murmures?mode=random&exclude='+exampleId);
  assert.equal(res.statusCode,200);assert.equal(calls[0].body.p_exclude,exampleId);
});
test('publication : modération avant insertion, refus sans insertion',async()=>{
  calls=[];resultFlag=false;
  const res=await invoke('POST','/api/murmures',{text:'Un souffle.'});
  assert.equal(res.statusCode,201);assert.deepEqual(calls.map(c=>c.endpoint),['murmures_accepting','murmures_allow','moderations','murmures_insert_v2']);
  assert.deepEqual(calls.at(-1).body,{p_body:'Un souffle.',p_tone:null});
  calls=[];resultFlag=true;
  const blocked=await invoke('POST','/api/murmures',{text:'Un message.'});
  assert.equal(blocked.statusCode,422);assert.ok(!calls.some(c=>c.endpoint==='murmures_insert_v2'));resultFlag=false;
});
test('pas de publication si le service de modération ou le contact ne sont pas configurés',async()=>{
  calls=[];delete process.env.OPENAI_API_KEY;
  const res=await invoke('POST','/api/murmures',{text:'Pensée.'});
  assert.equal(res.statusCode,503);assert.equal(calls.length,0);process.env.OPENAI_API_KEY='test';
});
test('limitation du trafic et signalement',async()=>{
  calls=[];canPost=false;
  assert.equal((await invoke('POST','/api/murmures',{text:'Pensée.'})).statusCode,429);
  assert.equal(calls.length,2);canPost=true;
  calls=[];assert.equal((await invoke('POST','/api/murmures',{action:'report',id:exampleId})).statusCode,200);
  assert.deepEqual(calls.map(c=>c.endpoint),['murmures_allow','murmures_report']);
});
test('blocage d’origine étrangère et curseur invalide',async()=>{
  assert.equal((await invoke('POST','/api/murmures',{text:'Pensée.'},{origin:'https://other.invalid'})).statusCode,403);
  assert.equal((await invoke('GET','/api/murmures?cursor=invalid')).statusCode,400);
});

test('la météo collective ne renvoie ni textes, ni compte, ni étiquette individuelle',async()=>{
 calls=[];
 const res=await invoke('GET','/api/murmures?mode=weather');
 assert.equal(res.statusCode,200);assert.deepEqual(res.data,{weather:'accalmie'});
 assert.deepEqual(calls.map(c=>c.endpoint),['murmures_weather']);
});
test('une tonalité n’est enregistrée qu’après validation de la modération',async()=>{
 calls=[];
 const res=await invoke('POST','/api/murmures',{text:'Je retrouve la paix.'});
 assert.equal(res.statusCode,201);
 assert.deepEqual(calls.at(-1).body,{p_body:'Je retrouve la paix.',p_tone:'accalmie'});
});

test('pause : aucun dépôt, lectures et signalements préservés',async()=>{
 calls=[];accepting=false;
 const config=await invoke('GET','/api/murmures?mode=config');
 assert.equal(config.data.accepting,false);
 calls=[];
 assert.equal((await invoke('POST','/api/murmures',{text:'Un mot.'})).statusCode,503);
 assert.deepEqual(calls.map(c=>c.endpoint),['murmures_accepting']);
 assert.equal((await invoke()).statusCode,200);
 assert.equal((await invoke('POST','/api/murmures',{action:'report',id:exampleId})).statusCode,200);
 accepting=true;
});
test('signalement d’un texte absent : pas de faux succès',async()=>{
 reportExists=false;
 assert.equal((await invoke('POST','/api/murmures',{action:'report',id:exampleId})).statusCode,404);
 reportExists=true;
});
test('panne de la modération : aucune insertion',async()=>{
 calls=[];moderationAvailable=false;
 assert.equal((await invoke('POST','/api/murmures',{text:'Une pensée.'})).statusCode,503);
 assert.ok(!calls.some(c=>c.endpoint==='murmures_insert_v2'));
 moderationAvailable=true;
});
test('production : publication et adresse privée bloquées sans autorisation explicite',async()=>{
 const previous=process.env.VERCEL_ENV,approval=process.env.MURMURES_LAUNCH_APPROVED;
 process.env.VERCEL_ENV='production';delete process.env.MURMURES_LAUNCH_APPROVED;
 try{
  calls=[];
  assert.equal((await invoke('POST','/api/murmures',{text:'Une pensée.'})).statusCode,503);
  assert.deepEqual((await invoke('GET','/api/murmures?mode=config')).data,{accepting:false,contact:null});
  assert.equal(calls.length,0);
 }finally{
  if(previous===undefined)delete process.env.VERCEL_ENV;else process.env.VERCEL_ENV=previous;
  if(approval===undefined)delete process.env.MURMURES_LAUNCH_APPROVED;else process.env.MURMURES_LAUNCH_APPROVED=approval;
 }
});

test('filtre politique serveur : aucune transmission ou insertion des contenus interdits',async()=>{
 for(const body of ['Votez pour ce parti politique','V0tez pour ce candidat','Election campaign']){
  calls=[];
  const res=await invoke('POST','/api/murmures',{text:body});
  assert.equal(res.statusCode,422);
  assert.equal(calls.length,0);
 }
});

test('les pays et les drapeaux sont bloqués sur le serveur avant tout appel distant',async()=>{
  for(const text of ['Je rêve de la France.','🇲🇦','Un mot 🏳️‍🌈','United Kingdom','فلسطين']){
    calls=[];
    const res=await invoke('POST','/api/murmures',{text});
    assert.equal(res.statusCode,422);
    assert.match(res.data.error,/drapeaux/);
    assert.deepEqual(calls,[]);
  }
});
test('une ancienne publication contenant un pays ne sort plus sur le mur ou en lecture aléatoire',async()=>{
  const original=globalThis.fetch;
  const prior={id:exampleId,body:'Une pensée en France',created_at:'2026-12-26T12:00:00Z',expires_at:'2026-12-29T12:00:00Z'};
  const clean={...prior,id:'438ceb93-3320-4c0a-b852-af91e87cacbe',body:'Une pensée en paix'};
  globalThis.fetch=async (url,options)=>{
    const endpoint=String(url).split('/').at(-1);
    if(endpoint==='murmures_page')return {ok:true,json:async()=>[prior,clean]};
    if(endpoint==='murmures_random')return {ok:true,json:async()=>[prior]};
    return original(url,options);
  };
  try{
    const wall=await invoke('GET','/api/murmures');
    assert.deepEqual(wall.data.murmures.map(m=>m.text),[clean.body]);
    const random=await invoke('GET','/api/murmures?mode=random');
    assert.equal(random.data.murmure.text,clean.body);
  }finally{globalThis.fetch=original;}
});
