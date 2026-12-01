// Rebuild the published summary: node tools/main-sweep.cjs > public/catan/results.js
const assert=require('node:assert/strict');
const {calendar,simulate,summary,conditions}=require('../public/catan/model.js');
const seeds=256;
const rows=conditions.map(c=>({condition:c.name,projects:0,fund:0,life:0,totals:[0,0,0]}));
for(let seed=1;seed<=seeds;seed++){
 const draws=calendar(seed),fingerprint=JSON.stringify(draws);
 conditions.forEach((c,k)=>{
   const run=simulate(draws,c),out=summary(run);
   assert.equal(JSON.stringify(draws),fingerprint);
   for(const [j,w] of run.entries()){
     assert.equal(w.project.name,draws[j].project.name);
     assert.equal(w.opening,j===0?100:run[j-1].fund);
     assert(Math.abs(w.fund-(w.opening-.1*w.opening*w.uses+(w.success?.2*w.opening:0)))<1e-8);
     for(const d of w.decisions){
       assert(d.energy>=0&&d.energy<=3&&d.q>=0&&d.q<=1);
       if(!c.talk){assert(!d.pledged);assert.equal(d.move,d.checks[0].move);}
     }
   }
   for(const key of ['projects','fund','life'])rows[k][key]+=out[key]/seeds;
   rows[k].totals=rows[k].totals.map((v,i)=>v+out.totals[i]/seeds);
 });
}
console.log('const MainSweep = '+JSON.stringify({firstSeed:1,seeds,rows})+';');
