'use strict';

const activities = {
  student: [['Recruit', 'Hawk'], ['Study', 'Open'], ['Network', 'Open'], ['Mentor', 'Dove'], ['Party', 'Open'], ['Recover', 'Open']],
  professor: [['Research', 'Hawk'], ['Teach', 'Dove'], ['Guest lecture', 'Hawk'], ['Mentor', 'Dove'], ['Gamble', 'Hawk'], ['Recover', 'Open']]
};
const roles = Object.keys(activities);
const totalWeeks = 10;
const openingCents = 10000;
const money = cents => (cents / 100).toLocaleString('en-US', {
  style: 'currency', currency: 'USD', minimumFractionDigits: cents % 100 === 0 ? 0 : 2
});
const el = id => document.getElementById(id);
const selected = {student: 0, professor: 1};
const history = [];

function settlement(opening, choices) {
  const withdrawals = choices.map(([, type]) => type === 'Hawk' ? Math.round(opening / 10) : 0);
  const doves = choices.filter(([, type]) => type === 'Dove').length;
  const growth = Math.round(opening * (1.2 ** doves - 1));
  return {choices, withdrawals, growth, closing: opening + growth - withdrawals[0] - withdrawals[1]};
}

for (const role of roles) {
  activities[role].forEach(([name, type], index) => {
    const button = document.createElement('button');
    button.className = 'move ' + type.toLowerCase();
    button.innerHTML = '<b>' + name + '</b><span>' + type + '</span>';
    button.onclick = () => {selected[role] = index; render();};
    el(role).append(button);
  });
}

function render() {
  const complete = history.length === totalWeeks;
  const latest = history.at(-1);
  const opening = latest?.closing ?? openingCents;
  const choices = roles.map(role => activities[role][selected[role]]);
  const result = complete ? latest : settlement(opening, choices);
  for (const [i, role] of roles.entries()) {
    Array.from(el(role).children).forEach((button, j) => {
      button.setAttribute('aria-pressed', String(selected[role] === j));
      button.disabled = complete;
    });
    el(role + '-move').textContent = choices[i][0];
    el(role + '-bank').textContent = money(history.reduce((sum, entry) => sum + entry.withdrawals[i], 0));
  }
  const weekNumber = Math.min(history.length + 1, totalWeeks);
  el('phase').textContent = complete ? 'Quarter complete' : 'Week ' + weekNumber + ' · Planning';
  el('week').textContent = complete ? '10 weeks settled' : 'Week ' + weekNumber + ' of ' + totalWeeks;
  Array.from(track.children).forEach((mark, i) => {
    mark.className = i < history.length ? 'settled' : i === history.length ? 'current' : '';
  });
  el('pool').textContent = money(opening);
  el('preview-label').textContent = complete ? 'Final Booth pool' : 'Pool after these moves';
  el('preview').textContent = money(result.closing);
  const effects = result.choices.flatMap(([, type], i) =>
    type === 'Hawk' ? [(i === 0 ? 'Student' : 'Professor') + ' takes ' + money(result.withdrawals[i])] : []);
  if (result.growth) effects.push('Dove growth adds ' + money(result.growth));
  el('receipt').textContent = (effects.join(' · ') || 'Both moves leave the pool unchanged') + '.';
  el('settle').textContent = complete ? 'Quarter settled' : 'Settle week ' + (history.length + 1) + ' →';
  el('settle').disabled = complete;
  el('reset').disabled = !history.length;
  el('empty').hidden = Boolean(history.length);
  el('ledger').hidden = !history.length;
  document.querySelector('tbody').innerHTML = history.map((entry, i) =>
    '<tr><td>' + (i + 1) + '</td>' + entry.choices.map(([name, type]) =>
      '<td>' + name + ' <small>' + type + '</small></td>').join('') + '<td>' + money(entry.closing) + '</td></tr>'
  ).reverse().join('');
}

const track = document.querySelector('.track');
for (let i = 0; i < totalWeeks; i++) track.append(document.createElement('i'));

el('settle').onclick = () => {
  if (history.length >= totalWeeks) return;
  history.push(settlement(history.at(-1)?.closing ?? openingCents, roles.map(role => activities[role][selected[role]])));
  render();
};
el('reset').onclick = () => {history.length = 0; selected.student = 0; selected.professor = 1; render();};
render();
