import test from 'node:test';
import assert from 'node:assert/strict';
import {containsGeography,regionCodes} from '../lib/geography.js';
import {validateMurmure} from '../lib/moderation.js';

test('les noms de 250 pays et territoires sont refusés en français, anglais et arabe',()=>{
  assert.equal(regionCodes.length,250);
  for(const locale of ['fr','en','ar']){
    const names=new Intl.DisplayNames(locale,{type:'region',fallback:'none'});
    for(const code of regionCodes){
      const country=names.of(code);
      assert.equal(containsGeography(country),true,`${locale}: ${country}`);
      assert.equal(validateMurmure(country).code,'geography',`${locale}: ${country}`);
    }
  }
});
test('tous les drapeaux régionaux, y compris les drapeaux symboliques, sont refusés',()=>{
  for(const code of regionCodes){
    const flag=String.fromCodePoint(...Array.from(code,c=>0x1f1e6+c.charCodeAt(0)-65));
    assert.equal(validateMurmure('Un souffle '+flag).code,'geography',code);
  }
  for(const flag of ['🏳️‍🌈','🏳️‍⚧️','🏴','🏁','🎌','🚩','⚐','⚑',':flag_fr:'])assert.equal(validateMurmure('Un souffle '+flag).code,'geography');
});
test('variantes de pays et pensées non politiques contenant un pays',()=>{
  for(const text of ['Je pense à la France.','Ma famille me manque en Ukraine.','Le soleil du Maroc.', 'J’aime la Belgique.', 'Un rêve en Côte-d’Ivoire.', 'À propos du Royaume Uni.', 'USA', 'U.K.', 'RDC', 'FrAnCe', 'F.r.a.n.c.e', 'فرنسا', 'بفرنسا', 'فلسطين', 'Je mange du chili.'])assert.equal(validateMurmure(text).code,'geography',text);
});
test('les mots ordinaires et les émotions sans pays restent possibles',()=>{
  for(const text of ['Je m’aime comme Murmures.', 'Je suis en paix.','Ça ira demain.','Je respire enfin.','Qu’Allah nous apaise.','Je me sens libre.','Je rêve de paysages.','Je suis sensible.','Je t’aime ❤️','Je marche sous la pluie.','Un rêve en couleurs 🫧'])assert.equal(validateMurmure(text).ok,true,text);
});
