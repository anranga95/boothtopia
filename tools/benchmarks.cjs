// Rebuild the local fixed-charter landscape: node benchmarks.cjs > benchmarks.js
const {charter,named,settle,allocate,title}=require('../public/charter/engine.js');
const ids=[0,1,2], levels=[0,.25,.5];
function paths(){
  let s=7;
  const draw=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296;
  return Array.from({length:200},()=>Array.from({length:20},()=>({
    order:ids.map(i=>[draw(),i]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),
    noise:ids.map(()=>.5*Math.sqrt(-2*Math.log(1-draw()))*Math.cos(2*Math.PI*draw()))
  })));
}
// Expected next budget, averaging all equally likely audit subsets. Gaming changes
// true output and recorded scores before the following allocation.
function nextValue(i,g,types,c,budget,base){
  const fund=Math.min(200,base+.55*types.reduce((a,t,j)=>a+t*(1-g[j])*budget[j],0));
  const B=.5*fund-c.n;
  let value=0;
  for(let k=0;k<3;k++){
    const scores=types.map((t,j)=>(j-k+3)%3<c.n?t:t+g[j]*(5-t));
    const share=(1-c.w)/3+c.w*scores[i]/(scores[0]+scores[1]+scores[2]);
    value+=B*share*((i-k+3)%3<c.n && g[i]>0?1-c.s:1);
  }
  return value/3;
}
function profile(previous,types,c,state,allocation){
  const g=previous.slice(),seen=new Set();
  for(;;){
    const key=g.join(',');
    if(seen.has(key))throw Error('Best-response cycle: '+key);
    seen.add(key);
    for(const i of ids){
      let best=0,max=-Infinity;
      for(const x of levels){
        g[i]=x;
        const v=nextValue(i,g,types,c,allocation.budget,.5*state.fund+allocation.forfeit+6);
        if(v>max+1e-9){max=v;best=x;}
      }
      g[i]=best;
    }
    if(g.join(',')===key)return g;
  }
}
const shocks=paths(),data={};
for(const school of ['LLL','HLL','HHL','HHH']){
 const types=[...school].map(x=>x==='H'?3:1);
 const rows=[];
 for(const w of [0,.5,1])for(const n of ids)for(const s of [0,.5,1]){
   const c=charter(w,n,s),utilities=[0,0,0];let W=0;
   for(const path of shocks){
     let state={fund:100,scores:[2,2,2],caught:[false,false,false]},g=[0,0,0];
     for(const [t,noise] of path.entries()){
       g=profile(g,types,c,state,allocate(state,c));
       const result=settle(state,c,types,g,noise),weight=.9**t/shocks.length;
       W+=weight*result.output.reduce((a,b)=>a+b,0);
       for(const i of ids)utilities[i]+=weight*result.budget[i];
       state=result.next;
     }
   }
   rows.push({charter:c,W,budgets:utilities});
 }
 data[school]=rows;
}
console.log('const CharterBenchmarks = '+JSON.stringify(data)+';');
