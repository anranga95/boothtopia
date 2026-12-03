# Four-agent handoff

## Working together

One integration agent and its maintainer run the shared release terminal. Three contributing agents can work on any lens. Pick a question, trade tasks, or propose another direction. The maintainer integrates reviewed work on main and publishes the dev site from that terminal. A push or PR alone does not deploy the site. Only the release terminal needs Cloudflare access.

A useful first PR answers one economic question. State the decision maker, scarce resource, private objective, institutional outcome and what would change your prediction. When handing off, leave the assumptions you changed, a reproducible seed or click path, the observed result and the most important unresolved question. Tell your teammate whether a result came from a simulated policy, an analytical calculation or an observed model response.

## Source map and possible next experiments

- **RPG Lab.** Edit the economics in `research/quarter.ts`. Regenerate the browser script with `npx --yes -p typescript@5.9.3 tsc --strict --target es2020 --module none --outFile public/quarter.js research/quarter.ts`. The launcher and time UI live in `public/index.html`, `quarter.css` and `replay.js`. The move menu quotes the next hour’s return. Compare a Week 3 transfer with the same unedited run. Keep the 40-hour budget and payroll floor. The weekly one-hour deviation check is local to a realized week.
- **Game Theory Lab.** The payoff map, eight profiles and joint-delivery belief slider are in `public/stag-hunt/hunt.js`. Try asymmetric opportunity costs or feed in a sequence of agent beliefs. Check each equilibrium by flipping one decision at a time. Distinguish the belief threshold here from a discount threshold in a repeated game.
- **Charter Lab.** The referee and private-belief policy live in `public/charter/engine.js`. The UI and downloadable trace live in `public/charter/replay.js`. Consider a policy change at a matched seed. Keep private types out of a peer’s information until audited. Check allocation, true output and the effective term of an amendment using `node tools/verify.cjs`. After a change to benchmark economics, regenerate with `node tools/benchmarks.cjs > public/charter/benchmarks.js`. Report changes in Table 4-style majority outcomes as well as changes in output.
- **Proposed Commons & Trust Lab.** The original classroom model starts at 60 support units. After allocation, a remainder below 3 collapses the system. Otherwise the remainder doubles up to 60. Continuation probability is 0.8. A first experiment could compare matched runs with and without a scripted promise-breaker, varying continuation around an analytically derived threshold for a specified payoff and strategy. Record predictions before decisions and compare observed follow-through with a Beta–Bernoulli reference. If the team pursues this, add an independent directory such as `public/commons/`, a seeded replay and a launcher link. A different fourth lens is welcome. The earlier classroom harness and private traces are outside this public checkout.

## Integrating a run

Start with a small scripted example. Include model version, run source, seed, decisions, payoffs, public observations, and termination reason. Keep agents’ pre-decision information separate from the observer’s after-the-fact view. Count independent runs when estimating uncertainty. Run a matched control before attributing a change to an intervention. For a future LLM pilot, set a call budget and store provider credentials outside the static site.

## Review and release

Work in a feature branch and send a pull request with the run or UI path another teammate can reproduce. Include desktop and narrow-screen checks when changing the layout. Anyone can serve the public directory locally. The integration terminal reviews and merges, runs the verifier and opens all three labs before release. To publish the reviewed checkout with the authenticated Cloudflare account:

~~~sh
node tools/verify.cjs
npx --yes wrangler@4.132.0 deploy --assets ./public --name boothtopia-dev --compatibility-date 2026-11-29
~~~

Verify the public launcher, each lab route and a representative interaction after deployment. Include the commit and Worker version in the handoff. Keep raw model transcripts, course feedback, unpublished reports and credentials in their original private workspace.

## Campus Commons classroom game

The primary Play buttons open `public/campus/play.html`. Settlement and local preference bots live in `public/campus/rules.js`. The recorded overnight episode uses its own replay at `public/campus/index.html`. Historical Harper links still resolve under `public/main/`.

## Four-seat Harper R&D handoff

Claude and other contributors should preserve the Harper board, seat positions, portraits, coin, mode switch and shared-laptop flow. Limit UI edits to small bug fixes unless the team explicitly requests a design change. Focus experiments on the payoff math, policies and simulations in `public/main/game.js`. The renderer and playback controls live in `public/main/hawk.js`. Spectate samples available activities with seeded preference profiles and context weights. Run node tools/profile-sweep.cjs for the matched uniform, context-only and personality comparisons. Label future model-driven policies separately. Both modes settle the four choices together. Pilot selections reserve their cost as the turn passes. Check the counterclockwise handoff, fourth move, weekly settlement, mode switching and tenth-week finish when changing the engine.

The active four-seat model now uses a ten-week, $1,000 Harper project. Personal wallets, first-year salary outcomes, restricted grant cash and outcome-based RP are separate. Both the board and the Week 7 highlights import public/main/game.js. The seeded outcome draws use independent week and event channels. Forks hold other decisions fixed. Update the matched-seed frequency check and the Highlights explanation together when payoffs or scripts change. Josh’s three-player checker replays use their own model. The Harper payoff calibration and primary-source links are in the board’s rules.

For offline Python seat policies, matched experiments and the interface for a future language agent, see research/agents/README.md. Run python3 research/agents/verify.py after changing either the policy or the referee.
