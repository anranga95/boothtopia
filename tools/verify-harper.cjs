const assert = require('node:assert/strict');
const H = require('../public/main/game.js');
let offers=0, grants=0, both=0;
for (let seed=1;seed<=1024;seed++) {
  const a=H.fork(seed,'Recruit'), b=H.fork(seed,'Help proposal');
  assert.deepEqual(a.slice(0,6),b.slice(0,6));
  assert.equal(a[6].trials.student1.roll,b[6].trials.student1.roll);
  assert.equal(a[7].trials.grant.roll,b[7].trials.grant.roll);
  const x=a[6].state.offers[0]!==b[6].state.offers[0];
  const y=a[7].state.restricted!==b[7].state.restricted;
  offers+=x; grants+=y; both+=x&&y;
  for (const line of [a,b]) {
    assert.equal(line[5].state.cash,800);
    const end=line.at(-1).state;
    assert.equal(end.rp,end.offers.filter(Boolean).length+end.presented+end.returning);
    assert.deepEqual(end.wallets,[100,90,100,100]);
    assert.equal(H.payoff(end,1,'Industry'),-10+(end.offers[1]?25000:0));
    assert.equal(H.payoff(end,2,'Chief'),2*end.presented+Number(end.offers[0]));
    assert.equal(H.payoff(end,3,'Associate'),Number(end.presented)+2*end.offers[1]);
    assert.equal(end.restricted,end.application.result==='Awarded'?2500:0);
  }
}
assert.deepEqual([offers,grants,both],[21,211,4]);
const control=H.fork(64,'Recruit',{careerLift:0,grantLift:0});
const variant=H.fork(64,'Help proposal',{careerLift:0,grantLift:0});
for (const [i,entry] of variant.entries()) {
  assert.equal(entry.state.restricted,control[i].state.restricted);
  assert.deepEqual(entry.state.offers,control[i].state.offers);
}
for(let seed=1;seed<=100;seed++){
  const g=H.newGame(seed);
  for(let step=0;step<50;step++) H.advance(g,g.turn<4?H.randomMove(g):undefined);
  assert.equal(g.history.length,10);
  for(const e of g.history) {
    assert(e.state.cash>=0 && e.state.restricted>=0);
    assert(e.state.wallets.every(n=>n>=0));
  }
}
console.log('Verified 1,024 matched forks, neutral lifts and 100 complete random quarters.');
