import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyTone, publicWeather} from '../lib/weather.js';
test('les cinq tonalités lexicales ont des exemples distincts',()=>{
 for(const [text,expected] of [['Merci pour cette joie.','eclaircie'],['Je doute de tout.','brume'],['La tristesse et les larmes.','pluie'],['Un nouvel espoir, un élan de liberté.','souffle'],['Aujourd’hui, je choisis de ralentir.','accalmie']])assert.equal(classifyTone(text),expected);
});
test('expression inconnue, ambiguïté et négation restent sans tonalité',()=>{
 for(const text of ['Je suis ici.','La joie et la tristesse.','Je ne suis pas triste.','Le soleil ne brille jamais.','L’art et la matière.', '',null])assert.equal(classifyTone(text),null);
});
test('les répétitions d’un mot ne déséquilibrent pas la tonalité',()=>assert.equal(classifyTone('Joie joie joie joie et paix.'),null));
test('seuls les états collectifs prévus sont exposés',()=>{
 assert.equal(publicWeather('pluie'),'pluie');assert.equal(publicWeather('changeant'),'changeant');assert.equal(publicWeather('secret'),'attente');assert.equal(publicWeather({tone:'pluie',count:5}),'attente');
});
