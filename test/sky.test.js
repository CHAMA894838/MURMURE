import test from 'node:test';
import assert from 'node:assert/strict';
import {WIDTH,HEIGHT,makeFractalField,tintFractal} from '../sky.js';

test('le souffle fractal est déterministe, irrégulier et disparaît aux bords',()=>{
  const field=makeFractalField();
  assert.equal(field.length,WIDTH*HEIGHT);
  assert.deepEqual(field,makeFractalField());
  assert.ok(field.every(a=>Number.isFinite(a)&&a>=0&&a<=1));
  assert.ok(field.some(a=>a>.45));
  assert.ok(field.some(a=>a<.01));
  for(let y=0;y<HEIGHT;y++){assert.equal(field[y*WIDTH],0);assert.equal(field[y*WIDTH+WIDTH-1],0);}
});
test('la recoloration ne change que la palette, pas la densité de la fractale',()=>{
  const field=makeFractalField();
  const calm=tintFractal(field,[[242,213,203],[231,212,238],[245,230,213]]);
  const rain=tintFractal(field,[[189,215,236],[198,217,233],[220,230,242]]);
  assert.equal(calm.length,WIDTH*HEIGHT*4);
  assert.notDeepEqual(calm,rain);
  for(let i=3;i<calm.length;i+=4)assert.equal(calm[i],rain[i]);
});
