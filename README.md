# BoothTopia

A student-built economic simulation of one quarter at Harper Center. A main prototype and three companion labs ask how individual incentives affect an institution. A fourth lens is open for discussion. The labs share a setting and a launcher. Each has its own assumptions, time scale and unit of value.

[Open the dev site](https://boothtopia-dev.anranga95.workers.dev/)

| Lens | Decision and uncertainty | Private payoff | Institutional outcome | Status |
| --- | --- | --- | --- | --- |
| Time | Move an hour between activities in a 40-hour week. Mentoring, research and fundraising change other floors’ returns. | Student net benefit, faculty UChicago Booth Points, bursar net funds and mandate benefits | Student value + net funds + research spillovers over ten weeks | Playable, illustrative allocations |
| Game Theory | Commit a four-hour block to a field study or work independently. The study requires all three contributions. | Career benefit, faculty recognition or funding, conditional on both partners delivering | Project value across eight action profiles, with two pure Nash equilibria | Playable, one-shot Stag Hunt |
| Charter | Choose how much budget to divert into a merit score and vote on funding rules under hidden productivity | Each constituency’s cumulative budget | True output, fund growth and the gap between score and productivity | Playable, seeded scripted agents and fixed-charter benchmarks |
| Commons & Trust | Proposed experiment. How much support should each group request from a renewable shared stock after someone breaks a promise? | Support actually received over the remaining horizon | Cumulative delivery, time to collapse and recovery after a breach | Proposed fourth lens, open to alternate designs |

The main [Campus Commons game](https://boothtopia-dev.anranga95.workers.dev/campus/play.html) uses the overnight campus rules. The default table has four students and two professors. Seats can be human or local preference bots. The separate [recorded experiment](https://boothtopia-dev.anranga95.workers.dev/campus/) replays the talking-model run R3/e52.

## Run locally

From the repository root, run the following with Python 3 and Node 22 or newer.

~~~sh
python3 -m http.server 8764 --bind 127.0.0.1 --directory public
~~~

Visit [the launcher](http://127.0.0.1:8764/). Try Week 3 in RPG Lab and move an hour from Research to Mentor. In Game Theory Lab, move from independent work to three commitments. In Charter Lab, use **Compare charters → One high** to see how a voter’s preferred rule can differ from the output-maximizing rule.

~~~sh
node tools/verify.cjs
~~~

## Contribute

Small PRs are welcome. Bring a counterexample, a new policy, a clearer payoff display or an entirely different experiment. The four-lens structure is a working proposal. Read [the four-agent handoff](AGENTS.md) for source locations, candidate experiments and the release path. Open an issue to sketch an idea or branch directly for a working prototype.

Illustrative payoffs and scripted benchmarks describe behavior inside the models. The live site runs locally in the browser. The comparison data in Charter Lab come from a seeded simulator. Relevant background includes [GovSim](https://github.com/giorgiopiatti/GovSim) and the [Career Path Lab](https://vsokolov.org/labs/career-path-lab.html).

**[Four-seat Harper (R&D)](https://boothtopia-dev.anranga95.workers.dev/main/)** is the four-player Hawk or Dove prototype. Students and professors each choose one activity per week. The rules and assumptions are in the lab.

**[Catan](https://boothtopia-dev.anranga95.workers.dev/catan/)** preserves the ten-week Use / Build / Recover game, its four matched conditions and individual decision checks. Rebuild the published 256-seed means with `node tools/main-sweep.cjs > public/catan/results.js`. The model, policy and UI are isolated in `public/catan/`.
