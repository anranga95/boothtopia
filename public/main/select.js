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
let seat=0;
function avatar(i){return i<2?'<i>S'+(i+1)+'</i>':'<img src="faculty-'+(i-1)+'.jpg" alt="">';}
function render(){
  el('seat').textContent=Harper.labels[seat];
  el('track').textContent=picks[seat];
  el('note').textContent=notes[picks[seat]];
  el('caption').textContent=picks[seat];
  el('portrait').innerHTML=avatar(seat);
  el('tracks').replaceChildren(...Harper.tracks[seat<2?0:1].map(name=>{
    const b=document.createElement('button');
    b.textContent=name;b.setAttribute('aria-pressed',String(picks[seat]===name));
    b.onclick=()=>{picks[seat]=name;render();[...el('tracks').children].find(button=>button.textContent===name).focus();};
    return b;
  }));
  [...el('tiles').children].forEach((tile,i)=>tile.setAttribute('aria-pressed',String(i===seat)));
  el('start').href='./?'+new URLSearchParams({cast:picks.join(',')})+'#board';
}
Harper.labels.forEach((label,i)=>{
  const tile=document.createElement('button');tile.innerHTML=avatar(i)+label;
  tile.onclick=()=>{seat=i;render();};el('tiles').append(tile);
});
el('choose').onclick=()=>{el('lobby').hidden=true;el('picker').hidden=false;render();el('tracks').firstChild.focus();};
