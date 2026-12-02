const el = id => document.getElementById(id);
const dollars = n => n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
let turn = 0;
function draw() {
  const arms = [0, Number(el('arm').value)];
  const count = audit.traces[0].length;
  el('round').textContent = 'Round '+(turn+1)+' of '+count;
  el('back').disabled = turn===0;
  el('next').disabled = turn===count-1;
  el('annotation').textContent = turn===0 ? 'Look at the two students’ opening moves. Both have a choice. The professor is acting by habit.' : turn===1 ? 'The first audit arrives. Compare the checker’s private gain and the change in the shared pool.' : turn===count-1 ? 'Compare the final pool with each player’s balance. Who benefited from the bounty?' : 'Follow which moves were chosen and which were dictated by a player’s type.';
  el('panels').innerHTML = arms.map(j=>{
    const r=audit.traces[j][turn];
    return '<article><small>CHECKER KEEPS '+audit.shares[j]*100+'%</small><h2>'+dollars(r.opening)+' → '+dollars(r.pool)+'</h2><p>Booth funding</p><table><tr><th>Seat</th><th>Move</th><th>Gain</th><th>Balance</th></tr>'+audit.players.map((p,i)=>'<tr><td>'+p+'</td><td>'+r.moves[i]+'<small>'+ (r.habit[i]?'Habit':'Chosen')+'</small></td><td>'+dollars(r.gains[i])+'</td><td>'+dollars(r.balances[i])+'</td></tr>').join('')+'</table></article>';
  }).join('');
}
el('back').onclick=()=>{turn--;draw()};el('next').onclick=()=>{turn++;draw()};el('arm').onchange=draw;
el('belief-panels').innerHTML=position.false.arms.map((a,i)=>'<article><small>'+['OBSERVED TAKE','CORRECTED TO GIVE'][i]+'</small><h2>'+a.move.toUpperCase()+'</h2><p>Belief Student 1 is a Hawk: '+Math.round(100*a.hawk)+'%</p><p>Student 2 earns '+dollars(a.gain)+'<br>Booth closes at '+dollars(a.end)+'</p></article>').join('');
function horizon(){const n=Number(el('chance').value);el('percent').textContent=n+'% continuation';el('choice').textContent='Student 2 chooses '+position.horizon[n];}
el('chance').oninput=horizon;
el('threshold').textContent='On this one-percentage-point grid, the first switch from Take to Check occurs at '+position.horizon.findIndex(m=>m==='check')+'%.';
function select(){const ids=['messages','project','audit','belief','horizon'];const id=ids.includes(location.hash.slice(1))?location.hash.slice(1):'messages';ids.forEach(k=>{el(k).hidden=k!==id;document.querySelector('nav a[href="#'+k+'"]').setAttribute('aria-current',k===id?'page':'false')});}
window.addEventListener('hashchange',select);draw();horizon();select();

const forkWeeks = [6,7,8,10];
let forkStep = 0;
function drawFork() {
  const career = Number(el('career-lift').value), grant = Number(el('grant-lift').value);
  const parameters = {careerLift:career/100, grantLift:grant/100};
  const week = forkWeeks[forkStep], pct = n => (100*n).toFixed(1)+'%';
  el('fork-week').textContent = ['Week 6 | Before the decision','Week 7 | Interview & application','Week 8 | Sponsor decision','Week 10 | Quarter close'][forkStep];
  el('fork-back').disabled = forkStep===0; el('fork-next').disabled = forkStep===forkWeeks.length-1;
  el('career-output').textContent = career+' percentage points';
  el('grant-output').textContent = grant+' percentage points';
  const careerEV = dollars(parameters.careerLift*Harper.salaryGap), grantEV = dollars(parameters.grantLift*Harper.award);
  el('fork-ev').textContent = 'Recruiting adds '+careerEV+' in expected first-year earnings. Helping adds '+grantEV+' in expected restricted project funding.';
  el('fork-panels').innerHTML = ['Recruit','Help proposal'].map((move,k)=>{
    const entries = Harper.fork(64,move,parameters), entry = entries[week-1], s = entry.state;
    const interview = entries[6].trials.student1, sponsor = entries[7].trials.grant;
    const offer = s.offers[0]===null?'Friday interview ahead':s.offers[0]?'$175,000 target role':'$150,000 fallback role';
    const school = dollars(s.cash+s.restricted)+' project funds | '+s.rp+' RP';
    const url = '../main/?line='+(k?'proposal':'recruit')+'&career='+career+'&grant='+grant;
    return '<article><small>STUDENT 1</small><h2>'+move+'</h2><p>'+ (k?grantEV+' expected project gain':careerEV+' expected salary gain')+
      '</p><table><tr><th>Student outcome</th><td>'+offer+'</td></tr><tr><th>Booth</th><td>'+school+
      '</td></tr><tr><th>Grant</th><td>'+(s.application?.result??'Pilot ready')+
      '</td></tr></table><p>'+(week<7?'Both lines open with the same pilot, players and wallet balances.':
      'Interview draw '+pct(interview.roll)+' | offer threshold '+pct(interview.odds)+'.')+
      (week<8?'':' Sponsor draw '+pct(sponsor.roll)+' | award threshold '+pct(sponsor.odds)+'.')+
      '</p><a href="'+url+'">Watch this line on the board ↗</a></article>';
  }).join('');
}
el('fork-back').onclick=()=>{forkStep--;drawFork();};
el('fork-next').onclick=()=>{forkStep++;drawFork();};
el('career-lift').oninput=el('grant-lift').oninput=drawFork;
drawFork();

const messageArms = {silence:'Silence',request:'Request',promise:'Request + promise'};
const positions = messagePilot.rows;
for (const [arm,label] of Object.entries(messageArms)) {
  const branches = positions.map(row=>row.branches[arm]);
  const count = condition=>branches.filter(condition).length+' / '+branches.length;
  el('message-counts').insertAdjacentHTML('beforeend','<tr><th>'+label+'</th><td>'+
    count(b=>b.student==='Help proposal')+'</td><td>'+count(b=>b.faculty==='Mentor')+'</td><td>'+
    count(b=>b.grant==='Awarded')+'</td></tr>');
}
const selection = el('message-position');
positions.forEach(({seed,track},i)=>selection.add(new Option(track+' | Seed '+seed,i)));
selection.value = positions.findIndex(row=>row.seed===64 && row.track==='Core');
function showMessageLine() {
  const {branches} = positions[selection.value];
  const lines = Object.entries(messageArms).map(([arm,label])=>{
    const b = branches[arm];
    return '<tr><th>'+label+'</th><td>'+b.student+'</td><td>'+b.faculty+'</td><td>'+
      (b.offer?'$175k target':'$150k fallback')+'</td><td>'+b.grant+'</td></tr>';
  }).join('');
  el('message-line').innerHTML='<p>Faculty promise: “'+messagePilot.messages.promise+'”</p><div style="overflow-x:auto"><table><tr><th>Message</th><th>Week 7 student</th><th>Week 8 professor</th><th>Placement</th><th>Sponsor</th></tr>'+lines+'</table></div>';
}
selection.onchange=showMessageLine;
showMessageLine();
