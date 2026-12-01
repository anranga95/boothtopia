// node tools/charter-sweep.cjs OUTPUT_DIRECTORY [seed count] [first seed]
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {simulate,named,title} = require('../public/charter/engine.js');
const dir = process.argv[2], count = Number(process.argv[3] ?? 64), first = Number(process.argv[4] ?? 1);
if (!dir || !Number.isSafeInteger(count) || count<2 || !Number.isSafeInteger(first) || first<0 || first+count>2**32) throw Error('Provide output directory, seed count >=2 and nonnegative first seed.');
fs.mkdirSync(dir,{recursive:true});
const write=(file,data)=>fs.writeFileSync(path.join(dir,file),data);
const avg=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
const pairs=[], groups=[], cases=[];
for(const school of ['LLL','HLL','HHL','HHH'])for(const [start,charter] of Object.entries(named)){
 const cell=[];
 for(let seed=first;seed<first+count;seed++){
   const cfg={school,charter,seed};
   const fixed=simulate({...cfg,rung:3}),vote=simulate({...cfg,rung:4});
   assert.equal(fixed.length,vote.length);
   assert.deepEqual(fixed[0].types,vote[0].types);
   for(let j=0;j<fixed.length;j++)assert.equal(fixed[j].ended,vote[j].ended);
   const a=fixed.at(-1),b=vote.at(-1);
   const entry={school,start,seed,terms:vote.length,fixedOutput:a.W,voteOutput:b.W,difference:b.W-a.W,
     votesEnacted:vote.filter((t,i)=>i<vote.length-1 && t.winner).length,finalCharter:title(b.charter),
     fixedGaming:avg(fixed.flatMap(t=>t.gaming)),voteGaming:avg(vote.flatMap(t=>t.gaming)),
     fixedFund:a.next.fund,voteFund:b.next.fund};
   cell.push(entry);pairs.push(entry);
 }
 const diffs=cell.map(x=>x.difference),mean=avg(diffs);
 const se=Math.sqrt(diffs.reduce((s,x)=>s+(x-mean)**2,0)/(count*(count-1)));
 const wins=diffs.filter(x=>x>1e-8).length,losses=diffs.filter(x=>x< -1e-8).length;
 groups.push({school,start,pairs:count,fixedMean:avg(cell.map(x=>x.fixedOutput)),votingMean:avg(cell.map(x=>x.voteOutput)),meanDiff:mean,se,wins,losses,ties:count-wins-losses});
 const sorted=cell.slice().sort((a,b)=>a.difference-b.difference || a.seed-b.seed);
 const med=(sorted[Math.floor((count-1)/2)].difference+sorted[Math.floor(count/2)].difference)/2;
 const chosen=cell.reduce((a,b)=>Math.abs(a.difference-med)<=Math.abs(b.difference-med)?a:b);
 cases.push({...chosen,termsRecord:simulate({school,charter,seed:chosen.seed,rung:4}).map(t=>({term:t.term,rule:title(t.charter),gaming:t.gaming,budget:t.budget,output:t.output,votes:t.votes.map(v=>({proposal:title(v.proposal),yes:v.count})),fund:t.next.fund}))});
}
function csv(file,rows){
 const keys=Object.keys(rows[0]);
 const quote=v=>'"'+String(v).replaceAll('"','""')+'"';
 write(file,[keys.join(','),...rows.map(row=>keys.map(k=>quote(row[k])).join(','))].join('\n')+'\n');
}
csv('paired-runs.csv',pairs);csv('conditions.csv',groups);write('median-replays.json',JSON.stringify(cases,null,2));
console.log(pairs.length*2+' scripted trajectories; '+groups.length+' matched contrasts.');
