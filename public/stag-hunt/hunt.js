// One binary choice per actor for a four-hour block. Bit order: professor, bursar, student.
const actors=[
 {name:"Professor",solo:"Write paper",joint:"Design field study",safe:4,miss:1,win:9},
 {name:"Bursar",solo:"Renew donor gift",joint:"Secure sponsorship",safe:250,miss:-100,win:900},
 {name:"Student",solo:"Prep for interviews",joint:"Run field interviews",safe:160,miss:40,win:400}
];
const committed=(profile,i)=>Boolean(profile & (1<<i));
function outcome(profile){
 const utilities=actors.map((a,i)=>committed(profile,i)?(profile===7?a.win:a.miss):a.safe);
 const research=profile===7?800:committed(profile,0)?50:240;
 return {utilities,booth:utilities[1]+utilities[2]+research,research};
}
const dollars=n=>n.toLocaleString("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0});
const format=(i,n)=>i===0?Number(n.toFixed(1))+" UCBP":dollars(n);
const el=id=>document.getElementById(id);
let profile=0;
function paint(){
 const result=outcome(profile),gain=actors.filter((a,i)=>outcome(profile^(1<<i)).utilities[i]>result.utilities[i]);
 el("booth").textContent=dollars(result.booth);
 el("status").textContent=gain.length?"Can gain by switching alone · "+gain.map(a=>a.name).join(", "):"Pure Nash equilibrium · "+(profile===7?"Field study funded":"Independent work");
 el("roles").innerHTML=actors.map((a,i)=>'<article class="role"><b>'+a.name+'</b><strong>'+format(i,result.utilities[i])+'</strong><div class="choices">'+[a.solo,a.joint].map((label,j)=>'<button data-profile="'+(j?profile|(1<<i):profile&~(1<<i))+'" aria-pressed="'+(committed(profile,i)===Boolean(j))+'">'+label+'</button>').join('')+'</div></article>').join('');
 el("pins").innerHTML=actors.map((a,i)=>'<b class="pin" style="top:'+ [45,65,87][i]+'%">'+(committed(profile,i)?a.joint:a.solo)+'</b>').join('');
 el("cube").innerHTML=[0,1].map(b=>'<table><caption>Bursar · '+(b?'Sponsor':'Renew gift')+'</caption><tr><th>P ↓ / S →</th><th>Prep</th><th>Field</th></tr>'+[0,1].map(p=>'<tr><th>'+(p?'Design':'Paper')+'</th>'+[0,1].map(s=>{const n=p+2*b+4*s;return '<td><button data-profile="'+n+'" aria-pressed="'+(n===profile)+'">'+dollars(outcome(n).booth)+'</button></td>'}).join('')+'</tr>').join('')+'</table>').join('');
}
function belief(){
 const q=Number(el("trust").value)/100;
 el("chance").textContent=Math.round(q*100)+"%";
 el("estimate").textContent="Field study EV at this belief · "+actors.map((a,i)=>a.name+" "+format(i,q*a.win+(1-q)*a.miss)+" (solo "+format(i,a.safe)+")").join(" · ");
}
document.addEventListener("click",e=>{const btn=e.target.closest("button[data-profile]");if(btn){profile=Number(btn.dataset.profile);paint();}});
el("trust").oninput=belief;paint();belief();
