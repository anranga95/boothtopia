const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const context = vm.createContext({structuredClone});
for (const file of ['game','lobby-models','seat-policy']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../public/main',file+'.js'),'utf8'),context);
}
const [H,P]=vm.runInContext('[Harper,SeatPolicy]',context);
const setup=H.roles.map(()=>({lens:'Bayes',method:'Exact',bot:true}));
let changed=0, same=0;
for(let seed=1;seed<=32;seed++){
  const game=H.newGame(seed);
  for(let week=1;week<=10;week++){
    const on=structuredClone(game);
    for(let turn=0;turn<4;turn++){
      const message=P.request(on,true);
      assert.equal(P.request(on,false),null);
      assert.equal(P.request(on,true,()=>false),null);
      if(message){
        const probability=m=>P.odds(on,setup,m).find(o=>o.name===message.name).probability;
        assert(probability(message)>probability(null));
        assert.notEqual(message.sender,message.seat);
      }
      const quiet=P.move(game,setup), heard=P.move(on,setup,message);
      quiet===heard?same++:changed++;
      H.advance(game,quiet);H.advance(on,heard);
    }
    H.advance(game);H.advance(on);
  }
}
assert(changed && same);
console.log('320 matched weeks verified:',changed,'changed choices and',same,'unchanged.');

// With the same public history, each selected lens contributes its own weight.
const position=H.newGame(9);
for(let week=0;week<2;week++){
  for(const move of ['Teach','Teach','Study','Study']) H.advance(position,move);
  H.advance(position);
}
function relativeWeight(lenses,move){
  const params=new URLSearchParams({controllers:'bot,bot,bot,bot', lenses:Array(4).fill(lenses).join(',')});
  const odds=P.odds(position,P.read(params));
  return odds.find(o=>o.name===move).probability/odds.find(o=>o.name==='Write paper').probability;
}
const base=relativeWeight('Track','Teach');
assert(Math.abs(relativeWeight('Ramanujan','Teach')/base-1.5)<1e-10);
const bayes=relativeWeight('Bayes','Teach');
assert.notEqual(bayes,base);
assert(Math.abs(relativeWeight('Bayes|Ramanujan','Teach')/bayes-1.5)<1e-10);
assert.equal(relativeWeight('Bayes|Ramanujan','Teach'),relativeWeight('Ramanujan|Bayes|Bayes','Teach'));
