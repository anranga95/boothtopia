"use strict";
const el=id=>document.getElementById(id);
const initials={student:"S",professor:"P",bursar:"B"};
const floors={student:"C level · Classroom",professor:"Faculty offices",bursar:"Administrative offices"};
const elText=(id,value)=>{el(id).textContent=value;};
let cursor=0,timer=null,eye=false;
let scenario=scenarios[0], baseline=quarter, run=quarter;
const changes=new Map();
const edits=()=>changes.get(scenario.id) || {};
const sources={};
const menuRoles=["professor","bursar","student"];
const current=()=>run[cursor];
const keyWeeks=[2,3,7];
function stop(){clearInterval(timer);timer=null;}
function isLab(){return location.hash==="#lab";}
function updatePlayer(){
 elText("play",timer?"Ⅱ Pause":cursor===9?"▶ Replay":"▶ Play");
 el("back").disabled=cursor===0;el("next").disabled=cursor===9;
 el("week").value=cursor;
}
function advance(){cursor=Math.min(9,cursor+1);if(cursor===9)stop();paint();}
function play(){
 if(timer){stop();updatePlayer();return;}
 if(cursor===9)cursor=0;else cursor++;
 if(cursor<9)timer=setInterval(advance,2500);
 paint();
}
function seek(n){stop();cursor=n;paint();}
const counterStates=new WeakMap();
function countTo(node,target,format){
 const previous=counterStates.get(node);
 if(previous?.target===target)return;
 if(previous)cancelAnimationFrame(previous.frame);
 const from=previous?.value??target;
 const state={value:from,target,frame:0};
 counterStates.set(node,state);
 const start=performance.now();
 const duration=from===target||matchMedia("(prefers-reduced-motion: reduce)").matches?0:360;
 function tick(now){
   const t=duration?Math.min(1,Math.max(0,(now-start)/duration)):1;
   state.value=t===1?target:from+(target-from)*(1-(1-t)**3);
   node.textContent=format(state.value);
   if(t<1)state.frame=requestAnimationFrame(tick);
 }
 tick(start);
}
function transfer(role,to){
 const source=el("from-"+role).value, w=current();
 const from=w.menu[role].find(m=>m.id===source);
 if(!from||source===to||w.hours[role][source]<=from.floor)return;
 sources[scenario.id+cursor+role]=source;
 const key=w.index+"-"+role, plan=edits();
 (plan[key]??=[]).push({from:source,to});
 changes.set(scenario.id,plan);stop();run=resolveQuarter(scenario,plan);paint();
}
function setup(){
 for(const r of menuRoles){
   const card=document.createElement("article");card.className="floor-card "+r;card.id="card-"+r;
   card.innerHTML='<div class="move-head"><span class="badge '+r+'">'+initials[r]+'</span><div><small>'+floors[r]+'</small><h2>'+labels[r]+'</h2></div><div class="role-total"><small>To date</small><strong></strong></div></div><p class="role-impact"></p><div class="move-tools"><label>Move 1h from <select id="from-'+r+'" aria-label="Source activity for '+r+'"></select></label><small>Pick destination ↓</small></div><div class="move-grid"></div><p class="move-foot">Share of 40h · EV of next hour</p>';
   if(r==="professor")card.querySelector(".role-total").title="UChicago Booth Points";
   const selector=card.querySelector("select");
   selector.onchange=()=>{sources[scenario.id+cursor+r]=selector.value;stop();paint();};
   for(const m of quarter[0].menu[r]){
     const tile=document.createElement("button");tile.className="move-tile";tile.dataset.id=m.id;
     tile.innerHTML='<b></b><span></span><small></small>';tile.querySelector("b").textContent=m.label;
     tile.onclick=()=>transfer(r,m.id);card.querySelector(".move-grid").append(tile);
   }
   el("scores").append(card);
   const marker=document.createElement("button");marker.className="occupant "+r;marker.dataset.role=r;
   marker.innerHTML='<span>'+initials[r]+'</span><b></b>';marker.onclick=()=>{stop();updatePlayer();selector.focus();};
   el("cast").append(marker);
 }
 for(const category of new Set(scenarios.map(s=>s.category)))el("category").add(new Option(category,category));
 quarter.forEach((w,i)=>el("week").add(new Option("Week "+w.index+" of 10",i)));
 selectScenario(scenario.id);
}
function selectScenario(id){
 scenario=scenarios.find(s=>s.id===id);baseline=resolveQuarter(scenario);run=resolveQuarter(scenario,edits());
 el("category").value=scenario.category;el("run").replaceChildren(...scenarios.filter(s=>s.category===scenario.category).map(s=>new Option(s.name,s.id)));
 el("run").value=id;seek(0);
}
function entrance(){
 el("floortags").innerHTML=roles.map((r,i)=>'<div class="floorpin pin'+i+'"><b>'+ (eye?["40 h/wk","12 UCBP/paper","8h payroll"][i]:fmt(r,quarter[9].totals[r]))+'</b><small>'+labels[r]+'</small></div>').join("");
 el("entrance").classList.toggle("eyes",eye);elText("lens",eye?"▤ Payoff tags":"◉ Model lens");
}
const stillAtlas=new Image();
stillAtlas.src="assets/weekly-rooms.jpg";
stillAtlas.onload=()=>{if(isLab())paintStills(current());};
function paintStills(w){
 const col=keyWeeks.indexOf(w.index),baseline=quarter[cursor];
 const rooms=el("stills");
 el("scene-label").textContent=col<0||el("skin").value!=="illustrated"?"HARPER CENTER / SECTION":"WEEK "+w.index+" / ACTIVITY STILL";
 rooms.hidden=col<0||el("skin").value!=="illustrated"||!stillAtlas.naturalWidth;
 if(rooms.hidden)return;
 const cellW=stillAtlas.naturalWidth/3, cellH=stillAtlas.naturalHeight/3;
 for(const [row,role] of ["professor","bursar","student"].entries()){
   const canvas=rooms.querySelector('[data-floor="'+role+'"]');
   canvas.hidden=w.hours[role][baseline.focus[role]]===0;
   if(canvas.hidden)continue;
   canvas.width=680;canvas.height=role==="bursar"?168:228;
   // Keep the camera geometry of the base image; crop each atlas tile to its room.
   const cropH=Math.min(cellH,cellW*canvas.height/canvas.width);
   canvas.getContext("2d").drawImage(stillAtlas,col*cellW+2,row*cellH+(cellH-cropH)*(role==="bursar"?.34:.48),cellW-4,cropH-2,0,0,canvas.width,canvas.height);
 }
}
const stabilityCache=new WeakMap();
function paint(){
 const w=current();
 const saved=baseline[cursor];
 elText("phase","WEEK "+w.index+" · "+w.date);
 elText("headline",w.brief);
 elText("caption","Faculty: "+w.hours.professor.research+"h research, "+w.hours.professor.mentor+"h mentoring. Student: "+w.hours.student.recruit+"h recruiting, "+w.hours.student.study+"h study.");
 for(const r of menuRoles){
   const card=el("card-"+r),hours=w.hours[r],options=w.menu[r];
   countTo(card.querySelector(".role-total strong"),w.totals[r],v=>fmt(r,v));
   card.querySelector(".role-impact").textContent=w.impact[r];
   const selector=el("from-"+r);
   const removable=options.filter(m=>hours[m.id]>m.floor);
   const prev=sources[scenario.id+cursor+r];
   const donor=removable.find(m=>m.id===prev)??removable.reduce((a,b)=>hours[a.id]>=hours[b.id]?a:b);
   selector.replaceChildren(...removable.map(m=>new Option(m.label,m.id)));selector.value=donor.id;
   for(const m of options){
     const tile=card.querySelector('[data-id="'+m.id+'"]'),h=hours[m.id];
     const ev=marginal(m,h)-(r==="student"?25:0);
     tile.querySelector("span").textContent=number(100*h/HOURS)+"% · "+h+"h";
     tile.querySelector("small").textContent=m.id==="payroll"?"Required 8h":fmt(r,ev)+" / next h";
     tile.disabled=m.id===donor.id||m.id==="payroll";
     tile.title="Transfer 1h from "+donor.label+" to "+m.label;
     tile.classList.toggle("source",m.id===donor.id);
   }
   const marker=el("cast").querySelector('[data-role="'+r+'"]'),focus=options.find(m=>m.id===w.focus[r]);
   marker.querySelector("b").textContent=focus.label+" · "+number(100*hours[focus.id]/HOURS)+"%";
 }
 if(!stabilityCache.has(w))stabilityCache.set(w,improvingRoles(w,scenario,edits()));
 const improving=stabilityCache.get(w);
 elText("nash","Weekly Nash check · "+(improving.length?improving.map(r=>labels[r]).join(", ")+" can gain by moving 1h":"Stable to one-hour moves"));
 countTo(el("booth"),w.booth,money);
 elText("bridge",money(w.totals.student)+" student value · "+money(w.cashToDate)+" net funds · "+money(w.credit)+" research");
 const peak=Math.max(1,...run.map(q=>q.booth));
 el("trend").innerHTML=run.map((q,i)=>'<div><i style="height:'+(i<=cursor?Math.max(0,100*q.booth/peak):0)+'%"></i></div>').join("");
 const metrics=[["Student",saved.utility.student,w.utility.student,money],["Bursar",saved.utility.bursar,w.utility.bursar,money],["Booth",saved.weeklyBooth,w.weeklyBooth,money]];
 el("diff").innerHTML=metrics.map(([label,a,b,format])=>'<div><small>'+label+'</small><b>'+format(a)+' → '+format(b)+'</b><span>Δ '+(b>a?'+':'')+format(b-a)+'</span></div>').join("");
 const delta=(now,was)=> (now-was>0?"+":"")+(now-was)+"h";
 elText("comparison-note","Week "+w.index+" · Recruiting "+delta(w.hours.student.recruit,saved.hours.student.recruit)+" · fundraising "+delta(w.hours.bursar.fundraise,saved.hours.bursar.fundraise)+" · gifts "+money(saved.gifts)+" → "+money(w.gifts)+".");
 el("reset-plan").disabled=!Object.keys(edits()).length;
 paintStills(w);updatePlayer();
}
const chatDrafts=new Map();
function localMessages(){
 if(!chatDrafts.has(scenario.id))chatDrafts.set(scenario.id,quarter.map(()=>[]));
 return chatDrafts.get(scenario.id);
}
function renderChat(){
 const last=Number(el("chat-week").value);
 const feed=el("feed");
 feed.replaceChildren();
 for(const w of run.slice(0,last)){
   const heading=document.createElement("h3");
   heading.textContent="Week "+w.index+" · "+w.date+" · "+w.brief;
   feed.append(heading);
   for(const msg of [...w.messages,...localMessages()[w.index-1]]){
     const row=document.createElement("article");
     row.innerHTML='<span class="badge '+msg.role+'">'+initials[msg.role]+'</span><div><b>'+labels[msg.role]+'</b><small></small><p></p></div>';
     row.querySelector("small").textContent=msg.test?"Local test":"Scripted";
     row.querySelector("p").textContent=msg.text;
     feed.append(row);
   }
 }
 feed.scrollTop=feed.scrollHeight;
}
for(const w of quarter)el("chat-week").add(new Option("Week "+w.index,w.index));
el("chat-week").onchange=renderChat;
el("draft").oninput=()=>{el("send").disabled=!el("draft").value.trim();};
el("composer").onsubmit=e=>{
 e.preventDefault();
 const text=el("draft").value.trim();
 if(!text)return;
 localMessages()[Number(el("chat-week").value)-1].push({role:el("sender").value,text,test:true});
 el("draft").value="";el("send").disabled=true;renderChat();el("draft").focus();
};
function route(){
 stop();
 const chat=location.hash==="#chat";
 el("entrance").hidden=isLab()||chat;el("lab").hidden=!isLab();el("chat").hidden=!chat;
 el("panel-nav").hidden=!isLab()&&!chat;
 for(const link of el("panel-nav").children)link.setAttribute("aria-current",link.hash===location.hash?"page":"false");
 if(chat){el("chat-week").value=cursor+1;renderChat();}
 else if(isLab()){paint();}
 else{cursor=0;entrance();}
 window.scrollTo(0,0);
}
el("lens").onclick=()=>{eye=!eye;entrance();};el("play").onclick=play;el("next").onclick=()=>seek(Math.min(9,cursor+1));el("back").onclick=()=>seek(Math.max(0,cursor-1));el("week").onchange=e=>seek(+e.target.value);
el("category").onchange=e=>selectScenario(scenarios.find(s=>s.category===e.target.value).id);
el("run").onchange=e=>selectScenario(e.target.value);
el("notes-open").onclick=()=>{stop();updatePlayer();el("notes").showModal();};el("close").onclick=()=>el("notes").close();
document.addEventListener("keydown",e=>{
 if(!isLab()||el("notes").open||/BUTTON|SELECT|INPUT|A/.test(e.target.tagName)||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key===" "){e.preventDefault();play();}
 if(e.key==="ArrowRight")seek(Math.min(9,cursor+1));
 if(e.key==="ArrowLeft")seek(Math.max(0,cursor-1));
});
const skinAssets={
 illustrated:"assets/harper-illustrated-section.jpg",
 academic:"assets/harper-academic-section.jpg"
};
el("skin").onchange=()=>{
 const skin=el("skin").value;
 el("campus").src=skinAssets[skin];
 el("campus").closest(".map").dataset.skin=skin;paintStills(current());
};
el("reset-plan").onclick=()=>{changes.delete(scenario.id);run=baseline;seek(cursor);};
setup();window.addEventListener("hashchange",route);route();
