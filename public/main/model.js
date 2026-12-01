// Deterministic policy for a four-hour discretionary block. All surprises are
// drawn before any treatment runs, so policy choices cannot change the calendar.
const MainLab = (() => {
 const roles=['Professor','Administration','Student'];
 const projects=[
   {name:'Industry field study',pair:[0,2],build:['Design the field study','Coordinate with the firm','Interview field partners']},
   {name:'Research donor briefing',pair:[0,1],build:['Present research findings','Pitch the donor','Prepare case evidence']},
   {name:'Scholarship showcase',pair:[1,2],build:['Coach student presenters','Secure a scholarship sponsor','Present a student project']}
 ];
 const conditions=[
   {name:'Hidden · talk',visible:false,talk:true},
   {name:'Hidden · silent',visible:false,talk:false},
   {name:'Visible · talk',visible:true,talk:true},
   {name:'Visible · silent',visible:true,talk:false}
 ];
 const moves=['Use','Build','Recover'];
 const sum=a=>a.reduce((x,y)=>x+y,0);
 function calendar(seed){
   let s=seed>>>0;
   function random(){
     let z=s=(s+0x6d2b79f5)>>>0;
     z=Math.imul(z^(z>>>15),z|1);z^=z+Math.imul(z^(z>>>7),z|61);
     return ((z^(z>>>14))>>>0)/4294967296;
   }
   return Array.from({length:10},()=>({project:projects[Math.floor(random()*3)],cards:roles.map(()=>({
     deadline:random()<.28,late:random()<.14,trip:random()<.2
   }))}));
 }
 function choose(scores){return moves[scores.indexOf(Math.max(...scores))];}
 function simulate(draws,condition,overrides={}){
   let fund=100,energy=[3,3,3],totals=[0,0,0],life=[0,0,0];
   const promises=[0,0,0],kept=[0,0,0];
   return draws.map(({project,cards},index)=>{
     const opening=fund,required=project.pair;
     // Public commitments use morning information. Late deadlines arrive after talk.
     const pledged=cards.map((c,i)=>condition.talk && required.includes(i) && !c.deadline && energy[i]>0);
     const decisions=roles.map((role,i)=>{
       const card=cards[i],peers=required.filter(j=>j!==i);
       const forecast=(withPromises)=>peers.reduce((q,j)=>{
         let p=condition.visible?(cards[j].deadline||cards[j].late?.18:.70):.54;
         if(withPromises && pledged[j]){
           const reliability=(kept[j]+2)/(promises[j]+3);
           p+=(1-p)*reliability;
         }
         return q*p;
       },1);
       const q=forecast(true),baseUse=[6,7,5][i]*opening/100;
       const premium=(card.deadline||card.late)?[5,5,6][i]:0;
       const successReward=[13,14,12][i],xp=2+(card.trip?5:0);
       const rest=1.5*(3-energy[i]);
       const scores=[baseUse+premium,q*successReward,xp+rest];
       const policyMove=choose(scores);
       const chosen=overrides[index]?.[i];
       const manual=moves.includes(chosen);
       const move=manual?chosen:policyMove;
       const checks=[
         {factor:'Promise',scores:[scores[0],forecast(false)*successReward,scores[2]]},
         {factor:'Deadline',scores:[baseUse,scores[1],scores[2]]},
         {factor:'Life XP',scores:[scores[0],scores[1],rest]}
       ].map(test=>({...test,move:choose(test.scores)}));
       return {role,move,manual,policyMove,scores,q,xp,rest,successReward,checks,energy:energy[i],card,pledged:pledged[i]};
     });
     const success=required.every(i=>decisions[i].move==='Build');
     const uses=decisions.filter(d=>d.move==='Use').length;
     fund=opening*(1-.1*uses+(success?.2:0));
     decisions.forEach((d,i)=>{
       const recover=d.move==='Recover';
       d.realized=d.move==='Use'?d.scores[0]:recover?d.scores[2]:success?d.successReward:0;
       life[i]+=recover?d.xp:0;totals[i]+=d.realized;
       energy[i]=recover?Math.min(3,energy[i]+2):Math.max(0,energy[i]-1);
       if(d.pledged){promises[i]++;if(d.move==='Build')kept[i]++;}
     });
     return {week:index+1,project,decisions,opening,fund,success,totals:[...totals],life:[...life],uses};
   });
 }
 function summary(run){
   const end=run.at(-1);
   return {projects:run.filter(w=>w.success).length,fund:end.fund,life:sum(end.life),totals:end.totals};
 }
 return {roles,conditions,moves,calendar,simulate,summary};
})();
if(typeof module!=='undefined')module.exports=MainLab;
