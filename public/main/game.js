'use strict';

const activities = {
  student: [['Recruit', 'Phoenix'], ['Study', 'Phoenix'], ['Network', 'Phoenix'], ['Mentor', 'Dove', 500], ['Party', 'Phoenix'], ['Recover', 'Phoenix']],
  professor: [['Research', 'Hawk'], ['Teach', 'Dove'], ['Guest lecture', 'Phoenix'], ['Mentor', 'Dove'], ['Gamble', 'Hawk'], ['Recover', 'Phoenix']]
};
const roles = ['student1','student2','professor1','professor2'];
const labels = ['Student 1','Student 2','Prof. Polson','Dr. Percy S Zhai'];
const menus = [activities.student,activities.student,activities.professor,activities.professor];
const totalWeeks = 10;
const openingCents = 10000;
// Signed percentage of the Booth pool. Dove growth compounds within the week.
function poolRate([name, type, contribution]) {
  if (contribution) return 0;
  if (name === 'Network' || name === 'Party' || name === 'Recover') return -2;
  if (type === 'Hawk') return -10;
  if (name === 'Teach') return 10;
  return type === 'Dove' ? 20 : 0;
}
const grantThreshold = 9;
const grantCents = 4000;
function reputationGain([name]) {
  if (name === 'Research') return 3;
  return ['Recruit', 'Study', 'Network', 'Teach', 'Mentor'].includes(name) ? 1 : 0;
}
function settlement(opening, choices, previous) {
  const spending = choices.map(choice => Math.round(opening * Math.max(0, -poolRate(choice)) / 100));
  const withdrawals = spending.map((amount,i) => choices[i][1] === 'Hawk' ? amount : 0);
  const contributions = choices.reduce((sum, choice) => sum + (choice[2] ?? 0), 0);
  const multiplier = choices.reduce((product, choice) => product * (1 + Math.max(0, poolRate(choice)) / 100), 1);
  const growth = Math.round(opening * (multiplier - 1));
  const rp = (previous?.rp ?? 0) + choices.reduce((sum, choice) => sum + reputationGain(choice), 0);
  const grant = previous?.grantPending ? grantCents : 0;
  const grantPending = rp >= grantThreshold && (previous?.rp ?? 0) < grantThreshold;
  return {opening, choices, withdrawals, growth, rp, grant, grantPending, closing: opening + grant + growth + contributions - spending.reduce((sum, amount) => sum + amount, 0)};
}

// Seat indices run from the upper left, down the faculty side, then up the student side.
const turnOrder = [2,3,1,0];
function randomMove(seat) {
  return Math.floor(Math.random() * menus[seat].length);
}
function newQuarter() {
  return {history: [], selected: Array(roles.length).fill(null), turn: 0};
}
function advance(game, move) {
  if (game.history.length >= totalWeeks) return;
  if (game.turn < turnOrder.length) {
    const seat = turnOrder[game.turn];
    if (!menus[seat][move]) return;
    game.selected[seat] = move;
    game.turn++;
    return;
  }
  const choices = menus.map((menu,i) => menu[game.selected[i]]);
  game.history.push(settlement(game.history.at(-1)?.closing ?? openingCents, choices, game.history.at(-1)));
  if (game.history.length < totalWeeks) {
    game.turn = 0;
    game.selected.fill(null);
  }
}
