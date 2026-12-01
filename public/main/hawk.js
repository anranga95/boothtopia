'use strict';
const money = cents => (cents / 100).toLocaleString('en-US', {
  style: 'currency', currency: 'USD', minimumFractionDigits: cents % 100 === 0 ? 0 : 2
});
const el = id => document.getElementById(id);
const games = {spectate: newQuarter(), play: newQuarter()};
let mode = 'spectate';
let paused = false;
let timer;
for (const [i, role] of roles.entries()) {
  menus[i].forEach(([name, type], index) => {
    const button = document.createElement('button');
    button.className = 'move ' + type.toLowerCase();
    const rate = poolRate(menus[i][index]);
    const percent = (rate < 0 ? '−' : rate > 0 ? '+' : '') + Math.abs(rate) + '%';
    button.innerHTML = '<b>' + name + '</b><span>' + type + ' · ' + percent + '</span><small></small>';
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
      button.querySelector('small').textContent = (delta < 0 ? '−' : delta > 0 ? '+' : '') + money(Math.abs(delta)) + ' · ' + (points ? '+' : '') + points + ' RP';

    });
    el(role + '-move').textContent = choices[i]?.[0] ?? (i === active ? 'Choosing…' : 'Waiting');
    el(role + '-bank').textContent = money(history.reduce((sum, entry) => sum + entry.withdrawals[i], 0));
  }
  const weekNumber = Math.min(history.length + 1, totalWeeks);
  el('phase').textContent = complete ? 'Quarter complete' : 'Week ' + weekNumber + ' · ' + turn + '/4 moves';
  el('prompt').textContent = complete ? 'All ten weeks settled' : active === undefined ? (mode === 'play' ? 'Four moves in. Settle the week.' : 'Four moves in. Weekly result ready.') :
    mode === 'play' ? labels[active] + ', choose your move.' : labels[active] + ' · random move' + (paused ? ' (paused)' : '');
  for (const name of Object.keys(games)) el(name).setAttribute('aria-pressed', String(name === mode));
  el('coin').hidden = complete;
  positionCoin();
  el('week').textContent = complete ? '10 weeks settled' : 'Week ' + weekNumber + ' of ' + totalWeeks;
  Array.from(track.children).forEach((mark, i) => {
    mark.className = i < history.length ? 'settled' : i === history.length ? 'current' : '';
  });
  el('pool').textContent = money(opening);
  el('rp').textContent = latest?.rp ?? 0;
  const paidWeek = history.findIndex(entry => entry.grant > 0);
  el('sponsor').textContent = paidWeek >= 0 ? '$40 grant paid in week ' + (paidWeek + 1) :
    latest?.grantPending ? (complete ? 'Threshold reached at quarter end · no payment this quarter' : '$40 grant due at this week’s close') :
    result.grantPending ? (weekNumber < totalWeeks ? 'On settlement: $40 grant due at close of week ' + (weekNumber + 1) : 'Threshold would be reached after the final payment window') :
    'Sponsor grant · ' + result.rp + ' / ' + grantThreshold + ' RP projected';
  el('preview-label').textContent = complete ? 'Final Booth pool' : 'Pool after ' + turn + ' of 4 moves';
  el('preview').textContent = money(result.closing) + ' · ' + result.rp + ' RP';
  const effects = result.choices.flatMap(([, type], i) =>
    type === 'Hawk' ? [labels[i] + ' takes ' + money(result.withdrawals[i])] : []);
  if (result.grant) effects.push('Sponsor adds ' + money(result.grant));
  if (result.growth) effects.push('Dove growth adds ' + money(result.growth));
  el('receipt').textContent = (effects.join(' · ') || (turn ? 'These moves leave the pool unchanged' : 'Waiting for the first move')) + '.';
  el('settle').textContent = complete ? 'Quarter complete' : mode === 'spectate' ? (paused ? '▶ Resume' : 'Ⅱ Pause') : 'Settle week ' + weekNumber;
  el('settle').disabled = complete || (mode === 'play' && turn < 4);
  el('step').hidden = mode !== 'spectate';
  el('step').disabled = complete;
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
  const seat = turnOrder[game.turn];
  if (mode === 'spectate' && seat !== undefined) move = randomMove(seat);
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
el('step').onclick = () => {paused = true; takeTurn();};
el('reset').onclick = () => {games[mode] = newQuarter(); render(); schedule();};
render();
schedule();
