'use strict';
const money = cents => (cents / 100).toLocaleString('en-US', {
  style: 'currency', currency: 'USD', minimumFractionDigits: cents % 100 === 0 ? 0 : 2
});
const el = id => document.getElementById(id);
const games = {spectate: newQuarter(), play: newQuarter()};
let mode = 'spectate';
let paused = false;
let timer;
function simulateQuarter() {
  const game = newQuarter(), frames = [structuredClone(game)];
  while (game.history.length < totalWeeks) {
    const seat = turnOrder[game.turn];
    advance(game, seat === undefined ? undefined : randomMove(seat));
    frames.push(structuredClone(game));
  }
  return frames;
}
let frames = simulateQuarter(), cursor = 0;
function seek(frame, pause) {
  cursor = frame;
  paused = pause;
  games.spectate = frames[cursor];
  render();
  schedule();
}
for (const [i, role] of roles.entries()) {
  menus[i].forEach(([name, type], index) => {
    const button = document.createElement('button');
    button.className = 'move ' + type.toLowerCase();
    const rate = poolRate(menus[i][index]);
    const percent = menus[i][index][2] ? '+' + money(menus[i][index][2]) : (rate < 0 ? '−' : rate > 0 ? '+' : '') + Math.abs(rate) + '%';
    button.innerHTML = '<b>' + name + '</b><span>' + type + '<i class="rate"> | ' + percent + '</i></span><small></small>';
    button.onclick = () => {
      if (mode === 'play' && turnOrder[games.play.turn] === i) takeTurn(index);
    };
    el(role).append(button);
  });
}

function render() {
  const {history, selected, turn} = games[mode];
  const active = turnOrder[turn];
  const complete = history.length === totalWeeks;
  const latest = history.at(-1);
  const opening = latest?.closing ?? openingCents;
  const choices = menus.map((menu,i) => menu[selected[i]]);
  const result = complete ? latest : settlement(opening, choices.map(choice => choice ?? ['', 'Pending']), latest);
  for (const [i, role] of roles.entries()) {
    document.querySelector('.seat.' + role).classList.toggle('active-seat', i === active && !complete);
    Array.from(el(role).children).forEach((button, j) => {
      button.setAttribute('aria-pressed', String(selected[i] === j));
      button.disabled = mode !== 'play' || active !== i || complete;
      const alternative = result.choices.slice();
      alternative[i] = ['', 'Pending'];
      const base = complete ? result.opening : opening;
      const without = settlement(base, alternative).closing;
      alternative[i] = menus[i][j];
      const delta = settlement(base, alternative).closing - without;
      const points = reputationGain(alternative[i]);
      button.querySelector('small').textContent = (delta < 0 ? '−' : delta > 0 ? '+' : '') + money(Math.abs(delta)) + ' | ' + (points ? '+' : '') + points + ' RP';

    });
    el(role + '-move').textContent = choices[i]?.[0] ?? (i === active ? 'Choosing…' : 'Waiting');
    el(role + '-bank').textContent = money(history.reduce((sum, entry) => sum + entry.withdrawals[i], 0));
  }
  const weekNumber = Math.min(history.length + 1, totalWeeks);
  el('phase').textContent = complete ? 'Quarter complete' : 'Week ' + weekNumber + ' | ' + turn + '/4 moves';
  for (const name of Object.keys(games)) el(name).setAttribute('aria-pressed', String(name === mode));
  el('coin').hidden = complete;
  positionCoin();
  el('week').textContent = complete ? '10 weeks settled' : 'Week ' + weekNumber + ' of ' + totalWeeks;
  Array.from(track.children).forEach((mark, i) => {
    mark.className = i < history.length ? 'settled' : i === history.length ? 'current' : '';
  });
  el('pool').textContent = money(opening);
  el('rp').textContent = latest?.rp ?? 0;
  el('week-impact').hidden = !turn || complete;
  const cashChange = result.closing - opening;
  const rpChange = result.rp - (latest?.rp ?? 0);
  el('preview').textContent = (cashChange < 0 ? '−' : cashChange > 0 ? '+' : '') +
    money(Math.abs(cashChange)) + ' funding | ' + (rpChange ? '+' : '') + rpChange + ' RP';
  el('settle').textContent = complete ? 'Quarter complete' : mode === 'spectate' ? (paused ? '▶ Resume' : 'Ⅱ Pause') : 'Settle week ' + weekNumber;
  el('settle').disabled = complete || (mode === 'play' && turn < 4);
  el('step').hidden = mode !== 'spectate';
  el('step').disabled = complete;
  el('back').hidden = el('restart').hidden = mode !== 'spectate';
  el('back').disabled = cursor === 0;
  el('new-run').hidden = mode !== 'spectate' || !complete;
  el('reset').hidden = mode === 'spectate';
  el('reset').disabled = !history.length && !turn;
  el('empty').hidden = Boolean(history.length);
  el('ledger').hidden = !history.length;
  document.querySelector('tbody').innerHTML = history.map((entry, i) =>
    '<tr><td>' + (i + 1) + '</td>' + entry.choices.map(([name, type]) =>
      '<td>' + name + ' <small>' + type + '</small></td>').join('') + '<td>' + money(entry.closing) + '</td><td>' + entry.rp + '</td><td>' + (entry.grant ? money(entry.grant) + ' paid' : entry.grantPending ? 'Threshold reached' : '—') + '</td></tr>'
  ).reverse().join('');
}

const track = document.querySelector('.track');
for (let i = 0; i < totalWeeks; i++) track.append(document.createElement('i'));

function positionCoin() {
  const active = turnOrder[Math.min(games[mode].turn, turnOrder.length - 1)];
  const card = document.querySelector('.seat.' + roles[active]);
  const coin = el('coin');
  coin.style.left = (card.offsetLeft + card.offsetWidth - 10 - coin.offsetWidth) + 'px';
  coin.style.top = (card.offsetTop + 8) + 'px';
}
new ResizeObserver(positionCoin).observe(document.querySelector('.workspace'));

function schedule() {
  clearTimeout(timer);
  if (mode === 'spectate' && !paused && games.spectate.history.length < totalWeeks) {
    timer = setTimeout(() => takeTurn(), games.spectate.turn === 4 ? 2600 : 1850);
  }
}
function takeTurn(move) {
  const game = games[mode];
  if (mode === 'spectate') return seek(Math.min(cursor+1, frames.length-1), paused);
  advance(game, move);
  render();
  schedule();
}
for (const name of Object.keys(games)) {
  el(name).onclick = () => {mode = name; render(); schedule();};
}
el('settle').onclick = () => {
  if (mode === 'play') return takeTurn();
  paused = !paused;
  render();
  schedule();
};
el('back').onclick = () => seek(Math.max(0,cursor-1), true);
el('restart').onclick = () => seek(0,true);
el('new-run').onclick = () => {frames = simulateQuarter(); seek(0,false);};
el('step').onclick = () => {paused = true; takeTurn();};
el('reset').onclick = () => {games[mode] = newQuarter(); render(); schedule();};
render();
schedule();
