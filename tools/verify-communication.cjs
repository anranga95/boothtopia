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
