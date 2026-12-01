'use strict';

const activities = {
  student: [['Recruit', 'Hawk'], ['Study', 'Open'], ['Network', 'Open'], ['Mentor', 'Dove'], ['Party', 'Open'], ['Recover', 'Open']],
  professor: [['Research', 'Hawk'], ['Teach', 'Dove'], ['Guest lecture', 'Hawk'], ['Mentor', 'Dove'], ['Gamble', 'Hawk'], ['Recover', 'Open']]
};
const roles = ['student1','student2','professor1','professor2'];
const labels = ['Student 1','Student 2','Prof. Polson','Dr. Percy S Zhai'];
const menus = [activities.student,activities.student,activities.professor,activities.professor];
const totalWeeks = 10;
const openingCents = 10000;
// Signed percentage of the Booth pool. Dove growth compounds within the week.
function poolRate([name, type]) {
  if (type === 'Hawk') return -10;
  if (name === 'Teach') return 10;
  return type === 'Dove' ? 20 : 0;
}
function settlement(opening, choices) {
  const withdrawals = choices.map(choice => Math.round(opening * Math.max(0, -poolRate(choice)) / 100));
  const multiplier = choices.reduce((product, choice) => product * (1 + Math.max(0, poolRate(choice)) / 100), 1);
  const growth = Math.round(opening * (multiplier - 1));
  return {choices, withdrawals, growth, closing: opening + growth - withdrawals.reduce((sum, amount) => sum + amount, 0)};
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
  game.history.push(settlement(game.history.at(-1)?.closing ?? openingCents, choices));
  if (game.history.length < totalWeeks) {
    game.turn = 0;
    game.selected.fill(null);
  }
}
