'use strict';

const activities = {
  student: [['Recruit', 'Hawk'], ['Study', 'Open'], ['Network', 'Open'], ['Mentor', 'Dove'], ['Party', 'Open'], ['Recover', 'Open']],
  professor: [['Research', 'Hawk'], ['Teach', 'Dove'], ['Guest lecture', 'Hawk'], ['Mentor', 'Dove'], ['Gamble', 'Hawk'], ['Recover', 'Open']]
};
const roles = ['student1','student2','professor1','professor2'];
const labels = ['Student 1','Student 2','Prof. Paulson','Dr. Percy Zai'];
const menus = [activities.student,activities.student,activities.professor,activities.professor];
const totalWeeks = 10;
const openingCents = 10000;
const money = cents => (cents / 100).toLocaleString('en-US', {
  style: 'currency', currency: 'USD', minimumFractionDigits: cents % 100 === 0 ? 0 : 2
});
const el = id => document.getElementById(id);
const selected = [0,0,1,1];
const history = [];

function settlement(opening, choices) {
  const withdrawals = choices.map(([, type]) => type === 'Hawk' ? Math.round(opening / 10) : 0);
  const doves = choices.filter(([, type]) => type === 'Dove').length;
  const growth = Math.round(opening * (1.2 ** doves - 1));
  return {choices, withdrawals, growth, closing: opening + growth - withdrawals.reduce((sum, amount) => sum + amount, 0)};
}

for (const [i, role] of roles.entries()) {
  menus[i].forEach(([name, type], index) => {
    const button = document.createElement('button');
    button.className = 'move ' + type.toLowerCase();
    button.innerHTML = '<b>' + name + '</b><span>' + type + '</span>';
    button.onclick = () => {selected[i] = index; render();};
    el(role).append(button);
  });
}

function render() {
  const complete = history.length === totalWeeks;
  const latest = history.at(-1);
  const opening = latest?.closing ?? openingCents;
  const choices = menus.map((menu,i) => menu[selected[i]]);
  const result = complete ? latest : settlement(opening, choices);
  for (const [i, role] of roles.entries()) {
    Array.from(el(role).children).forEach((button, j) => {
      button.setAttribute('aria-pressed', String(selected[i] === j));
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
    type === 'Hawk' ? [labels[i] + ' takes ' + money(result.withdrawals[i])] : []);
  if (result.growth) effects.push('Dove growth adds ' + money(result.growth));
  el('receipt').textContent = (effects.join(' · ') || 'These moves leave the pool unchanged') + '.';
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
  history.push(settlement(history.at(-1)?.closing ?? openingCents, menus.map((menu,i) => menu[selected[i]])));
  render();
};
el('reset').onclick = () => {history.length = 0; selected.splice(0,4,0,0,1,1); render();};
render();
