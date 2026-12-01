'use strict';
const {roles,conditions,moves,simulate,summary,calendar}=MainLab;
const $=id=>document.getElementById(id), f=n=>n.toFixed(1);
const individualActions=['Write a research paper','Fund student awards','Interview for a job'];
const factors=['Promise','Deadline','Life XP'];
const edits=conditions.map(()=>({}));
let draws=[],lastSettlement='';
let runs=[],week=0,mode=0,timer=null,selected=null;
function stop(){clearInterval(timer);timer=null;}
function configure(){
 if(!$('seed').value || !$('seed').checkValidity()){$('seed').reportValidity();return;}
 stop();week=0;selected=null;
 edits.forEach((_,i)=>edits[i]={});
 draws=calendar(Number($('seed').value));
 runs=conditions.map(c=>simulate(draws,c));paint();
}
function selectWeek(i){stop();week=i;selected=null;paint();}
function table(headers,rows){return '<table><thead><tr>'+headers.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table>';}
function row(cells,active){return '<tr class="'+(active?'active':'')+'">'+cells.map(c=>'<td>'+c+'</td>').join('')+'</tr>';}
function flips(run,factor){
 return run.flatMap((w,j)=>w.decisions.flatMap((d,i)=>d.checks.filter(t=>!d.manual && t.move!==d.move && (!factor||t.factor===factor)).map(t=>({j,i,t}))));
}
// Coordinates locate each tile's center as a percentage of the board.
const spaces=[
 {name:'Faculty Office',action:'Use',x:35,y:21,art:'50% 0%'},
 {name:'Funding Office',action:'Use',x:64,y:21,art:'100% 0%'},
 {name:'Career Fair',action:'Use',x:20,y:51,art:'0% 0%'},
 {name:'Winter Garden',action:'Build',x:50,y:51,art:'0% 100%'},
 {name:'Lakefront',action:'Recover',x:65,y:81,art:'50% 100%'},
 {name:'Sponsor',action:'Match',x:80,y:51,art:'100% 100%'}
];
$('hexes').innerHTML=spaces.map((s,i)=>'<div class="hex hex-'+i+'" style="left:'+s.x+'%;top:'+s.y+'%;--art:'+s.art+'"><div><b>'+s.name+'</b><small>'+s.action+'</small></div></div>').join('');
$('pins').innerHTML=roles.map((r,i)=>'<button class="piece piece-'+i+'" data-role="'+i+'" type="button">'+['P','A','S'][i]+'</button>').join('');
function paintBoard(w){
 const destinations=w.decisions.map((d,i)=>d.move==='Use'?i:d.move==='Build'?3:4);
 destinations.forEach((tile,i)=>{
   const spot=spaces[tile],members=roles.map((_,j)=>j).filter(j=>destinations[j]===tile);
   const piece=$('pins').children[i];
   piece.style.left=(spot.x+(members.indexOf(i)-(members.length-1)/2)*5.7)+'%';
   piece.style.top=(spot.y+9)+'%';
   piece.title=roles[i]+' at '+spot.name+' · inspect card';
   piece.setAttribute('aria-label',piece.title);
 });
 const token=$('match-token'),amount=f(w.opening*.2);
 token.textContent=amount;
 token.setAttribute('aria-label','Sponsor match '+amount+(w.success?' collected at the Winter Garden':' held at Sponsor'));
 token.title=token.getAttribute('aria-label');
 token.dataset.earned=String(w.success);
 const settlement=[$('seed').value,mode,week,w.success,amount].join('/');
 if(lastSettlement!==settlement){
   token.getAnimations().forEach(anim=>anim.cancel());
   if(w.success && !matchMedia('(prefers-reduced-motion: reduce)').matches)
     token.animate([{left:'80%'},{left:'80%',offset:.25},{left:'50%'}],{duration:850,easing:'ease-in-out'});
   lastSettlement=settlement;
 }
}
function playerCard(decision, i, project){
 const {role,move,scores,card}=decision;
 const actions=[individualActions[i],project.build[i],card.trip?'Take a trip':'Take personal time'];
 const buttons=moves.map((category,j)=>{
   const selected=category===move;
   return `<button data-player="${i}" data-move="${category}" aria-pressed="${selected}" class="${selected?'picked':''}">
     <small>${category}</small><strong>${actions[j]}</strong><em>${f(scores[j])} expected pts</em>
   </button>`;
 }).join('');
 const deadline=card.deadline?(i===2?'Interview deadline':'Calendar deadline'):card.late?(i===2?'Late interview deadline':'Late deadline'):'Open calendar';
 const commitment=decision.pledged?(move==='Build'?'Promise kept':'Promise broken'):'No promise';
 const partner=project.pair.includes(i)?'Required partner':'Supporting role';
 const choice=decision.manual?'Your move':'Played';
 return `<article class="agent" tabindex="-1" id="player-${i}" style="--accent:${['#46586e','#866341','#741e38'][i]}">
   <h2><i class="rolecoin piece-${i}">${['P','A','S'][i]}</i>${role}<span>${partner}</span></h2>
   <p>${deadline} · Energy ${decision.energy}/3 · ${commitment}</p>
   <div class="scores" role="group" aria-label="${role} moves">${buttons}</div>
   <p>${choice}: ${actions[moves.indexOf(move)]} · Earned ${f(decision.realized)} pts · ${Math.round(decision.q*100)}% chance required peers build${decision.manual?' · Script chose '+decision.policyMove:''}</p>
 </article>`;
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
 paintBoard(w);
 const edited=Object.keys(edits[mode]).length>0;
 $('undo').disabled=!edited;
 $('hand-state').textContent=edited?'PLAYER HANDS · YOUR RUN':'PLAYER HANDS · SCRIPTED RUN';
 $('rounds').innerHTML=run.map((_,i)=>'<button data-week="'+i+'" aria-label="Week '+(i+1)+'" aria-current="'+(i===week?'step':'false')+'">'+(i+1)+'</button>').join('');
 $('cards').innerHTML=w.decisions.map((decision,i)=>playerCard(decision,i,w.project)).join('');
 $('jumps').innerHTML=factors.map((factor,k)=>'<button data-factor="'+k+'" '+(flips(run,factor).length?'':'disabled')+'>'+factor+' flips ('+flips(run,factor).length+') →</button>').join('');
 const events=flips(run).filter(e=>e.j===week);
 const show=selected??events[0];
 if(show){
   const d=w.decisions[show.i],test=show.t;
   $('detail').textContent='Week '+w.week+' · '+d.role+' chose '+d.move+' ('+f(d.scores[moves.indexOf(d.move)])+'). Without '+({Promise:'the incoming promise signal',Deadline:'their deadline premium','Life XP':'their Life XP reward'}[test.factor])+', '+d.move+' scores '+f(test.scores[moves.indexOf(d.move)])+' and '+test.move+' wins ('+f(test.scores[moves.indexOf(test.move)])+').';
 }else $('detail').textContent='No single tested input flips a move this week.';
 $('paired').innerHTML=table(['Condition',...roles,'Match','Closing fund'],runs.map((r,k)=>row(['<button data-mode="'+k+'">'+conditions[k].name+(Object.keys(edits[k]).length?' *':'')+'</button>',...r[week].decisions.map(d=>d.move),r[week].success?'Earned':'Missed',f(r[week].fund)],k===mode)));
}
$('jumps').onclick=e=>{
 const b=e.target.closest('[data-factor]');if(!b)return;
 const items=flips(runs[mode],factors[+b.dataset.factor]);
 const current=items.findIndex(x=>selected&&x.j===selected.j&&x.i===selected.i&&x.t.factor===selected.t.factor);
 selected=current>=0?items[(current+1)%items.length]:items.find(x=>x.j>=week)||items[0];
 stop();week=selected.j;paint();
};
$('rounds').onclick=e=>{const b=e.target.closest('[data-week]');if(b)selectWeek(+b.dataset.week);};
$('pins').onclick=e=>{const b=e.target.closest('[data-role]');if(b){stop();paint();$('player-'+b.dataset.role).focus();}};
$('cards').onclick=e=>{
 const b=e.target.closest('[data-move]');if(!b)return;
 const i=Number(b.dataset.player);
 (edits[mode][week]??={})[i]=b.dataset.move;
 stop();selected=null;runs[mode]=simulate(draws,conditions[mode],edits[mode]);paint();
 $('cards').querySelector('[data-player="'+i+'"][data-move="'+b.dataset.move+'"]').focus({preventScroll:true});
};
$('undo').onclick=()=>{stop();selected=null;edits[mode]={};runs[mode]=simulate(draws,conditions[mode]);paint();};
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
