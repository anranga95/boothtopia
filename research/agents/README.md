# Local Harper agents

From the repository root, use Python 3.8+ and Node 18+. The runner uses both standard libraries and runs offline.

~~~sh
python3 research/agents/verify.py
python3 research/agents/simulate.py --seed 64 --trace /tmp/harper-64.jsonl
python3 research/agents/simulate.py --runs 256 --week7 --cast Core,Industry,Chief,Associate --policy profile
python3 research/agents/simulate.py --runs 256 --week7 --cast Core,Industry,Chief,Associate --policy incentive
~~~

The second command creates a new file. Its JSON record contains the seed, ordered lineup, policy settings, public observation, probability and sampled move for each decision, and a ten-week settlement ledger. Draws and settlement trials belong to the experimenter's trace. Only a seat's observation and prior public moves/events go into its decision function. Share a run by recording the Git revision along with the command.

## Experiments

The default deals two students and two faculty and gives each seat its own Python agent. The Node referee invokes the same move legality, quarter settlement and event draws as the web board. One long-lived referee handles a batch. An agent chooses among the legal activities each turn; no engine is duplicated in Python.

- **uniform** samples legal moves equally.
- **profile** reproduces the browser policy at strength 1. Strength 0 retains the context effects (e.g. recruiting before an interview) with neutral track preferences. In between, probabilities are proportional to context weight times track weight raised to the chosen strength.
- **incentive** adds a student preference for the incremental first-year salary EV of interview preparation and the incremental restricted funding EV of grant help. Only those two directly priced deadline effects enter this first version. Per $500 of expected value, the illustrative (career, project) log-weight coefficients are Core (1, .25), Industry (.75, .5), and Dreamer (.5, 1). Faculty continue using the profile policy. Coefficients require calibration; this policy is a sensitivity experiment.

For comparisons, reuse the same seed range and cast. The referee indexes decision and outcome draws by week, seat and event. The optional week-7 opening replays the canonical highlight until Student 1's decision and hands the remaining game to the agents. Trace weeks 1–6 are scripted under this option. Vary the probability improvements with --career-lift and --grant-lift (fractions, e.g. .02 and .20).

**First matched result.** The two 256-run commands above yielded 156 vs. 204 Week 7 recruiting choices, 9 vs. 6 proposal helpers and 26 vs. 26 awarded grants. These are local simulated decisions under the stated utility assumptions.

## Next agent

Plug a new object into the agents mapping for one seat. Its decide(observation, public_history) returns a distribution over exactly the legal move names. A single chosen move can be encoded with probability one. The sampler validates the response and the referee checks legality again. The built-in seed reproduces local policies; replay a hosted model using its logged responses.

A first GovSim-inspired language experiment could let a professor issue a public, nonbinding message before the Week 7 decision. Hold seat profiles, payoff terms, public history and outcome draws fixed; compare a message condition with a silent control. Log the message and subsequent action separately. This requires adding an explicit message channel. The current runner handles actions and observation of moves. A future hosted adapter should receive its key through OPENROUTER_API_KEY in the local environment and log model ID, prompt version and usage separately from observations.

### Hosted message pilot

From the repo root, run `python3 research/agents/message_pilot.py ../message-pilot-runs` with OPENROUTER_API_KEY set in the environment or in the ignored root .env. This uses 72 successful hosted completions (two per quarter); retryable HTTP failures may add requests. Completed quarters are cached in the specified directory. Use a fresh directory after changing the design. Raw payloads, observed moves and usage stay in that local directory. To regenerate the public subset, run `python3 research/agents/export_message_pilot.py ../message-pilot-runs > public/highlights/message-pilot.js`. The three message conditions use fixed experimenter-written wording. The student and faculty choices are model responses. Model seeds are best effort; use the saved traces for exact replay.

### Classroom setup policies

The setup screen at `main/select.html` configures each seat independently. Spectate simulates every seat. Play automates bot seats and leaves human moves to the players. Lineups with any bot start in Spectate. Switch to Play for a mixed human/bot game. Communication is an opt-in, local beta. Before a move a simulated peer may ask for one legal action using public state. The requested action’s weight is multiplied by 2 + 2 × estimated peer help rate before normalization. Humans retain control of their own moves. In Spectate, the paired replay clones the current week’s actual opening and samples both branches with identical seat/week draws. Later turns can reflect earlier changes. This mechanism illustrates conditional choice; it is separate from the hosted Week 7 message experiments.

Configured seats start with the existing legal, track-weighted move distribution. A beta-binomial classroom model counts other seats’ settled Dove moves as successes and other moves as failures, starting with Beta(1,1). The inference method estimates the peer help rate. Exact uses the posterior mean. MCMC averages a short Metropolis chain. ReLU regresses the posterior mean and GBC fits a conditional quantile using pinball loss. Both small networks use synthetic beta-binomial observations, with posterior mean and uncertainty-related count features. Regenerate their browser weights with `python3 research/agents/train_lobby_models.py` in a NumPy environment. These models approximate peer help rates, not human preferences.

The decision lens adjusts move odds on top of the archetype. Bayes emphasizes reciprocity. Bellman solves a simplified discounted work/rest subproblem. Kelly applies log-wealth sensitivity to fixed wallet stakes; bet size is fixed by the game. The von Neumann lens illustrates linear expected utility with equal weights on career and project dollars for the priced deadline choices. The resulting scores are illustrative. They neither optimize the whole quarter nor establish that one personality performs better. For the exact weights see `public/main/seat-policy.js`. Historical highlight replays and the original unconfigured simulation continue through the existing referee.
