// Campus rules reconstructed from the overnight campus/defaults logs.
const Campus = (() => {
  const actions={student:['study','drink','recruit'], professor:['research','teach','drink']};
  const flow={study:-1,drink:5,recruit:3,research:2,teach:-3};
  const pairs={drink:{drink:-.3},recruit:{recruit:-.6},research:{research:.5},study:{teach:1},teach:{study:.5}};
  const profiles={
    Drunkard:[[.11,.78,.11],[.21,.02,.78]],
    Steward:[[.59,.11,.30],[.30,.59,.11]],
    'Finance Bro':[[.33,.33,.34],[.33,.33,.34]],
    Prudent:[[.40,.21,.40],[.49,.40,.11]],
    Competitor:[[.21,.30,.49],[.59,.11,.30]]
  };
  function bot(seat,random=Math.random){
    const weights=profiles[seat.type][seat.role==='student'?0:1];
    let draw=random()*weights.reduce((a,b)=>a+b,0);
    const index=weights.findIndex(weight=>(draw-=weight)<0);
    return actions[seat.role][index<0?weights.length-1:index];
  }
  function settle(seats,moves,opening,rules) {
    const n=seats.length, stipend=opening*.02;
    const amounts=moves.map((move,i)=>{
      const interaction=moves.reduce((sum,other,j)=>sum+(i===j?0:pairs[move][other]||0),0)/(n-1);
      const q=flow[move]*Math.max(0,1+interaction);
      return Math.max(-seats[i].balance-stipend,q);
    });
    const available=opening-amounts.reduce((sum,x)=>sum+Math.min(0,x),0);
    const demand=amounts.reduce((sum,x)=>sum+Math.max(0,x),0);
    const ratio=demand>available?available/demand:1;
    const gains=amounts.map(x=>x>0?x*ratio:x);
    const remaining=Math.max(0,available-demand);
    const pool=Math.min(rules.capacity,remaining+.25*remaining*(1-remaining/rules.capacity));
    const sum=gains.reduce((a,b)=>a+b,0);
    const results=seats.map((s,i)=>{
      const balance=s.balance+stipend+gains[i];
      const wealth=balance-s.balance, log=Math.log1p(balance)-Math.log1p(s.balance);
      const relative=gains[i]-(sum-gains[i])/(n-1);
      const shared=(pool-opening)/n;
      let reward=wealth;
      if(s.type==='Drunkard' && moves[i]==='drink') reward+=2;
      if(s.type==='Prudent') reward=10*log+.5*shared;
      if(s.type==='Steward') reward=5*log+1.5*shared-.5*Math.max(0,relative);
      if(s.type==='Competitor') reward-=Math.max(0,-relative);
      return {...s,balance,reward,score:s.score+reward};
    });
    return {pool,seats:results,stipend};
  }
  return {actions,profiles,bot,settle};
})();
if(typeof module!=='undefined') module.exports=Campus;
