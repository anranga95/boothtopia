// Report §3.5: a low student diverts half its budget, Administration is audited.
const assert=require('node:assert/strict');
const {settle,simulate,named}=require('../public/charter/engine.js');
const state={fund:100,scores:[.9,3.2,1.4],caught:[false,false,false]};
const c=named['Merit + 1 audit'];
const term=settle(state,c,[1,3,1],[.5,0,0],{order:[2,0,1],noise:[-.2,.1,0]});
assert.equal(term.B,49);
assert.deepEqual(term.next.scores,[2.8,3.1,1]);
assert.equal(term.next.fund.toFixed(1),'112.1');
const catchStudent=settle(state,c,[1,3,1],[.5,0,0],{order:[0,2,1],noise:[-.2,.1,0]});
const next=settle(catchStudent.next,c,[1,3,1],[0,0,0],{order:[1,0,2],noise:[0,0,0]});
assert.equal(next.budget[0],0);
assert.equal(next.forfeit.toFixed(1),'10.8');
for(const rung of [1,2,3,4])for(const seed of [1,7,17,42]){
 const config={rung,seed,school:'Draw',charter:c};
 const run=simulate(config);assert.deepEqual(run,simulate(config));
 assert(run.length>=1 && run.length<=20 && run.at(-1).ended);
 for(const [idx,t] of run.entries()){
   assert.equal(t.audited.filter(Boolean).length,t.charter.n);
   assert(Math.abs(t.B-t.forfeit-t.budget.reduce((a,b)=>a+b,0))<1e-7);
   if(rung<4)assert.equal(t.votes.length,0);
   if(idx)assert.deepEqual(t.charter,run[idx-1].winner?.proposal??run[idx-1].charter);
 }
}
console.log('Worked term, sanctions, seeded replay, budgets, horizons and charter transitions verified.');
