'use strict';

// The board and matched replay both settle actions through this model.
// All cash amounts are whole USD. Random draws are indexed by outcome, never by action.
const Harper = (() => {
  const roles = ['student1', 'student2', 'professor1', 'professor2'];
  const labels = ['Student 1', 'Student 2', 'Prof. Polson', 'Dr. Percy S Zhai'];
  const order = [2, 3, 1, 0];
  const student = [
    ['Recruit','Phoenix'], ['Study','Phoenix'], ['Network','Phoenix'], ['Mentor','Dove'],
    ['Party','Phoenix'], ['Recover','Phoenix'], ['Help proposal','Dove']
  ];
  const faculty = [
    ['Write paper','Hawk'], ['Run pilot','Hawk'], ['Teach','Dove'], ['Guest lecture','Phoenix'],
    ['Mentor','Dove'], ['Gamble','Hawk'], ['Recover','Phoenix']
  ];
  const menus = [student,student,faculty,faculty];
  const defaults = {careerLift: .02, grantLift: .20};
  const interviewWeek = [7,10];
  const salaryGap = 25000, award = 2500, pilotCost = 200;
  function draw(seed, week, channel) {
    let x = (seed + Math.imul(week, 0x9e3779b1) + Math.imul(channel, 0x85ebca77)) >>> 0;
    x = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
    x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
    return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
  }
  function newGame(seed, parameters = defaults) {
    return {
      seed, profiles: assignProfiles(seed), parameters: {...parameters}, history: [], selected: [null,null,null,null], turn: 0,
      state: {week:1, cash:1000, restricted:0, wallets:[100,100,100,100], energy:[3,3,3,3],
        social:[0,0,0,0], prep:[0,0], offers:[null,null], introductions:0, draft:0, pilots:0, rp:0,
        returning:false, presented:false, application:null}
    };
  }
  function info(game, seat, move) {
    const s = game.state, personal = s.wallets[seat];
    const enable = (detail, allowed = true) => ({detail,allowed});
    switch (move) {
      case 'Recruit': return enable(s.week === interviewWeek[seat] ? '+$'+Math.round(game.parameters.careerLift*salaryGap)+' career EV' : '$0 | application prep', s.week <= interviewWeek[seat]);
      case 'Study': return enable('$0 | build interview skill');
      case 'Network': return enable('−$10 personal | employer contact', personal >= 10);
      case 'Mentor': return enable(seat < 2 ? '$0 | coach the other student' : '$0 | coach Student ' + (seat-1));
      case 'Party': return enable('−$25 personal | social time', personal >= 25);
      case 'Recover': return enable('$0 | restore energy');
      case 'Help proposal': return enable(game.selected.includes('Help proposal') ? '$0 | application already supported' : '+$'+Math.round(game.parameters.grantLift*award)+' project EV', s.week === 7 && s.pilots > 0);
      case 'Write paper': return enable('$0 | advance the draft');
      case 'Run pilot': {
        const committed = game.selected.filter(m => m === move).length;
        return enable('−$200 project | 10 participants', s.cash + s.restricted >= pilotCost * (committed + 1));
      }
      case 'Teach': return enable('$0 | prepare both students');
      case 'Guest lecture': return enable('$0 | employer introduction');
      case 'Gamble': return enable('±$20 personal | even odds', personal >= 20);
    }
  }
  function settle(game) {
    const before = game.state, s = structuredClone(before), week = s.week;
    const moves = game.selected.slice(), events = [], terms = game.parameters;
    const trials = {};
    function milestone(message) { s.rp++; events.push(message + ' (+1 RP)'); }
    for (const [i, move] of moves.entries()) {
      // Fresh players gain two prep marks, tired players one. Benefits taper in offerOdds.
      const work = before.energy[i] > 0 ? 2 : 1;
      if (move === 'Recover') s.energy[i] = 3;
      else s.energy[i] = Math.max(0, s.energy[i]-1);
      switch (move) {
        case 'Run pilot': {
          const covered = Math.min(s.restricted, pilotCost);
          s.restricted -= covered; s.cash -= pilotCost - covered; s.pilots++;
          events.push(labels[i] + ' paid ten participants $200 in total'); break;
        }
        case 'Write paper': s.draft += work; break;
        case 'Study': s.prep[i] += work; break;
        case 'Recruit': if (week < interviewWeek[i]) s.prep[i] += work; break;
        case 'Network': s.wallets[i] -= 10; s.introductions++; s.prep[i]++; break;
        case 'Party': s.wallets[i] -= 25; s.social[i]++; break;
        case 'Guest lecture': s.introductions++; break;
        case 'Teach': s.prep[0] += work; s.prep[1] += work; break;
        case 'Mentor': s.prep[i < 2 ? 1-i : i-2] += work; break;
        case 'Gamble': s.wallets[i] += draw(game.seed, week, 20+i) < .5 ? 20 : -20; break;
      }
    }
    for (let i=0;i<2;i++) {
      if (week !== interviewWeek[i]) continue;
      const odds = .50 + .18 * (1 - Math.exp(-s.prep[i]/12)) + (moves[i] === 'Recruit' ? terms.careerLift : 0);
      const roll = draw(game.seed, week, i+1);
      s.offers[i] = roll < odds;
      trials['student'+(i+1)] = {odds,roll};
      if (s.offers[i]) milestone(labels[i] + ' accepted the target offer');
      else events.push(labels[i] + ' took the fallback role');
    }
    if (week === 7 && before.pilots > 0) {
      const helped = moves.includes('Help proposal');
      s.application = {odds:.10 + (helped ? terms.grantLift : 0), helped, result:'Pending'};
      events.push('Pilot proposal submitted' + (helped ? ' with student support' : ''));
    }
    if (week === 8 && s.application) {
      const roll = draw(game.seed, week, 3);
      trials.grant = {odds:s.application.odds,roll};
      const won = roll < s.application.odds;
      s.application.result = won ? 'Awarded' : 'Declined';
      if (won) s.restricted += award;
      events.push(won ? '$2,500 awarded for project expenses' : 'Grant application declined');
    }
    if (week === 9) {
      if (s.introductions && draw(game.seed, week, 4) < Math.min(.8,.12*s.introductions)) {
        s.returning = true; milestone('Employer agreed to return');
      }
      if (s.pilots && s.draft >= 3 && draw(game.seed, week, 5) < .6) {
        s.presented = true; milestone('Project accepted for external presentation');
      }
    }
    s.week++;
    return {week,moves,events,trials,state:s};
  }
  function advance(game, move) {
    if (game.history.length === 10) return;
    if (game.turn < 4) {
      const seat = order[game.turn];
      if (!menus[seat].some(([name]) => name === move) || !info(game,seat,move).allowed) return;
      game.selected[seat] = move; game.turn++; return;
    }
    const entry = settle(game);
    game.history.push(entry); game.state = entry.state;
    game.turn = 0; game.selected = [null,null,null,null];
  }
  // Prototype preference weights. Unlisted activities retain weight 1.
  const tracks = [
    ['Core','Industry','Dreamer'], ['Chief','Associate']
  ];
  const profiles = {
    Core: {Recruit:5, Study:3, Network:2},
    Industry: {Study:4, Network:4, Recruit:2, Mentor:2},
    Dreamer: {Network:5, 'Help proposal':5, Mentor:2, Recruit:2},
    Chief: {'Write paper':5, 'Run pilot':4, 'Guest lecture':2},
    Associate: {Teach:4, Mentor:4, 'Write paper':3}
  };
  // Faculty career points are classroom scoring assumptions. Both milestones are binary.
  const facultyCredit = {Chief:{research:2, placement:1}, Associate:{research:1, placement:2}};
  function payoff(state,seat,track) {
    if (seat < 2) return state.wallets[seat]-100 + salaryGap*Number(state.offers[seat]===true);
    const credit=facultyCredit[track];
    return credit.research*Number(state.presented) + credit.placement*Number(state.offers[seat-2]===true);
  }
  function assignProfiles(seed) {
    return roles.map((_,i)=>{
      const pool = tracks[i<2?0:1];
      return pool[Math.floor(draw(seed,0,31+i)*pool.length)];
    });
  }
  function contextWeight(game,seat,name) {
    if (name==='Recover' && game.state.energy[seat]===0) return 4;
    if (name==='Recruit' && game.state.week===interviewWeek[seat]) return 3;
    if (name==='Help proposal' && game.selected.includes(name)) return .25;
    return 1;
  }
  function moveOdds(game,policy='personality') {
    const seat = order[game.turn];
    if (seat===undefined || game.history.length===10) return [];
    const options = menus[seat].filter(([name])=>info(game,seat,name).allowed);
    const weights = options.map(([name])=>{
      const preference = policy==='personality' ? profiles[game.profiles[seat]][name] ?? 1 : 1;
      return preference * (policy==='uniform' ? 1 : contextWeight(game,seat,name));
    });
    const total = weights.reduce((sum,w)=>sum+w,0);
    return options.map(([name],i)=>({name,probability:weights[i]/total}));
  }
  function decisionDraw(game) {
    return draw(game.seed,game.state.week,10+order[game.turn]);
  }
  function decisionEV(game,seat,move) {
    return {
      career: move==='Recruit' && game.state.week===interviewWeek[seat] ? game.parameters.careerLift*salaryGap : 0,
      project: move==='Help proposal' && !game.selected.includes(move) ? game.parameters.grantLift*award : 0
    };
  }
  function randomMove(game,policy='personality') {
    const options = moveOdds(game,policy);
    let roll = decisionDraw(game);
    for (const option of options) {
      roll -= option.probability;
      if (roll<0) return option.name;
    }
    return options.at(-1).name;
  }
  // Scripted matched position. Other seats make identical choices in both branches.
  function fork(seed, move, parameters = defaults) {
    const game = newGame(seed,parameters);
    for (let w=1;w<=10;w++) {
      const plan = ['Study','Study','Teach','Mentor'];
      if (w===2) plan[2]='Run pilot';
      if (w===3 || w===4) plan[3]='Write paper';
      if (w===5) plan[1]='Network';
      if (w===7) plan[0]=move;
      if (w===10) plan[1]='Recruit';
      for (const seat of order) advance(game,plan[seat]);
      advance(game);
    }
    return game.history;
  }
  // Illustrative citation profile of a fictional project author, separate from the four seats.
  function citationOutlook(game) {
    if (game.history.length !== 10) return null;
    const published = game.state.presented && draw(game.seed, 13, 1) < .5;
    const cites = published ? Math.floor(draw(game.seed, 13, 2)*21) : 0;
    const papers = Array(10).fill(15).concat(cites).sort((a,b)=>b-a);
    return {published,cites,h:papers.filter((count,i)=>count>=i+1).length};
  }
  return {roles,labels,order,menus,tracks,profiles,facultyCredit,payoff,assignProfiles,newGame,info,advance,moveOdds,decisionDraw,decisionEV,randomMove,fork,defaults,award,salaryGap,citationOutlook};
})();
if (typeof module !== 'undefined') module.exports = Harper;
