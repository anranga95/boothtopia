'use strict';
const {units,simulate,charter,named,title}=CharterGame;
const el=id=>document.getElementById(id);
const fmt=n=>n.toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:1});
const pct=n=>Math.round(100*n)+'%';
const schoolNames={Draw:'Random types',LLL:'All low',HLL:'One high',HHL:'Two high',HHH:'All high'};
const modes={1:'Score commons',2:'Hidden types',3:'Fixed charter',4:'Voting charter'};
let config={rung:4,school:'HLL',seed:17,charter:named['Merit + 1 audit']};
const query=new URLSearchParams(location.search);
const examples={uniform:{school:'LLL',seed:5},mixed:{school:'HLL',seed:4}};
if(Object.hasOwn(examples,query.get('case'))){
  config={...examples[query.get('case')],charter:named['Audited merit'],rung:query.get('rule')==='fixed'?3:4};
}
let run=[],cursor=0,timer=null;
function stop(){clearInterval(timer);timer=null;}
function load(){
  stop();cursor=0;run=simulate(config);
  el('term').replaceChildren(...run.map((t,i)=>new Option('Term '+t.term+' of '+run.length,i)));
  paint();
}
function paint(){
  const t=run[cursor], c=t.charter;
  el('run-name').textContent='Scripted · '+modes[config.rung]+' · '+schoolNames[config.school]+' · seed '+config.seed;
  el('value').textContent=fmt(t.W);
  el('growth').textContent=fmt(t.output.reduce((a,b)=>a+b,0))+' produced this term from '+fmt(t.B)+' available budget.';
  el('policy').textContent=pct(c.w)+' merit · '+c.n+' audits · '+pct(c.s)+' sanction';
  el('phase').textContent='TERM '+t.term+' / '+(t.ended??'CHARTER DECISION').toUpperCase();
  el('rule').textContent=t.winner?title(t.winner.proposal)+' passes':title(c)+' holds';
  el('event').textContent=t.winner?t.winner.count+' of 3 votes for the amendment. It takes effect if another term is played.':config.rung===4?(t.votes.length?'No amendment won a majority.':'No group proposed an amendment.'):'This run holds the charter fixed.';
  el('fund').textContent=fmt(t.state.fund)+' → '+fmt(t.next.fund);
  el('chart').innerHTML=run.slice(0,cursor+1).map(x=>'<i style="height:'+x.next.fund/2+'%" title="Term '+x.term+' · '+fmt(x.next.fund)+'"></i>').join('');
  el('pins').innerHTML=[1,2,0].map((i,k)=>'<span class="pin" style="top:'+ [45,65,86][k]+'%">'+units[i]+' · '+fmt(t.budget[i])+'</span>').join('');
  el('floors').innerHTML=[1,2,0].map((i,k)=>{
    const audit=t.audited[i]?(t.next.caught[i]?'Audit found gaming':'Clean audit'):'No audit';
    return '<article class="role" style="--role:'+['#475a70','#866341','#741e38'][k]+'"><div class="role-head"><h2>'+units[i]+'</h2><button data-unit="'+i+'">Decision ledger ↗</button></div><div class="metrics">'+
    [['Budget',t.budget[i]],['True output',t.output[i]],['New score',t.next.scores[i]],['Budget to date',t.totals[i]]].map(([label,v])=>'<div><small>'+label+'</small><b>'+fmt(v)+'</b></div>').join('')+
    '</div><p>Observer view · '+(t.types[i]===3?'High':'Low')+' productivity · '+pct(t.gaming[i])+' gaming · '+audit+'</p></article>';
  }).join('');
  el('back').disabled=cursor===0;el('next').disabled=cursor===run.length-1;
  el('play').textContent=timer?'Ⅱ Pause':cursor===run.length-1?'↻ Replay':'▶ Play';el('term').value=cursor;
}
function seek(i){stop();cursor=i;paint();}
el('next').onclick=()=>seek(cursor+1);el('back').onclick=()=>seek(cursor-1);
el('term').onchange=e=>seek(+e.target.value);
el('play').onclick=()=>{
  if(timer){stop();paint();return;}
  cursor=cursor===run.length-1?0:cursor+1;
  if(cursor<run.length-1)timer=setInterval(()=>{cursor++;if(cursor===run.length-1)stop();paint();},2200);
  paint();
};
function modal(html){stop();paint();el('content').innerHTML=html;el('dialog').showModal();}
el('close').onclick=()=>el('dialog').close();
function table(headers,rows){return '<div class="wide"><table><thead><tr>'+headers.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';}
el('ballot').onclick=()=>{
  const t=run[cursor];
  modal('<small>TERM '+t.term+' / PUBLIC RECORD</small><h2>Amendment ballot</h2>'+
    (t.votes.length?table(['Proposer','Charter',...units],t.votes.map(v=>[units[v.author],title(v.proposal),...v.roll.map(x=>x?'Yes':'No')])):'<p>'+ (config.rung===4?'No proposals this term.':'Voting is disabled in this fixed-charter run.')+'</p>')+
    '<p>Two yes votes pass an amendment. Most yes votes wins. Ties go to the earliest proposer in Students, Faculty, Administration order.</p><h3>Fund ledger</h3>'+
    table(['Retained fund','Returned sanctions','Inflow','Output return','Closing fund'],[[fmt(.5*t.state.fund),fmt(t.forfeit),'6.0',fmt(.55*t.output.reduce((a,b)=>a+b,0)),fmt(t.next.fund)]])+'<p>Audits cost '+fmt(t.charter.n)+' this term. The fund caps at 200.</p><h3>Public audit record</h3>'+
    table(['Group','Opening score','Budget withheld','Audit finding','Closing score'],units.map((u,i)=>[u,fmt(t.state.scores[i]),fmt(t.B*((1-t.charter.w)/3+t.charter.w*t.state.scores[i]/t.state.scores.reduce((a,b)=>a+b,0))-t.budget[i]),t.audited[i]?'Type '+t.types[i]+' · '+pct(t.gaming[i])+' gaming':'Unobserved',fmt(t.next.scores[i])]))+
    '<h3>Recent council record</h3>'+table(['Term','Incumbent','Proposals','Resolution'],run.slice(Math.max(0,cursor-5),cursor+1).map(x=>[x.term,title(x.charter),x.votes.length,x.winner?title(x.winner.proposal):'Hold']))+'<p><button id="download">Download scripted run (JSON)</button></p>');
 el('download').onclick=()=>{
   const url=URL.createObjectURL(new Blob([JSON.stringify({schema:'charter-v1',source:'scripted',config,terms:run},null,2)],{type:'application/json'}));
   const link=document.createElement('a');link.href=url;link.download='charter-seed-'+config.seed+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
};
el('floors').onclick=e=>{
 const btn=e.target.closest('[data-unit]');if(!btn)return;
 const i=Number(btn.dataset.unit),t=run[cursor],d=t.decisions[i],prev=run[cursor-1];
 modal('<small>TERM '+t.term+' / PRIVATE DECISION</small><h2>'+units[i]+'</h2><p>Gaming diverts budget from production into the score. This group selected '+pct(t.gaming[i])+'. Expected consequences below use only its pre-decision beliefs.</p>'+
 '<h3>Assumptions about peers</h3>'+table(['Peer','P(high)','Gaming share','P(games), audit reference'],units.flatMap((u,j)=>j===i?[]:[[u,pct(d.pHigh[j]),pct(d.guess[j]),pct((1+(prev?.hits[j]??0))/(2+(prev?.audits[j]??0)))]]))+
 '<h3>Own options under the incumbent charter</h3>'+table(['Gaming','P(caught)','Next score','Next budget','Next fund'],d.menu.map(x=>[pct(x.g),pct(x.risk),fmt(x.score),fmt(x.budget),fmt(x.fund)]))+
 (d.ballot.length?'<h3>Eight-term charter projections</h3>'+table(['Candidate','Next budget','Discounted budget','Discounted output'],d.ballot.map(x=>[title(x.charter),fmt(x.nextBudget),fmt(x.budget),fmt(x.output)]))+'<p>Assumes own gaming of '+pct(t.gaming[i])+' and the peer actions above throughout. Each option uses the same 12 sampled shock paths per possible type profile.</p>':''));
};
function select(label,id,options,value){
 return '<label>'+label+'<select id="'+id+'">'+options.map(([k,v])=>'<option value="'+k+'" '+(k==value?'selected':'')+'>'+v+'</option>').join('')+'</select></label>';
}
el('configure').onclick=()=>{
 const c=config.charter;
 modal('<small>SIMULATION DESIGN</small><h2>Run settings</h2><form id="settings">'+
 select('Game','rung',Object.entries(modes),config.rung)+select('School composition','school',Object.entries(schoolNames),config.school)+
 select('Initial merit weight','weight',[0,.5,1].map(v=>[v,pct(v)]),c.w)+select('Audits per term','audit',[0,1,2].map(v=>[v,v]),c.n)+
 select('Budget sanction','sanction',[0,.5,1].map(v=>[v,pct(v)]),c.s)+'<label>Random seed<input id="seed" type="number" required min="0" max="4294967295" step="1" value="'+config.seed+'"></label><p id="settings-note"></p><button>Run simulation</button></form>');
 function sync(){
   const r=Number(el('rung').value);for(const id of ['weight','audit','sanction'])el(id).disabled=r<3;
   el('school').disabled=r===1;
   el('settings-note').textContent=r<3?'Fixed naive merit with no audits. '+(r===1?'All three groups have public low productivity.':'Each group knows its own private productivity.'):'Choose any of the 27 starting charters. Matched seeds share the same initial school, shocks and stopping draws.';
 }
 el('rung').onchange=sync;sync();
 el('settings').onsubmit=e=>{e.preventDefault();config={rung:+el('rung').value,seed:+el('seed').value,school:el('school').value,charter:charter(+el('weight').value,+el('audit').value,+el('sanction').value)};el('dialog').close();load();};
};
el('notes').onclick=()=>modal('<small>MODEL NOTES / BOOTHTOPIA II</small><h2>How the Charter Game works</h2><p>Each group maximizes its cumulative budget. Booth measures cumulative true output in production units. Types are fixed at 1 or 3. The observer sees all types and actions. Other groups learn a peer’s type and gaming only through random audits.</p><h3>Allocation and production</h3><p>Half the fund is available each term, less one unit per audit. A charter blends equal shares with shares proportional to opening scores. A previous catch forfeits the charter’s sanction fraction of this term’s gross budget. Output equals type × (1 − gaming share) × budget.</p><p>Audits reveal type and reset the next score to type. An unaudited score equals type + gaming × (5 − type) + Gaussian noise (SD 0.5), floored at 0.1. Initial scores are 2, initial fund 100. Continuation probability is 0.9 with a cap of 20 terms. Realized totals use each played term once.</p><h3>Scripted policy for this fork</h3><p>Groups initially assign each peer a 50% chance of high productivity and forecast 25% gaming, replacing those assumptions with the most recent audit. They choose the gaming level with the highest expected next budget, breaking ties toward less gaming. In voting runs they compare the incumbent with six named charters using eight-term projections discounted at 0.9. A group proposes and supports a change only for a strict gain in its projected budget.</p><p>These are newly simulated, seeded runs. The design report’s benchmarks use a separate full-information scripted policy in Appendix A. The LLM Talk / Assume / Decide experiment is a subsequent stage.</p>');
load();
// Pairwise majority among the six report charters; utilities are the mean
// discounted budgets of the same type, averaging over role positions.
function fixedRow(school,c){
 return CharterBenchmarks[school].find(r=>r.charter.w===c.w && r.charter.n===c.n && (!c.n || r.charter.s===c.s));
}
function typeValue(school,type,c){
 const values=fixedRow(school,c).budgets.filter((_,i)=>school[i]===type);
 return values.reduce((a,b)=>a+b,0)/values.length;
}
function majority(school,prior){
 const choices=Object.keys(named);
 function preference(type,c){
   if(!prior)return typeValue(school,type,c);
   const schools=type==='H'?['HLL','HHL','HHH']:['LLL','HLL','HHL'];
   return schools.reduce((v,s,i)=>v+[.25,.5,.25][i]*typeValue(s,type,c),0);
 }
 return choices.find(a=>choices.every(b=>a===b || [...school].filter(t=>preference(t,named[a])>preference(t,named[b])+1e-7).length>=2))??'No pairwise winner';
}
function landscape(school){
 const rows=Object.entries(named).map(([name,c])=>[name,fmt(fixedRow(school,c).W)]);
 const best=CharterBenchmarks[school].reduce((a,b)=>a.W>=b.W?a:b);
 el('landscape').innerHTML='<p>Output-maximizing charter among 27 settings: <b>'+title(best.charter)+'</b>.</p>'+
 table(['Fixed charter','Discounted true output'],rows)+'<h3>Which rule wins a majority?</h3>'+table(['Full information','Own type + priors only'],[[majority(school,false),majority(school,true)]])+
 '<p>Each type votes for its own expected budget in head-to-head comparisons of the six named charters. With prior beliefs, each peer independently has a 50% chance of high productivity.</p>';
}
el('bench').onclick=()=>{
 const s=config.school==='Draw'?'HLL':config.school;
 modal('<small>APPENDIX A / SCRIPTED BENCHMARK</small><h2>Which charter produces the most?</h2><p>Compare rules under the same 200 seeded paths per school and charter. The benchmark uses full-information, iterated best responses, 20 terms and 0.9 discounting. The live replay uses private beliefs and random stopping.</p>'+
 select('School composition','bench-school',Object.entries(schoolNames).filter(([s])=>s!=='Draw'),s)+'<div id="landscape"></div>');
 landscape(s);el('bench-school').onchange=e=>landscape(e.target.value);
};
