const CharterGame = (()=>{
// Alex Guman, BoothTopia II §§3–6. Roles are ordered Students, Faculty, Administration.
const units = ['Students','Faculty','Administration'];
const levels = [0, .25, .5];
const ids = [0, 1, 2];
const sum = xs => xs.reduce((a,b)=>a+b,0);
const charter = (w,n,s) => ({w,n,s});
const named = {
  'Equal':charter(0,0,0), 'Half merit':charter(.5,0,0), 'Naive merit':charter(1,0,0),
  'Compromise':charter(.5,1,1), 'Merit + 1 audit':charter(1,1,1), 'Audited merit':charter(1,2,1)
};
function title(c) {
  const match=Object.entries(named).find(([,v])=>v.w===c.w && v.n===c.n && (!c.n || v.s===c.s));
  return match?.[0] ?? (100*c.w+'% merit · '+c.n+' audits · '+100*c.s+'% sanction');
}
function random(seed) {
  let state=seed>>>0;
  return ()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return (state+.5)/4294967296;};
}
function shock(draw) {
  const order=ids.map(i=>[i,draw()]).sort((a,b)=>a[1]-b[1]).map(pair=>pair[0]);
  const noise=ids.map(()=>.5*Math.sqrt(-2*Math.log(draw()))*Math.cos(2*Math.PI*draw()));
  return {order,noise};
}
function allocate(state,c) {
  const B=.5*state.fund-c.n, scoreTotal=sum(state.scores);
  const gross=state.scores.map(score=>B*((1-c.w)/3+c.w*score/scoreTotal));
  const budget=gross.map((v,i)=>v*(1-c.s*Number(state.caught[i])));
  return {B,budget,forfeit:sum(gross)-sum(budget)};
}
function settle(state,c,types,gaming,draw) {
  const {B,budget,forfeit}=allocate(state,c);
  const audited=ids.map(i=>draw.order.slice(0,c.n).includes(i));
  const output=types.map((t,i)=>t*(1-gaming[i])*budget[i]);
  const scores=types.map((t,i)=>audited[i]?t:Math.max(.1,t+gaming[i]*(5-t)+draw.noise[i]));
  const caught=audited.map((hit,i)=>hit && gaming[i]>0);
  const fund=Math.min(200,.5*state.fund+forfeit+6+.55*sum(output));
  return {B,budget,forfeit,output,audited,next:{scores,caught,fund}};
}
function schoolCases(i,own,prob) {
  const peers=ids.filter(j=>j!==i);
  return [0,1,2,3].map(mask=>{
    const types=[own,own,own];let weight=1;
    peers.forEach((j,k)=>{const high=(mask>>k)&1;types[j]=high?3:1;weight*=high?prob[j]:1-prob[j];});
    return {types,weight};
  }).filter(x=>x.weight>0);
}
// Consequences of each action, conditional on the asker's supplied beliefs.
// Uniform audit draws enumerated exactly, score noise set to zero (Appendix A).
function options(i,state,c,cases,guess) {
  return levels.map(g=>{
    const gaming=guess.slice();gaming[i]=g;
    let budget=0,score=0,fund=0;
    for(const {types,weight} of cases)for(const start of ids){
      const draw={order:ids.map(j=>(j+start)%3),noise:[0,0,0]};
      const {next}=settle(state,c,types,gaming,draw);
      budget+=weight*allocate(next,c).budget[i]/3;score+=weight*next.scores[i]/3;fund+=weight*next.fund/3;
    }
    return {g,budget,score,fund,risk:g?c.n/3:0};
  });
}
// Common simulated draws across ballot options. The incumbent governs this term;
// each candidate takes effect next term. The projection holds stated actions fixed.
function projections(i,state,c,candidates,cases,gaming,paths) {
  return candidates.map(candidate=>{
    let budget=0,output=0,nextBudget=0;
    for(const {types,weight} of cases)for(const path of paths){
      let future=settle(state,c,types,gaming,path[0]).next;
      const p=weight/paths.length;
      for(let t=0;t<8;t++){
        const term=settle(future,candidate,types,gaming,path[t+1]);
        if(!t)nextBudget+=p*term.budget[i];
        budget+=p*.9**t*term.budget[i];output+=p*.9**t*sum(term.output);
        future=term.next;
      }
    }
    return {charter:candidate,budget,output,nextBudget};
  });
}
const best=rows=>rows.reduce((a,b)=>b.budget>a.budget+1e-8?b:a);
function simulate(config) {
  const {seed,school,rung}=config, draw=random(seed);
  const priority=shock(draw).order;
  const types=ids.map(i=>rung===1?1:school==='Draw'? (draw()<.5?3:1) : priority.indexOf(i)<school.split('H').length-1?3:1);
  let state={fund:100,scores:[2,2,2],caught:[false,false,false]};
  let c=rung<3?named['Naive merit']:config.charter;
  let totals=[0,0,0],W=0;
  const known=ids.map(()=>rung===1?1:null),audits=[0,0,0],hits=[0,0,0],lastGaming=[.25,.25,.25],history=[];
  for(let term=1;term<=20;term++){
    const projectionDraw=random(seed+Math.imul(term,7919));
    const paths=Array.from({length:12},()=>Array.from({length:9},()=>shock(projectionDraw)));
    const candidates=[c,...Object.values(named).filter(v=>title(v)!==title(c))];
    const decisions=ids.map(i=>{
      const pHigh=known.map((t,j)=>j===i?Number(types[i]===3):t===null?.5:Number(t===3));
      const cases=schoolCases(i,types[i],pHigh);
      const guess=lastGaming.slice();
      const menu=options(i,state,c,cases,guess);
      const gaming=best(menu).g;
      guess[i]=gaming;
      const ballot=rung===4?projections(i,state,c,candidates,cases,guess,paths):[];
      const favorite=ballot.length?best(ballot):null;
      const proposal=favorite && favorite.budget>ballot[0].budget+1e-8?favorite.charter:null;
      return {pHigh,guess,menu,gaming,ballot,proposal};
    });
    const votes=decisions.flatMap(({proposal},i)=>{
      if(!proposal)return [];
      const roll=decisions.map(d=>d.ballot.find(row=>row.charter===proposal).budget>d.ballot[0].budget+1e-8);
      return [{author:i,proposal,roll,count:roll.filter(Boolean).length}];
    });
    const winner=votes.reduce((win,v)=>v.count>=2 && (!win || v.count>win.count)?v:win,null);
    const gaming=decisions.map(d=>d.gaming);
    const result=settle(state,c,types,gaming,shock(draw));
    result.audited.forEach((hit,i)=>{if(hit){known[i]=types[i];audits[i]++;hits[i]+=Number(gaming[i]>0);lastGaming[i]=gaming[i];}});
    W+=sum(result.output);totals=totals.map((t,i)=>t+result.budget[i]);
    const ended=draw()>=.9?'Random stop':term===20?'20-term cap':null;
    history.push({term,state,charter:c,types,gaming,decisions,votes,winner,...result,totals,W,known:known.slice(),audits:audits.slice(),hits:hits.slice(),ended});
    if(ended)break;
    state=result.next;c=winner?.proposal ?? c;
  }
  return history;
}

return {units,levels,charter,named,title,allocate,settle,simulate};
})();
if(typeof module!=="undefined")module.exports=CharterGame;
