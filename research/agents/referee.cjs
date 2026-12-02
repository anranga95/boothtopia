// One JSON request and response per line. Python owns the agents; the board owns the rules.
const readline = require('node:readline');
const H = require('../../public/main/game.js');
let game;

function position(ledger=null) {
  if (game.history.length===10) return {finished:true, ledger, state:game.state};
  const seat = H.order[game.turn];
  const context = H.moveOdds(game,'context');
  const options = H.moveOdds(game).map(({name,probability},i)=>({
    name, prior:probability, context:context[i].probability,
    detail:H.info(game,seat,name).detail, ev:H.decisionEV(game,seat,name)
  }));
  return {
    ledger, decisionDraw:H.decisionDraw(game), cast:game.profiles,
    observation:{seat:H.roles[seat], profile:game.profiles[seat], state:game.state,
      committed:Object.fromEntries(H.roles.map((role,i)=>[role,game.selected[i]])),
      terms:game.parameters, options}
  };
}

function request(msg) {
  if (msg.op==='start') {
    game=H.newGame(msg.seed,msg.terms);
    if (msg.cast) {
      if (msg.cast.length!==4 || msg.cast.some((p,i)=>!H.tracks[i<2?0:1].includes(p))) throw Error('Invalid lineup');
      game.profiles=msg.cast;
    }
    if (msg.week7) {
      // Replay the published highlight opening through the other three seats in week 7.
      const script=H.fork(msg.seed,'Recruit',msg.terms);
      for (let week=1;week<=7;week++) {
        for (const i of H.order) {
          if (week===7 && i===0) break;
          H.advance(game,script[week-1].moves[i]);
        }
        if (week<7) H.advance(game);
      }
    }
    return {...position(),opening:game.history};
  }
  if (msg.op!=='move' || !game || game.history.length===10) throw Error('No open decision');
  const turn=game.turn;
  H.advance(game,msg.move);
  if (game.turn===turn) throw Error('Illegal move');
  if (game.turn<4) return position();
  H.advance(game);
  return position(game.history.at(-1));
}

const input = readline.createInterface({input:process.stdin});
input.on('line',line=>{
    try { console.log(JSON.stringify(request(JSON.parse(line)))); }
    catch(error) { console.log(JSON.stringify({error:error.message})); }
});
