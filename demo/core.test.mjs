import test from 'node:test';
import assert from 'node:assert/strict';
import { api,localToday,exampleExercise,resetDemo,getUid,getIdToken } from './core.js';
import { PIN, normalizeCatalog, searchCatalog } from '../docs/demo/catalog.mjs';
import { YUHONAS_COMMIT } from '../src/lib/yuhonas.pin.js';
test('the public atlas and real Session share the upstream pin',()=>assert.equal(PIN,YUHONAS_COMMIT));
test('Yuhonas normalization keeps existing Fitness IDs and both image frames',()=>{
  const ex=normalizeCatalog([{id:'Barbell_Bench_Press_-_Medium_Grip',name:'Barbell Bench Press - Medium Grip',primaryMuscles:['chest'],equipment:'barbell'}])[0];
  assert.equal(ex.id,exampleExercise.id);assert.equal(ex.images.length,2);
  assert.equal(searchCatalog([ex],'Bankdrücken','','chest','barbell')[0].id,ex.id);
});
test('isolated API creates independent today session and preserves historical sets',async()=>{
  resetDemo(); const before=(await api.get('/session/history')).sessions[0];
  const draft=structuredClone(before);draft.exercises[0].setsArray[1].weight='52.5';
  await api.post('/session?date='+localToday(),draft);
  const old=(await api.get('/session?date='+before.date)).data;
  const today=(await api.get('/session?date='+localToday())).data;
  assert.equal(old.exercises[0].setsArray[1].weight,'50');assert.equal(today.exercises[0].setsArray[1].weight,'52.5');
  await api.post('/session?date='+localToday(),draft);
  assert.equal((await api.get('/sessions?date='+localToday())).sessions.length,1);
  await api.delete('/session?date='+localToday());
  assert.equal((await api.get('/sessions?date='+localToday())).sessions.length,0);
  assert.equal((await api.get('/session/history')).sessions.length,1);
});
test('demo does not expose production auth or inbox writes',async()=>{
  assert.equal(getUid(),'fitness-product-demo');assert.equal(await getIdToken(),null);
  assert.equal((await api.post('/fitness/inbox/queue',{})).ok,false);
  await assert.rejects(api.post('/fitness/coach/feedback',{}));
});
