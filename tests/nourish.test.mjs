import test from 'node:test';
import assert from 'node:assert/strict';
import {mealContext,cycle,suggestions,fresh,ingredients,meals,groups,validateFood} from '../lib/nourish.ts';
const profile={form:'Weekly shot',medication:'A',brand:'B',doseMg:1};
const doses=[25,18,11,4].map(n=>({...profile,takenAt:new Date(2026,9,n,9).toISOString()}));
const day='2026-10-27';
const checks=[20,13,6].map(n=>({day:'2026-10-'+String(n).padStart(2,'0'),appetite:1,symptoms:[]}));
const food={...fresh(),ready:true};

test('preferences and exclusions apply even to favorites',()=>{
  assert.equal(suggestions(fresh(),day).length,0);
  assert.equal(meals.length,new Set(meals.map(m=>m.name)).size);
  assert.equal(suggestions({...food,avoid:ingredients},day).length,0);
  for(const i of ingredients) assert.ok(suggestions({...food,avoid:[i],favorites:meals.map(m=>m.name)},day)
    .every(m=>!m.ingredients.includes(i)));
  assert.ok(suggestions({...food,quick:true,avoid:groups['No milk']},day).every(m=>m.minutes<=5));
});

test('weekly context excludes gaps, switches and missing scores',()=>{
  const c=cycle(profile,doses,checks,day);
  assert.deepEqual([c.day,c.low,c.observed],[3,3,3]);
  assert.equal(cycle(profile,doses,checks,'2026-11-01'),null);
  assert.equal(cycle({...profile,form:'Daily pill'},doses,checks,day),null);
  assert.equal(cycle({...profile,doseMg:2},doses,checks,day),null);
  assert.equal(cycle(profile,[doses[0],...doses.slice(2)],checks,day).observed,0);
  assert.equal(cycle(profile,[doses[0],{...doses[1],brand:'Z'},...doses.slice(2)],checks,day).observed,0);
  assert.equal(cycle(profile,doses,[{...checks[0],appetite:null}],day).observed,0);
});

test('current check-in overrides history and discomfort overrides favorites',()=>{
  const c=cycle(profile,doses,checks,day);
  const full=meals.find(m=>!m.small);
  const f={...food,favorites:[full.name]};
  assert.ok(suggestions(f,day,undefined,c)[0].small);
  assert.equal(suggestions(f,day,{appetite:5,symptoms:[]},c)[0].name,full.name);
  assert.ok(suggestions(f,day,{energy:1,symptoms:[]})[0].minutes<=5);
  const log={name:full.name,day,rating:'Uncomfortable',energy:null};
  assert.ok(!suggestions({...f,logs:[log]},day).includes(full));
  assert.throws(()=>validateFood({...f,logs:[log,log]}));
  assert.throws(()=>validateFood({...f,logs:[{...log,day:'2026-02-30'}]}));
});
test('meal explanation follows shot history until today overrides it',()=>{
  const pattern=cycle(profile,doses,checks,day);
  assert.match(mealContext(undefined,pattern).reason,/shot week/);
  const today={appetite:4,energy:1,symptoms:[]};
  const result=mealContext(today,pattern);
  assert.equal(result.light,false);
  assert.match(result.reason,/five-minute/);
  assert.ok(suggestions(food,day,today,pattern)[0].minutes<=5);
});
test('sparse history does not imply a recurring pattern',()=>{
  assert.equal(mealContext(undefined,cycle(profile,doses,checks.slice(0,2),day)).reason,'');
});
