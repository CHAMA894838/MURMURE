import test from 'node:test';
import assert from 'node:assert/strict';
import {validateMurmure,checkModeration} from '../lib/moderation.js';
import {parseCursor,cursorFor,jsonBody,sameOrigin,visitorKey} from '../lib/http.js';

test('la tristesse, les prières et les pensées sincères sont autorisées',()=>{
  for(const text of ['Je suis triste aujourd’hui.','J’ai peur de demain.','Qu’Allah nous apaise.','Un souffle de paix.','<b>une idée</b>']) assert.equal(validateMurmure(text).ok,true);
});
test('les champs vides ou trop longs sont refusés',()=>{
  assert.equal(validateMurmure('  ').code,'empty');
  assert.equal(validateMurmure('x'.repeat(601)).code,'too_long');
  assert.equal(validateMurmure('🫧'.repeat(600)).ok,true);
});
test('les insultes, la politique manifeste et les coordonnées sont refusées',()=>{
  assert.equal(validateMurmure('Tu es un connard.').code,'respect');
  assert.equal(validateMurmure('Tu es un c\u200bonnard.').code,'respect');
  assert.equal(validateMurmure('Votez pour ce parti politique.').code,'politics');
  for(const text of ['contact@example.com','https://example.com','06 12 34 56 78','@profil_public','Ajoute-moi sur Snap','Mon insta est ici']) assert.equal(validateMurmure(text).code,'private_info');
});
test('la modération distante est fail closed',async()=>{
  await assert.rejects(checkModeration('texte',{key:''}));
  await assert.rejects(checkModeration('texte',{key:'test',fetcher:async()=>({ok:false})}));
  await assert.rejects(checkModeration('texte',{key:'test',fetcher:async()=>({ok:true,json:async()=>({})})}));
  assert.deepEqual(await checkModeration('bonjour',{key:'test',fetcher:async()=>({ok:true,json:async()=>({results:[{flagged:false}]})})}),{ok:true});
  assert.equal((await checkModeration('texte',{key:'test',fetcher:async()=>({ok:true,json:async()=>({results:[{flagged:true,categories:{'self-harm/intent':true}}]})})})).code,'support');
});
test('curseur stable et validation de la demande',()=>{
  const row={created_at:'2026-12-26T00:00:00Z',id:'f9ca220e-143c-4c45-8b2f-a171b5e36faa'};
  assert.deepEqual(parseCursor(cursorFor(row)),[row.created_at,row.id]);
  assert.throws(()=>parseCursor('invalid'));
  assert.throws(()=>jsonBody({headers:{'content-type':'text/plain'},body:'hey'}));
  assert.equal(sameOrigin({headers:{origin:'https://example.org',host:'murmures.test'}}),false);
  assert.equal(sameOrigin({headers:{origin:'https://murmures.test',host:'murmures.test'}}),true);
  process.env.MURMURES_RATE_SECRET='s'.repeat(32);
  assert.match(visitorKey({headers:{},socket:{remoteAddress:'127.0.0.1'}}),/^[a-f0-9]{64}$/);
});

test('protection renforcée des lecteurs adolescents',async()=>{
  for(const category of ['sexual','sexual/minors','violence/graphic','harassment/threatening','hate/threatening']){
    const result=await checkModeration('texte',{key:'test',fetcher:async()=>({ok:true,json:async()=>({results:[{flagged:false,categories:{[category]:true}}]})})});
    assert.deepEqual(result,{ok:false,code:'respect'});
  }
});
