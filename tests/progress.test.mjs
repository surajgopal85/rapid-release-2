import test from 'node:test';
import assert from 'node:assert/strict';
import { weeklyReview, orderedWeights } from '../lib/progress.ts';
test('weekly summary uses logged observations and excludes future values',()=>{
 const now=new Date(2026,10,28,12);
 const iso=(day)=>new Date(2026,10,day,10).toISOString();
 const weights=[{id:2,weightLb:197,loggedAt:iso(27)},{id:1,weightLb:200,loggedAt:iso(22)},{id:3,weightLb:500,loggedAt:iso(29)}];
 const r=weeklyReview(weights,[{takenAt:iso(27)}],[{day:'2026-11-27',appetite:null,energy:null,symptoms:['Nausea','Nausea']}],now);
 assert.equal(r.weightChange,-3);assert.equal(r.weightCount,2);assert.equal(r.doseCount,1);assert.deepEqual(r.symptoms,[['Nausea',1]]);
 assert.equal(weeklyReview([],[],[],now).weightChange,null);
 assert.deepEqual(orderedWeights([{id:1,weightLb:-1,loggedAt:iso(22)}]),[]);
});
