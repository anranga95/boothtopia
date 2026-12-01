'use strict';
const {roles,conditions,moves,simulate,summary,calendar}=MainLab;
const $=id=>document.getElementById(id), f=n=>n.toFixed(1);
const names=[['Paper','Mentor / design','Personal time'],['Fund awards','Sponsor outreach','Personal time'],['Recruit','Fieldwork','Life XP']];
const factors=['Promise','Deadline','Life XP'];
let runs=[],week=0,mode=0,timer=null,selected=null;
function stop(){clearInterval(timer);timer=null;}
function configure(){
 if(!$('seed').value || !$('seed').checkValidity()){$('seed').reportValidity();return;}
 stop();week=0;selected=null;
 const draws=calendar(Number($('seed').value));
 runs=conditions.map(c=>simulate(draws,c));paint();
}
function selectWeek(i){stop();week=i;selected=null;paint();}
function table(headers,rows){return '<table><thead><tr>'+headers.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table>';}
function row(cells,active){return '<tr class="'+(active?'active':'')+'">'+cells.map(c=>'<td>'+c+'</td>').join('')+'</tr>';}
function flips(run,factor){
 return run.flatMap((w,j)=>w.decisions.flatMap((d,i)=>d.checks.filter(t=>t.move!==d.move && (!factor||t.factor===factor)).map(t=>({j,i,t}))));
}
function paint(){
 const run=runs[mode],w=run[week],pledges=w.decisions.filter(d=>d.pledged).map(d=>d.role);
 $('condition').value=mode;$('week').value=week;$('back').disabled=!week;$('next').disabled=week===9;
 $('play').textContent=timer?'Ⅱ Pause':week===9?'↻ Replay':'▶ Play';
 $('phase').textContent='WEEK '+w.week+' / '+(w.success?'MATCH EARNED':'MATCH MISSED');
 $('project').textContent=w.project.name;$('partners').textContent='Required partners: '+w.project.pair.map(i=>roles[i]).join(' + ')+'.';
 $('promises').textContent=conditions[mode].talk?'Morning promises to build: '+(pledges.join(', ')||'none')+'.':'Silent condition · no morning promises.';
 $('fund').textContent=f(w.opening)+' → '+f(w.fund);
 $('receipt').textContent=w.uses+' Use × '+f(.1*w.opening)+' spent · '+f(w.success?.2*w.opening:0)+' sponsor match.';
 $('pins').innerHTML=w.decisions.map((d,i)=>'<b style="top:'+ [45,65,86][i]+'%">'+d.role+' · '+d.move+'</b>').join('');
 $('cards').innerHTML=w.decisions.map((d,i)=>'<article class="agent" style="--accent:'+['#46586e','#866341','#741e38'][i]+'"><h2>'+d.role+'<span>'+d.move+' · '+names[i][moves.indexOf(d.move)]+'</span></h2><p>'+ (d.card.deadline?'Calendar deadline':d.card.late?'Late deadline':'Open calendar')+' · '+(d.card.trip?'Personal opportunity · ':'')+'Energy '+d.energy+'/3 · '+(d.pledged?(d.move==='Build'?'Promise kept':'Promise broken'):'No promise')+'</p><div class="scores">'+moves.map((m,j)=>'<span class="'+(d.move===m?'picked':'')+'">'+m+' '+f(d.scores[j])+'</span>').join('')+'</div><p>Expected move payoffs · '+Math.round(d.q*100)+'% chance required peers build · earned '+f(d.realized)+'</p></article>').join('');
 $('jumps').innerHTML=factors.map((factor,k)=>'<button data-factor="'+k+'" '+(flips(run,factor).length?'':'disabled')+'>'+factor+' flips ('+flips(run,factor).length+') →</button>').join('');
 const events=flips(run).filter(e=>e.j===week);
 const show=selected??events[0];
 if(show){
   const d=w.decisions[show.i],test=show.t;
   $('detail').textContent='Week '+w.week+' · '+d.role+' chose '+d.move+' ('+f(d.scores[moves.indexOf(d.move)])+'). Without '+({Promise:'the incoming promise signal',Deadline:'their deadline premium','Life XP':'their Life XP reward'}[test.factor])+', '+d.move+' scores '+f(test.scores[moves.indexOf(d.move)])+' and '+test.move+' wins ('+f(test.scores[moves.indexOf(test.move)])+').';
 }else $('detail').textContent='No single tested input flips a move this week.';
 $('paired').innerHTML=table(['Condition',...roles,'Match','Closing fund'],runs.map((r,k)=>row(['<button data-mode="'+k+'">'+conditions[k].name+'</button>',...r[week].decisions.map(d=>d.move),r[week].success?'Earned':'Missed',f(r[week].fund)],k===mode)));
}
$('jumps').onclick=e=>{
 const b=e.target.closest('[data-factor]');if(!b)return;
 const items=flips(runs[mode],factors[+b.dataset.factor]);
 const current=items.findIndex(x=>selected&&x.j===selected.j&&x.i===selected.i&&x.t.factor===selected.t.factor);
 selected=current>=0?items[(current+1)%items.length]:items.find(x=>x.j>=week)||items[0];
 stop();week=selected.j;paint();
};
function selectMode(k){mode=k;stop();selected=null;paint();}
$('paired').onclick=e=>{const b=e.target.closest('[data-mode]');if(b)selectMode(+b.dataset.mode);};
$('condition').replaceChildren(...conditions.map((c,i)=>new Option(c.name,i)));
$('week').replaceChildren(...Array.from({length:10},(_,i)=>new Option('Week '+(i+1),i)));
$('condition').onchange=e=>selectMode(+e.target.value);$('seed').onchange=configure;
$('back').onclick=()=>selectWeek(week-1);$('next').onclick=()=>selectWeek(week+1);$('week').onchange=e=>selectWeek(+e.target.value);
$('play').onclick=()=>{if(timer){stop();paint();return;}selected=null;week=week===9?0:week+1;if(week<9)timer=setInterval(()=>{week++;selected=null;if(week===9)stop();paint();},2300);paint();};
$('rules').onclick=()=>{stop();paint();$('dialog').showModal();};$('close').onclick=()=>$('dialog').close();
$('aggregate').innerHTML=table(['Condition','Projects / 10','Closing fund','Life XP','Private payoffs'],MainSweep.rows.map(r=>row([r.condition,f(r.projects),f(r.fund),f(r.life),r.totals.map(f).join(' / ')],false)));
configure();
