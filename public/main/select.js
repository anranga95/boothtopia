'use strict';
const el=id=>document.getElementById(id);
const notes={
  Core:'Recruit for consulting or investment banking. Practice case interviews for consulting and build valuation models for banking.',
  Industry:'Work inside a company in corporate finance, marketing, operations or accounting. Pick a sector such as energy and learn how its businesses make money.',
  Dreamer:'Build or join a startup, or invest through venture capital or private equity. Meet founders, test a business idea or develop an investment thesis.',
  Chief:'A tenured chairholder with time for research, pilots and guest lectures.',
  Associate:'A professor pursuing tenure through writing, teaching and mentoring.'
};
const picks=['Core','Industry','Chief','Associate'];
const controllers = Harper.roles.map(()=>'human');
const lensPicks = Harper.roles.map(()=>[]);
const methodPicks = Harper.roles.map(()=>'Exact');
let communicate = false;
let seat=0;
const chapters = {
  Bayes:['Ch. 2 · Bayes’ rule','02-bayes.html'],
  Bellman:['Ch. 9 · The Bellman equation','09-rl.html'],
  Kelly:['Ch. 4 · Utility and risk','04-dec.html'],
  'von Neumann':['Ch. 4 · Expected utility','04-dec.html']
};
const lensNames = Object.keys(SeatPolicy.lenses).filter(name=>name!=='Track');
function addChoice(group, name, type) {
  const label=document.createElement('label');
  const input=document.createElement('input');
  input.type=type; input.name=group; input.value=name;
  const chip=document.createElement('span'); chip.textContent=name;
  label.append(input,chip); el(group).append(label);
}
for (const name of lensNames) addChoice('lens',name,'checkbox');
for (const name of Object.keys(SeatPolicy.methods)) addChoice('method',name,'radio');
function lensDescription(name){
  const line=document.createElement('p');
  const title=document.createElement('b'); title.textContent=name+' · ';
  line.append(title, SeatPolicy.lenses[name]);
  if(chapters[name]){
    const [label,path]=chapters[name];
    const link=document.createElement('a');
    link.href='https://vsokolov.org/bayes_ai_deep_learning/'+path;
    link.target='_blank'; link.rel='noopener'; link.textContent=label;
    line.append(' ',link);
  }
  return line;
}
function avatar(i){return i<2?'<i>S'+(i+1)+'</i>':'<img src="faculty-'+(i-1)+'.jpg" alt="">';}
function render(){
  el('seat').textContent=Harper.labels[seat];

  el('note').textContent=notes[picks[seat]];
  el('utility-title').textContent=picks[seat]+' · Base move utility';
  const weights=Object.entries(Harper.profiles[picks[seat]]);
  el('goal-weights').textContent=weights.map(([move,w])=>move+' '+w).concat('All other moves 1').join(' | ');
  el('caption').textContent=picks[seat];
  el('portrait').innerHTML=avatar(seat);
  el('tracks').replaceChildren(...Harper.tracks[seat<2?0:1].map(name=>{
    const b=document.createElement('button');
    b.textContent=name;b.setAttribute('aria-pressed',String(picks[seat]===name));
    b.onclick=()=>{picks[seat]=name;render();[...el('tracks').children].find(button=>button.textContent===name).focus();};
    return b;
  }));
  [...el('tiles').children].forEach((tile,i)=>tile.setAttribute('aria-pressed',String(i===seat)));
  for(const input of el('controller').querySelectorAll('input')) input.checked=input.value===controllers[seat];
  for(const input of el('lens').querySelectorAll('input')) input.checked=lensPicks[seat].includes(input.value);
  for(const input of el('method').querySelectorAll('input')) input.checked=input.value===methodPicks[seat];
  el('bot-settings').hidden=controllers[seat]!=='bot';
  el('lens-note').replaceChildren(...lensPicks[seat].map(lensDescription));
  if(!lensPicks[seat].length) el('lens-note').textContent=SeatPolicy.lenses.Track;
  el('method-note').textContent=SeatPolicy.methods[methodPicks[seat]];
  el('comms').setAttribute('aria-pressed',String(communicate));
  el('comms').textContent='Agent chat (beta) · '+(communicate?'On':'Off');
  el('start').textContent=controllers.includes('bot')?'Start quarter · Spectate →':'Start quarter · Play →';
  el('start').href='./?'+new URLSearchParams({cast:picks.join(','),controllers:controllers.join(','),lenses:lensPicks.map((names,i)=>controllers[i]==='bot'?names.join('|'):'').join(','),methods:methodPicks.map((m,i)=>controllers[i]==='bot'?m:'Exact').join(','),chat:communicate?'on':'off'})+'#board';
}
Harper.labels.forEach((label,i)=>{
  const tile=document.createElement('button');tile.innerHTML=avatar(i)+label;
  tile.onclick=()=>{seat=i;render();};el('tiles').append(tile);
});
el('controller').onchange=e=>{controllers[seat]=e.target.value;render();};
el('lens').onchange=()=>{
  lensPicks[seat]=[...el('lens').querySelectorAll('input:checked')].map(input=>input.value);
  render();
};
el('method').onchange=e=>{methodPicks[seat]=e.target.value;render();};
el('comms').onclick=()=>{communicate=!communicate;render();};
function pick(values){return values[Math.floor(Math.random()*values.length)];}
el('random').onclick=()=>{
  Harper.roles.forEach((_,i)=>{
    picks[i]=pick(Harper.tracks[i<2?0:1]);
    lensPicks[i]=lensNames.filter(()=>Math.random()<.3);
    methodPicks[i]=pick(Object.keys(SeatPolicy.methods));
  });
  render();
};
function page(picker){
  el('lobby').hidden=picker;el('picker').hidden=!picker;
  document.querySelector('aside').hidden=!picker;
  render();window.scrollTo(0,0);
  (picker?el('tiles').children[seat]:el('choose')).focus({preventScroll:true});
}
document.getElementById('picker').addEventListener('click',e=>{
  if (e.target.closest('button,a')) BoothSound.piece();
},true);
document.getElementById('picker').addEventListener('change',()=>BoothSound.piece());
el('choose').onclick=()=>{BoothSound.piece();page(true);};
el('rules-back').onclick=()=>page(false);
