'use strict';
const notes = {
  Core:['Consulting & banking','Recruiting and case prep take priority.'],
  Industry:['Industry careers','Build expertise and contacts in finance, marketing, operations, energy or accounting.'],
  Dreamer:['Startups, VC & PE','Seek introductions and help turn faculty research into a proposal.'],
  Chief:['Tenured chairholder','Use research time and pilot funding to advance a paper.'],
  Associate:['Faculty pursuing tenure','Balance writing with teaching and student mentoring.']
};
let picks=['Core','Industry','Chief','Associate'];
function refresh(){
  document.querySelectorAll('#seats article').forEach((card,i)=>{
    const name=picks[i], [subtitle,description]=notes[name];
    card.querySelector('h3').textContent=name;
    card.querySelector('strong').textContent=subtitle;
    card.querySelector('p').textContent=description;
  });
  document.querySelector('#start').href='./?'+new URLSearchParams({cast:picks.join(',')})+'#board';
}
Harper.labels.forEach((label,i)=>{
  const card=document.createElement('article');
  const pool=Harper.tracks[i<2?0:1];
  card.innerHTML='<div class="identity">'+(i<2?'<i class="avatar badge-student'+(i+1)+'">S'+(i+1)+'</i>':'<img class="avatar" alt="" src="faculty-'+(i-1)+'.jpg">')+'<h2>'+label+'</h2></div><div class="carousel"><button>‹</button><h3 aria-live="polite"></h3><button>›</button></div><strong></strong><p></p>';
  card.querySelectorAll('button').forEach((button,j)=>{
    button.setAttribute('aria-label',(j?'Next':'Previous')+' track for '+label);
    button.onclick=()=>{picks[i]=pool[(pool.indexOf(picks[i])+(j?1:-1)+pool.length)%pool.length];refresh();};
  });
  document.querySelector('#seats').append(card);
});
document.querySelector('#shuffle').onclick=()=>{picks=Harper.assignProfiles(crypto.getRandomValues(new Uint32Array(1))[0]);refresh();};
refresh();
