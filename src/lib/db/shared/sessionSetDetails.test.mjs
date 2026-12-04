import test from 'node:test';
import assert from 'node:assert/strict';
import { actualRir, copySetValues, fillPreviousValues, historySets, previousSetForRow, previousSummary, formatSetValues, setKind } from './sessionSetDetails.js';
import { prevSetsFromHistory, progressSets } from '../../../views/Session/utils.js';
import { sessionToDigest } from '../../../views/Logbuch/logbookStats.js';

test('RIR zero is a value; unknown and invalid values are not zero', () => {
  for (const v of [null, undefined, '', ' ', -1, 1.5, 'x']) assert.equal(actualRir(v), null);
  assert.equal(actualRir(0),0); assert.equal(actualRir('2'),2);
});
test('historical effort is never carried into copied or progressed values', () => {
  const s = { reps:'8',weight:'60',rir:0,failure:true };
  assert.deepEqual(copySetValues(s),{reps:'8',weight:'60'});
  assert.deepEqual(progressSets([s,{...s,setType:'warmup'},{...s,setType:'drop'}]),[
    {reps:'8',weight:'62.5'}, {reps:'8',weight:'60',setType:'warmup'}, {reps:'8',weight:'60',setType:'drop'}
  ]);
  assert.equal(historySets({setsArray:[s]})[0].rir,0);
});
test('variable sets and legacy rows are summarized honestly', () => {
  const p={setsArray:[{reps:10,weight:60},{reps:8,weight:65},{reps:6,weight:70}]};
  assert.match(previousSummary(p),/10 Wdh.*60 kg.*8 Wdh.*65 kg.*6 Wdh.*70 kg/);
  assert.match(previousSummary({sets:3,reps:8,weight:60}),/^3 × 8 Wdh/);
  assert.equal(prevSetsFromHistory({sets:2,reps:8,weight:0}).length,2);
  assert.match(formatSetValues({reps:8,weight:''}),/Last offen/);
  assert.match(formatSetValues({reps:8,weight:0}),/0 kg/);
});
test('match same type by ordinal, not last value or different kind', () => {
  const prev=historySets({setsArray:[{reps:10,weight:30,setType:'warmup'},{reps:8,weight:60},{reps:5,weight:40,setType:'drop'}]});
  const current=[{reps:'',weight:''},{reps:'',weight:'',setType:'drop'},{reps:'',weight:''}];
  assert.equal(previousSetForRow(current,0,prev).weight,'60');
  assert.equal(previousSetForRow(current,1,prev).weight,'40');
  assert.equal(previousSetForRow(current,2,prev),null);
  const filled=fillPreviousValues(current,prev);
  assert.equal(filled[0].reps,'8'); assert.equal(filled[2].reps,'');
  assert.equal(fillPreviousValues([{reps:'8',weight:'60',rir:0}],prev),null);
});
test('digest preserves actual metadata and drop identity across normalization', () => {
  const original={date:'2026-12-04',exercises:[{id:'row',setsArray:[{reps:'8',weight:'20',setType:'warmup'},{reps:'8',weight:'60',rir:0,failure:false},{reps:'3',weight:'40',setType:'drop',rir:1,failure:true}]}]};
  const digest=sessionToDigest(original);
  assert.equal(digest.exercises[0].setsArray.length,2);
  assert.equal(digest.exercises[0].setsArray[0].rir,0);
  assert.equal(digest.exercises[0].setsArray[0].failure,false);
  assert.equal(setKind(digest.exercises[0].setsArray[1]),'drop');
  assert.deepEqual(sessionToDigest(digest),digest);
});

test('explicit kind overrides legacy drop flag; legacy digests retain drop identity', () => {
  assert.equal(setKind({drop:true}),'drop');
  assert.equal(setKind({drop:true,setType:'normal'}),'normal');
  assert.equal(setKind({setType:'warm-up'}),'warmup');
});
