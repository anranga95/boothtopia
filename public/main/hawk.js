'use strict';
const {roles,menus,order,newGame,advance,randomMove,info} = Harper;
const money = n => n.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
const el = id => document.getElementById(id);
const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
const params = new URLSearchParams(location.search);
const line = params.get('line');
const scripted = ['recruit','proposal'].includes(line);
const setup = scripted ? null : SeatPolicy.read(params);
const chat = !scripted && params.get('chat')==='on';
function requestFor(game, spectator) {
  return SeatPolicy.request(game, chat, i=>spectator || setup?.[i].bot);
}
const cast = (params.get('cast') || '').split(',');
const custom = cast.length===4 && cast.every((v,i)=>Harper.tracks[i<2?0:1].includes(v));
const arriving = !scripted && (custom || params.get('start')==='random');
let mode = arriving && !setup?.some(seat=>seat.bot) ? 'play' : 'spectate', paused = scripted || params.get('compare')==='1', timer;
function createRun(seed, parameters) {
  const game = newGame(seed,parameters);
  if (custom && !scripted) game.profiles = cast.slice();
  return game;
}
function lift(key, base, maximum) {
  const raw = params.get(key), value = Number(raw);
  return raw !== null && raw !== '' && Number.isInteger(value) && value >= 0 && value <= maximum ? value / 100 : base;
}
function simulate(seed, branch) {
  const game = createRun(seed, branch ? {careerLift:lift('career',.02,10),grantLift:lift('grant',.20,50)} : Harper.defaults);
  game.scripted = Boolean(branch);
  const script = branch ? Harper.fork(seed,branch==='proposal'?'Help proposal':'Recruit',game.parameters) : null;
  const frames = [structuredClone(game)];
  while (game.history.length < 10) {
    const seat = order[game.turn];
    advance(game,seat === undefined ? undefined : script ? script[game.history.length].moves[seat] : SeatPolicy.move(game,setup,requestFor(game,true)));
    frames.push(structuredClone(game));
  }
  return frames;
}
const requestedSeed=params.get('seed');
const openingSeed = scripted ? 64 : /^\d{1,10}$/.test(requestedSeed || '') && Number(requestedSeed)<=0xffffffff ? Number(requestedSeed) : newSeed();
let frames = simulate(openingSeed,scripted ? line : null);
let cursor = scripted ? 33 : 0;
const games = {spectate:frames[cursor], play:createRun(openingSeed)};
function stampWeek(week) {
  const stamp = el('week-stamp');
  stamp.textContent = 'WEEK '+week+' SETTLED';
  stamp.getAnimations().forEach(animation=>animation.cancel());
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  stamp.animate([
    {opacity:0, scale:still?'1':'1.35'},
    {opacity:1, scale:'1', offset:.16},
    {opacity:1, scale:'1', offset:.76},
    {opacity:0, scale:'1'}
  ], {duration:1250,easing:'ease-out'});
}
function clearStamp() {
  el('week-stamp').getAnimations().forEach(animation=>animation.cancel());
  el('week-stamp').textContent='';
}
function seek(frame, pause) {
  if (frame===cursor+1 && games.spectate.turn<4) {
    if (frames[frame].turn===4) BoothSound.register();
    else BoothSound.piece();
  }
  clearPair();
  cursor = frame; paused = pause; games.spectate = frames[cursor]; render(); schedule();
}
for (const [i, role] of roles.entries()) {
  for (const [name,type] of menus[i]) {
    const button = document.createElement('button');
    button.className = 'move ' + type.toLowerCase();
    button.innerHTML = '<b>'+name+'</b><span>'+type+'</span><small></small>';
    button.onclick = () => { if(mode==='play' && order[games.play.turn]===i) takeTurn(name); };
    el(role).append(button);
  }
  const stats = document.createElement('div');
  stats.id = role+'-stats'; stats.className = 'seat-stats';
  el(role).after(stats);
}
// Character copy describes the sampled move's opportunity cost in the public position.
function tradeoff(game, seat, move) {
  const track = game.profiles[seat], week = game.state.week;
  const deadline = seat === 0 ? 7 : 10;
  const prep = {Core:'practice cases and valuation models', Industry:'get to know my target industry', Dreamer:'sharpen my pitch'};
  switch (move) {
    case 'Recruit': return week === deadline ? 'My interview is this week, so I’ll spend my block chasing the offer.' :
      'I’ll '+prep[track]+' for recruiting and leave networking for another week.';
    case 'Study': return week > deadline ? 'My interview is over, but I can still put a block into studying.' :
      'I’ll '+prep[track]+' on my own time and save the networking fee.';
    case 'Network': return track === 'Dreamer' ? 'I’ll spend $10 to make a contact for my venture.' :
      track === 'Industry' ? 'I’ll spend $10 to meet an employer in my field.' : 'An employer introduction is worth $10 of my recruiting budget.';
    case 'Mentor': return seat < 2 ? 'I’ll give my classmate a prep session out of my own week.' :
      'I’ll give one student focused coaching and leave the draft for later.';
    case 'Help proposal': return game.selected.includes(move) ? 'I’ll join the proposal, even though a classmate already secured the boost.' :
      week === deadline ? 'I’ll give up my interview-day recruiting boost to help fund the pilot.' :
      'I’ll spend my prep block improving the team’s grant odds.';
    case 'Party': return 'I’ll spend $25 and a block of my week on a night out.';
    case 'Recover': return game.state.energy[seat] === 3 ? 'I’ll sit this block out, even with a full energy meter.' :
      'I’ll give up a work block to get my energy back.';
    case 'Write paper': return track === 'Chief' ? 'I’ll move our paper toward presentation and give up a teaching block.' :
      'I need writing time for tenure, even if that costs me a session with students.';
    case 'Run pilot': return 'I’ll spend $200 of project money to put ten people through our pilot.';
    case 'Teach': return 'I can prep both students this week if I put my own research aside.';
    case 'Guest lecture': return 'I’ll use my teaching block to bring an employer into the project.';
    case 'Gamble': return 'I’ll risk $20 of my own money for an even shot at another $20.';
  }
}
// Rebuild the public position immediately before this seat acted, so the
// explanation stays attached to its move until all four choices settle.
function seatThought(game, seat, isHuman) {
  const index=order.indexOf(seat);
  if (game.scripted || game.history.length===10 || index>game.turn) return null;
  const before={...game,turn:index,selected:game.selected.slice()};
  for (const later of order.slice(index)) before.selected[later]=null;
  const message=requestFor(before,mode==='spectate');
  const odds=SeatPolicy.odds(before,setup,message);
  const chosen=game.selected[seat];
  const name=chosen || (isHuman ? odds.reduce((a,b)=>a.probability>b.probability?a:b).name : SeatPolicy.move(before,setup,message));
  const effect=info(before,seat,name).detail.split(' | ').at(-1);
  if (isHuman) return {label:chosen?'Your move':'Suggested move',name,reason:effect};
  const probability=odds.find(option=>option.name===name).probability;
  let reason=tradeoff(before,seat,name);
  if (message?.name===name && SeatPolicy.move(before,setup)!==name) {
    const alternative=SeatPolicy.move(before,setup);
    reason=Harper.labels[message.sender]+' asked for help, so my '+alternative.toLowerCase()+' block goes to '+name.toLowerCase()+'.';
  }
  return {label:'Bot draw · '+Math.round(100*probability)+'%',name,reason};
}
for (const role of roles) {
  const bubble=document.createElement('aside');
  bubble.className='seat-thought'; bubble.id=role+'-thought'; bubble.hidden=true;
  bubble.innerHTML='<small></small><strong></strong><span></span>';
  document.querySelector('.seat.'+role+' .seat-head').after(bubble);
}
const track = document.querySelector('.track');
for (let i=0;i<10;i++) track.append(document.createElement('i'));
function render() {
  const game = games[mode], {history,selected,turn,state:s} = game;
  const complete = history.length === 10, active = complete ? undefined : order[turn];
  const latest = history.at(-1), week = Math.min(10,s.week);
  const modeled = mode==='spectate' && !game.scripted;
  const message=requestFor(game,mode==='spectate');
  const odds = (modeled || setup) ? SeatPolicy.odds(game,setup,message) : [];
  const botTurn = active !== undefined && setup?.[active].bot;
  const humanHint = setup && mode==='play' && active!==undefined && !botTurn && (setup[active].lens!=='Track' || message);
  const favorite = humanHint && odds.reduce((a,b)=>a.probability>b.probability?a:b).name;
  const spoken=message ? Harper.labels[message.sender]+' → '+Harper.labels[message.seat]+' · '+message.text : '';
  el('chat-bubble').hidden=!spoken;
  el('chat-bubble').textContent=spoken;
  el('chat-state').textContent=spoken || (chat?'No request this turn.':'Chat is off.');
  el('compare-box').hidden=mode!=='spectate' || scripted;
  const trait=active!==undefined && setup?.[active];
  el('thinking').textContent=trait ? Harper.labels[active]+' | '+game.profiles[active]+' | '+trait.lens+
    ' lens | '+trait.method+' estimates peers choose Dove '+Math.round(100*SeatPolicy.peerEstimate(game,active,trait.method))+'% of the time.' : '';
  el('profile-note').textContent = setup ? roles.map((role,i)=>Harper.labels[i]+' — '+game.profiles[i]+' / '+setup[i].lens+' / '+(mode==='spectate'||setup[i].bot?'Bot ('+setup[i].method+')':'Human')).join(' | ') : modeled ? roles.map((role,i)=>Harper.labels[i]+' — '+game.profiles[i]).join(' | ') : game.scripted ? 'This highlight follows a fixed sequence of moves.' : 'Human players choose their own moves.';
  for (const [i,role] of roles.entries()) {
    const bubble=el(role+'-thought');
    const thought=seatThought(game,i,mode==='play' && !setup?.[i].bot);
    bubble.hidden=!thought;
    if(thought){
      bubble.querySelector('small').textContent=thought.label;
      bubble.querySelector('strong').textContent=thought.name;
      bubble.querySelector('span').textContent=thought.reason;
    }
    document.querySelector('.seat.'+role).classList.toggle('active-seat',i===active);
    Array.from(el(role).children).forEach((button,j) => {
      const [name] = menus[i][j], quote = info(game,i,name);
      const chance = i===active && (modeled || botTurn) && odds.find(option=>option.name===name);
      button.querySelector('span').textContent = menus[i][j][1] + (favorite===name && active===i ? ' | Lens pick' : '') + (chance ? ' | '+Math.round(100*chance.probability)+'%' : '');
      button.title = chance ? game.profiles[i]+' | simulated choice probability' : '';
      button.hidden = name === 'Help proposal' && (week!==7 || !s.pilots);
      button.setAttribute('aria-pressed',String(selected[i]===name));
      button.disabled = mode!=='play' || botTurn || active!==i || !quote.allowed;
      button.querySelector('small').textContent = quote.allowed ? quote.detail : name==='Recruit' ? 'Interview complete' : 'Unavailable this turn';
    });
    el(role+'-move').textContent = selected[i] ?? (complete ? latest.moves[i] : active===i ? (game.scripted ? 'Choosing…' : game.profiles[i]) : game.scripted ? 'Waiting' : game.profiles[i]);
    el(role+'-bank').textContent = money(s.wallets[i]);
    const meters = i<2 ? [
      ['Prep',s.prep[i],1-Math.exp(-s.prep[i]/12),'Share of the maximum preparation bonus'],
      ['Outings',s.social[i],s.social[i]/10,'Outings across ten weeks']
    ] : [
      ['Team pilots',s.pilots,s.pilots,'One completed pilot qualifies the proposal before week 7'],
      ['Draft',s.draft,s.draft/3,'Three draft marks qualify the project for presentation review']
    ];
    meters.push(['Energy',s.energy[i]+'/3',s.energy[i]/3,'Available energy']);
    el(role+'-stats').innerHTML = meters.map(([label,value,fill,hint]) =>
      '<div class="stat" title="'+hint+'"><span>'+label+'</span><b>'+value+'</b><i aria-hidden="true"><em style="width:'+Math.min(100,100*fill)+'%"></em></i></div>'
    ).join('') + (i<2 && s.offers[i]!==null ? '<strong class="offer">'+(s.offers[i]?'$175k target':'$150k fallback')+' role</strong>' : '');
  }
  el('outlook').hidden = !complete;
  if (complete) {
    const {published,cites,h} = Harper.citationOutlook(game);
    el('citation-result').textContent = (published?'The project became a paper and earned '+cites+' citations.':'The project did not produce a published paper in this draw.')+' The fictional author’s h-index went from 10 to '+h+'.';
  }
  if (turn===4) {
    if (!el('week-stamp').textContent) stampWeek(week);
  } else clearStamp();
  const actor = active!==undefined && setup ? ' | '+(mode==='spectate'||botTurn?'Bot':'Human')+' · '+setup[active].lens : '';
  el('phase').textContent = complete ? 'Quarter complete' : 'Week '+week+' | '+turn+'/4 moves'+actor;
  for (const name of Object.keys(games)) el(name).setAttribute('aria-pressed',String(name===mode));
  el('coin').hidden = complete; positionCoin();
  el('week').hidden = complete; el('again').hidden = !complete;
  el('week').textContent = (complete?'10 weeks settled':'Week '+week+' of 10')+' | Seed '+game.seed;
  Array.from(track.children).forEach((mark,i) => mark.className=i<history.length?'settled':i===history.length?'current':'');
  el('pool').textContent = money(s.cash+s.restricted);
  el('restricted').textContent = s.restricted ? money(s.restricted)+' restricted' : '';
  el('rp').textContent = s.rp;
  let note = latest?.events.join(' | ') ?? '';
  if (!complete && week===7) note = s.pilots ? 'Student 1 interviews this week. A student can help the pilot proposal before Friday.' : 'Student 1 interviews this week. The team missed the pilot deadline.';
  else if (!complete && week===8 && s.application) note = 'Sponsor decision due this week | '+Math.round(100*s.application.odds)+'% award chance';
  else if (complete) note = 'Quarter closed | '+s.offers.filter(Boolean).length+' target placements | '+(s.presented?'Presentation accepted':'No accepted presentation')+' | '+(s.returning?'Employer returning':'No returning employer');
  el('week-impact').hidden = !note;
  el('preview').textContent = note;
  el('settle').textContent = complete?'Quarter complete':mode==='spectate'?(paused?'▶ Resume':'Ⅱ Pause'):'Settle week '+week;
  el('settle').hidden = mode==='play';
  el('settle').disabled = complete || (mode==='play' && turn<4);
  el('step').hidden = el('back').hidden = el('restart').hidden = mode!=='spectate';
  el('step').disabled = complete; el('back').disabled = cursor===0;
  el('new-run').hidden = mode!=='spectate' || !complete;
  el('reset').hidden = mode==='spectate'; el('reset').disabled = !history.length && !turn;
  el('empty').hidden = Boolean(history.length); el('ledger').hidden = !history.length;
  document.querySelector('tbody').innerHTML = history.slice().reverse().map(e =>
    '<tr><td>'+e.week+'</td>'+e.moves.map((m,i)=>{
      const previous=e.week>1?history[e.week-2].state:null;
      const total=Harper.payoff(e.state,i,game.profiles[i]);
      const delta=total-(previous?Harper.payoff(previous,i,game.profiles[i]):0);
      const format=value=>i<2?money(value):value+' pts';
      return '<td>'+m+'<br><small>'+format(delta)+' this week | '+format(total)+' to date</small></td>';
    }).join('')+'<td>'+money(e.state.cash+e.state.restricted)+'</td><td>'+e.state.rp+'</td><td>'+(e.events.join(' | ')||'—')+'</td></tr>'
  ).join('');
}
function positionCoin() {
  const game=games[mode], role=roles[order[Math.min(game.turn,3)]];
  const card=document.querySelector('.seat.'+role), coin=el('coin');
  coin.style.left=(card.offsetLeft+card.offsetWidth-10-coin.offsetWidth)+'px';
  coin.style.top=(card.offsetTop+8)+'px';
}
new ResizeObserver(positionCoin).observe(document.querySelector('.workspace'));
function schedule() {
  clearTimeout(timer);
  if(mode==='play' && games.play.history.length<10) {
    if (games.play.turn===4) timer=setTimeout(()=>takeTurn(),1250);
    else if (setup?.[order[games.play.turn]].bot)
      timer=setTimeout(()=>takeTurn(SeatPolicy.move(games.play,setup,requestFor(games.play,false))),1250);
  }
  if(mode==='spectate' && !paused && cursor<frames.length-1) timer=setTimeout(()=>takeTurn(),games.spectate.turn===4?2600:1850);
}
function takeTurn(move) {
  if(mode==='spectate') return seek(Math.min(cursor+1,frames.length-1),paused);
  if(move) { if(games.play.turn===3) BoothSound.register(); else BoothSound.piece(); }
  advance(games.play,move);
  render(); schedule();
}
for(const name of Object.keys(games)) el(name).onclick=()=>{clearPair();clearStamp();mode=name;render();schedule();};
el('settle').onclick=()=>{if(mode==='play') return takeTurn(); paused=!paused;render();schedule();};
el('back').onclick=()=>seek(Math.max(0,cursor-1),true);
el('restart').onclick=()=>seek(0,true);
el('new-run').onclick=()=>{frames=simulate(newSeed());seek(0,false);};
el('step').onclick=()=>seek(Math.min(cursor+1,frames.length-1),true);
el('reset').onclick=()=>{clearStamp();games.play=createRun(newSeed());render();schedule();};
// Both branches start at the actual opening of the viewed week. Subsequent
// choices may diverge, but decision and settlement draws keep their channels.
let pair=null;
function clearPair() {
  pair=null; el('pair-next').hidden=true;el('pair-result').replaceChildren();
}
function pairStep() {
  const {silent,talking}=pair, seat=order[silent.turn];
  const request=SeatPolicy.request(talking,true);
  const off=SeatPolicy.move(silent,setup), on=SeatPolicy.move(talking,setup,request);
  advance(silent,off); advance(talking,on);
  pair.changed+=Number(off!==on);
  const row=document.createElement('p');
  row.textContent=Harper.labels[seat]+' | Off: '+off+' | On: '+on+(off!==on?' · Changed':' · Same');
  el('pair-result').append(row);
  BoothSound.piece();
  if(silent.turn===4){
    el('pair-next').hidden=true;
    el('pair-result').append('Week '+silent.state.week+' · '+pair.changed+' of 4 moves changed.');
  } else showRequest();
}
function showRequest(){
  const message=SeatPolicy.request(pair.talking,true);
  const p=document.createElement('p');
  p.textContent=message?Harper.labels[message.sender]+' → '+Harper.labels[message.seat]+' · “'+message.text+'”':'No request before this move.';
  el('pair-result').append(p);
}
el('compare').onclick=()=>{
  paused=true;render();schedule();clearPair();
  const opening=frames[Math.min(9,games.spectate.history.length)*5];
  pair={silent:structuredClone(opening),talking:structuredClone(opening),changed:0};
  el('pair-result').textContent='Week '+opening.state.week+' | Same opening, personalities and random draws.';
  el('pair-next').hidden=false;showRequest();
};
el('pair-next').onclick=pairStep;
render();schedule();
if (!scripted && mode==='spectate' && params.get('compare')==='1') el('compare').click();
