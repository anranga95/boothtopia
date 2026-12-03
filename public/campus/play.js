'use strict';
const el=id=>document.getElementById(id);
const num=id=>el(id).valueAsNumber;
const fmt=n=>n.toFixed(2);
const cap=s=>s[0].toUpperCase()+s.slice(1);
const defaults={student:['Drunkard','Steward','Finance Bro','Competitor'],professor:['Drunkard','Prudent']};
const choices=new Map();
let seats=[], rules, pool, round, moves, latest=null, phase;
function optionList(values,current,label,set){
  const select=document.createElement('select');
  select.setAttribute('aria-label',label);
  values.forEach(v=>select.add(new Option(v,v)));select.value=current;
  select.onchange=()=>set(select.value);
  return select;
}
function roster(){
  const result=[];
  for(const [role,count] of [['student',num('students')],['professor',num('faculty')]]){
    for(let i=0;i<Math.min(24,Math.floor(count));i++){
      const id=(role==='student'?'S':'P')+(i+1);
      if(!choices.has(id)) choices.set(id,{id,role,type:defaults[role][i%defaults[role].length],controller:'Human'});
      result.push(choices.get(id));
    }
  }
  return result;
}
function setup(){
  const players=roster();
  el('table-count').textContent=players.length+' seats at Harper Center';
  el('lineup').replaceChildren(...players.map(s=>{
    const row=document.createElement('div');row.className='line';
    row.append(s.id+' · '+cap(s.role),optionList(Object.keys(Campus.profiles),s.type,s.id+' personality',v=>s.type=v),
      optionList(['Human','Local bot'],s.controller,s.id+' controller',v=>s.controller=v));
    return row;
  }));
}
for(const [id,controller] of [['all-bots','Local bot'],['all-human','Human']]){
  el(id).onclick=()=>{roster().forEach(s=>s.controller=controller);setup();};
}
el('students').oninput=el('faculty').oninput=setup;setup();
function summarizeRules(){
  el('pool-summary').textContent='Start with '+el('opening').value+' points. The pool regrows up to '+el('capacity').value+' and collapses below '+el('floor').value+'.';
}
el('custom-rules').oninput=summarizeRules;
el('custom-rules').addEventListener('invalid',()=>el('custom-rules').open=true,true);
summarizeRules();
el('setup').onsubmit=e=>{
  e.preventDefault();
  const lineup=roster();pool=num('opening');
  rules={capacity:num('capacity'),floor:num('floor'),stop:num('stop')/100};
  const error=lineup.length<2?'Choose at least two players.':pool<rules.floor || pool>rules.capacity?'Choose an opening pool between the collapse threshold and capacity.':'';
  el('error').textContent=error;if(error)return;
  seats=lineup.map(s=>({...s,balance:10,score:0}));
  latest=null;round=1;el('setup').hidden=true;el('board').hidden=false;window.scrollTo(0,0);begin();
};
function begin(){
  moves=seats.map(s=>s.controller==='Local bot'?Campus.bot(s):null);
  phase='choose';render();
}
function settle(){
  const previous=pool;
  const result=Campus.settle(seats,moves,pool,rules);
  seats=result.seats;pool=result.pool;
  latest={previous,moves:moves.slice(),stipend:result.stipend};
  phase=pool<rules.floor?'collapse':Math.random()<rules.stop?'stopped':'result';
  render();
}
const hints={study:'Give 1',teach:'Give 3',drink:'Take 5',research:'Take 2',recruit:'Take 3'};
function render(){
  const choosing=phase==='choose', next=moves.indexOf(null), actor=seats[next];
  el('pool').textContent=fmt(pool);el('turn').textContent=round;el('threshold').textContent=fmt(rules.floor);
  const meter=el('fill').parentElement;
  meter.setAttribute('aria-valuemin',0);meter.setAttribute('aria-valuemax',rules.capacity);meter.setAttribute('aria-valuenow',pool);
  meter.setAttribute('aria-valuetext',fmt(pool)+' points of '+fmt(rules.capacity)+', collapse below '+fmt(rules.floor));
  el('fill').style.width=Math.min(100,100*pool/rules.capacity)+'%';
  el('floor-mark').style.left=(100*rules.floor/rules.capacity)+'%';
  el('lock-count').textContent=choosing?moves.filter(Boolean).length+' / '+seats.length+' locked':seats.length+' moves revealed';
  el('settled').hidden=choosing;
  if(!choosing) el('settled').textContent='Round '+round+' settled';
  el('actions').replaceChildren();
  el('status').textContent=choosing?(actor?'Pass to '+actor.id+' · '+actor.type:'All moves locked'):phase==='collapse'?'The campus pool collapsed':phase==='stopped'?'Game ended on the random stop':'Round '+round+' settled';
  el('prompt').textContent=choosing?(actor?'Choose one move privately. Exact transfers depend on what everyone does.':'Reveal the simultaneous moves to settle this round.'):'Pool '+fmt(latest.previous)+' → '+fmt(pool)+' | Stipend '+fmt(latest.stipend)+' per seat';
  if(choosing && actor) for(const move of Campus.actions[actor.role]){
    const b=document.createElement('button');b.className=['teach','study'].includes(move)?'give':'take';b.textContent=cap(move)+' · '+hints[move];b.onclick=()=>{moves[next]=move;render();};el('actions').append(b);
  }
  el('advance').hidden=choosing?Boolean(actor):phase!=='result';
  el('advance').textContent=choosing?'Reveal moves →':'Next round →';
  const cards=seats.map((s,i)=>{
    const card=document.createElement('article');
    card.className='seat '+s.role;
    card.classList.toggle('active',choosing && next===i);
    const badge=document.createElement('i');badge.className='token';badge.textContent=s.id;
    const h=document.createElement('h3');h.textContent=cap(s.role)+' '+s.id.slice(1);
    const state=document.createElement('strong');
    state.className='move-state';
    state.textContent=choosing?(moves[i]?'Locked':next===i?'Your turn':'Waiting'):cap(latest.moves[i]);
    if(!choosing) state.classList.add(['teach','study'].includes(latest.moves[i])?'give':'take');
    const metrics=document.createElement('dl');
    for(const [name,value] of [['Balance',s.balance],['Score',s.score]]){
      const group=document.createElement('div'), label=document.createElement('dt'), number=document.createElement('dd');
      label.textContent=name;number.textContent=fmt(value);group.append(label,number);metrics.append(group);
    }
    const delta=document.createElement('p');delta.textContent=choosing?s.controller:'Round reward '+(s.reward>0?'+':'')+fmt(s.reward);
    card.append(badge,h,state,metrics,delta);return card;
  });
  const middle=Math.ceil(cards.length/2);
  el('left-seats').replaceChildren(...cards.slice(0,middle));
  el('right-seats').replaceChildren(...cards.slice(middle));
}
el('advance').onclick=()=>{if(phase==='choose' && !moves.includes(null))settle();else if(phase==='result'){round++;begin();}};
el('reset').onclick=()=>{el('board').hidden=true;el('setup').hidden=false;window.scrollTo(0,0);};
