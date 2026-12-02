// Setup policies are opt-in. The historical replays use Harper's original sampler.
const SeatPolicy = (() => {
  const lenses = {
    Track: 'Follow the usual priorities of this track.',
    Bayes: 'Give peer history more influence. At a 75% estimated help rate, a Dove move gets 2.72× its starting weight instead of the usual 1.22×. Below 50%, the same rule discourages helping.',
    Bellman: 'Adjust Recover by comparing a work block now with restored energy over the remaining weeks. A simplified work/rest Bellman recursion discounts next week by 0.90.',
    Kelly: 'Use log wealth to downweight spending and a fair $20 gamble. The same wager weighs more heavily against a $40 wallet than a $100 wallet.',
    'von Neumann': 'Weight selected expected-dollar gains: each $500 of modeled gain multiplies a move’s weight by about 2.72. Interview-week recruiting values the salary premium; proposal help values the grant. An early first pilot weighs eligibility against its $200 cost.',
    Ramanujan: 'Experimental BoothTopia rule. If the other student or professor made the same move two weeks running, give that move 1.5 times its usual weight.'
  };
  const methods = {
    Exact: 'Start at 50%. After four helpful moves in six observed peer turns, Exact uses (4 + 1) / (6 + 2) = 62.5%. The same counts always give the same estimate.',
    ReLU: 'A neural network trained on simulated histories approximates the Exact estimate. The same counts give the same answer, but approximation error can tip a close choice.',
    MCMC: 'Average a series of plausible help rates sampled during play. This targets the Exact average, with some sampling noise that can tip a close choice.',
    GBC: 'Generative Bayesian Computation uses a trained network to draw one plausible help rate. With little history, different seeds can make a bot more optimistic or cautious about helping.'
  };
  function generator(game, seat) {
    let state = (game.seed ^ Math.imul(game.state.week * 4 + seat, 0x9e3779b1)) >>> 0;
    return () => {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return (state + .5) / 4294967296;
    };
  }
  function peerEstimate(game, seat, method) {
    let yes = 0, no = 0;
    for (const week of game.history) week.moves.forEach((name, i) => {
      if (i === seat) return;
      const type = Harper.menus[i].find(move => move[0] === name)[1];
      if (type === 'Dove') yes++;
      else no++;
    });
    const mean = (1 + yes) / (2 + yes + no);
    if (method === 'Exact') return mean;
    const random = generator(game, seat);
    if (method === 'MCMC') {
      const logDensity = x => yes * Math.log(x) + no * Math.log1p(-x);
      let x = mean, sum = 0;
      for (let i = 0; i < 128; i++) {
        const next = random();
        if (Math.log(random()) < logDensity(next) - logDensity(x)) x = next;
        if (i >= 32) sum += x;
      }
      return sum / 96;
    }
    const model = LobbyModels[method.toLowerCase()];
    const features = [mean, 1 / Math.sqrt(3 + yes + no), method === 'GBC' ? random() : .5];
    const estimate = model.b.reduce((sum, b, i) => {
      const activation = features.reduce((a, f, j) => a + f * model.w[j][i], b);
      return sum + Math.max(0, activation) * model.v[i];
    }, model.bias);
    return Math.max(0, Math.min(1, estimate));
  }
  // Finite-horizon value of productive blocks under a simplified work/rest decision.
  function workValue(weeks) {
    let v = [0, 0, 0, 0];
    for (let i = 0; i < weeks; i++) {
      v = v.map((_, e) => Math.max(.9*v[3], (e ? 2 : 1) + .9*v[Math.max(0,e-1)]));
    }
    return v;
  }
  // A public request is issued before the recipient samples their move.
  // Speakers use visible deadlines, project state and their own track only.
  function request(game, enabled, canSpeak = () => true) {
    const seat = Harper.order[game.turn];
    if (!enabled || seat === undefined || game.history.length === 10) return null;
    const sender = [seat ^ 2, seat ^ 1, seat ^ 3].find(canSpeak);
    if (sender === undefined) return null;
    const s = game.state;
    let name, text;
    if (seat < 2 && s.week === 7 && s.pilots && !game.selected.includes('Help proposal')) {
      name='Help proposal'; text='Can you help submit the proposal before Friday?';
    } else if (seat < 2 && sender < 2) {
      name='Mentor'; text='Could you coach me this week?';
    } else if (seat < 2) {
      name='Network'; text='Could you meet an employer for the project?';
    } else if (sender < 2 && s.week <= [7,10][sender]) {
      name='Teach'; text='Could you teach a prep session before my interview?';
    } else if (game.profiles[sender]==='Chief' && !s.pilots && s.week<=6) {
      name='Run pilot'; text='Could you run the first pilot before the proposal deadline?';
    } else {
      name='Guest lecture'; text='Could you introduce the project to an employer?';
    }
    return Harper.info(game,seat,name).allowed ? {sender,seat,name,text} : null;
  }
  function odds(game, setup, message=null) {
    const options = Harper.moveOdds(game);
    if (!options.length || (!setup && !message)) return options;
    const seat = Harper.order[game.turn], {lens, method} = setup?.[seat] || {lens:'Track', method:'Exact'};
    const help = peerEstimate(game, seat, method);
    const s = game.state, energy = s.energy[seat];
    const selected = setup?.[seat]?.lenses ?? [lens];
    const peer = seat ^ 1;
    const last = game.history.at(-1)?.moves[peer];
    const repeated = selected.includes('Ramanujan') && last && last === game.history.at(-2)?.moves[peer] ? last : null;
    const future = selected.includes('Bellman') ? workValue(10 - s.week) : [];
    const weighted = options.map(({name, probability}) => {
      const dove = Harper.menus[seat].some(([n, type]) => n === name && type === 'Dove');
      // All configured policies allow modest reciprocity; Bayes emphasizes it.
      let tilt = setup && dove ? (help - .5) * (selected.includes('Bayes') ? 4 : .8) : 0;
      // A matching request multiplies the move weight by 2 to 4, with
      // responsiveness increasing with the estimated frequency of peer help.
      if (message?.seat === seat && message.name === name) tilt += Math.log(2 + 2*help);
      if (selected.includes('Bellman') && name === 'Recover')
        tilt += .9*(future[3] - future[Math.max(0,energy-1)]) - (energy ? 2 : 1);
      if (selected.includes('Kelly')) {
        const bank = s.wallets[seat] + 1; // $1 floor keeps log wealth finite.
        const cost = {Network:10, Party:25}[name] || 0;
        tilt += name === 'Gamble' ? 8 * Math.log1p(-((20/bank)**2)) : 4 * Math.log1p(-cost/bank);
      }
      if (selected.includes('von Neumann')) {
        const ev = Harper.decisionEV(game, seat, name);
        tilt += (ev.career + ev.project) / 500;
        // A first pilot makes the base grant lottery available.
        if (name === 'Run pilot' && !s.pilots && s.week <= 6) tilt += (2500*.1-200)/500;
      }
      if (name === repeated) tilt += Math.log(1.5);
      return {name, probability:probability * Math.exp(tilt)};
    });
    const total = weighted.reduce((s,m) => s + m.probability, 0);
    return weighted.map(m => ({name:m.name, probability:m.probability/total}));
  }
  function move(game, setup, message=null) {
    let roll = Harper.decisionDraw(game);
    const options = odds(game, setup, message);
    for (const option of options) {
      roll -= option.probability;
      if (roll < 0) return option.name;
    }
    return options.at(-1).name;
  }
  function read(params) {
    if (!params.has('controllers')) return null;
    const list = key => (params.get(key) || '').split(',');
    return Harper.roles.map((_,i) => {
      const requested = (list('lenses')[i] || '').split('|');
      const selected = Object.keys(lenses).filter(name => name !== 'Track' && requested.includes(name));
      return {
        bot:list('controllers')[i] === 'bot',
        lenses:selected, lens:selected.join(' + ') || 'Track',
        method:Object.hasOwn(methods,list('methods')[i]) ? list('methods')[i] : 'Exact'
      };
    });
  }
  return {lenses, methods, read, odds, move, request, peerEstimate};
})();
