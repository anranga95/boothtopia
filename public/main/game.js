'use strict';

const activities = {
  student: [['Recruit', 'Hawk'], ['Study', 'Open'], ['Network', 'Open'], ['Mentor', 'Dove'], ['Party', 'Open'], ['Recover', 'Open']],
  professor: [['Research', 'Hawk'], ['Teach', 'Dove'], ['Guest lecture', 'Hawk'], ['Mentor', 'Dove'], ['Gamble', 'Hawk'], ['Recover', 'Open']]
};
const roles = ['student1','student2','professor1','professor2'];
const labels = ['Student 1','Student 2','Prof. Paulson','Dr. Percy S Zhai'];
const menus = [activities.student,activities.student,activities.professor,activities.professor];
const totalWeeks = 10;
const openingCents = 10000;
function settlement(opening, choices) {
  const withdrawals = choices.map(([, type]) => type === 'Hawk' ? Math.round(opening / 10) : 0);
  const doves = choices.filter(([, type]) => type === 'Dove').length;
  const growth = Math.round(opening * (1.2 ** doves - 1));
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
