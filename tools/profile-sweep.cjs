// Same role assignments, decision uniforms and outcome draws in each policy arm.
const H = require('../public/main/game.js');
const assert = require('node:assert/strict');
for (const policy of ['uniform','context','personality']) {
  let rp=0, placements=0, awards=0, applications=0, funds=0;
  for(let seed=1;seed<=1024;seed++){
    const game=H.newGame(seed);
    while(game.history.length<10){
      if(game.turn===4){ H.advance(game); continue; }
      const odds=H.moveOdds(game,policy);
      assert(Math.abs(1-odds.reduce((sum,o)=>sum+o.probability,0))<1e-10);
      const move=H.randomMove(game,policy);
      assert(odds.some(o=>o.name===move && o.probability>0));
      H.advance(game,move);
    }
    const s=game.state;
    rp+=s.rp; placements+=s.offers.filter(Boolean).length; applications+=Number(Boolean(s.application));
    awards+=Number(s.application?.result==='Awarded'); funds+=s.cash+s.restricted;
  }
  console.log(policy,{quarters:1024,placements,applications,awards,meanRP:rp/1024,meanFunds:funds/1024});
}
