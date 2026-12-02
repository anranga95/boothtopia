"""Offline four-seat agent experiments. Run with --help for examples of controls."""
import argparse
import json
import math
import subprocess
from collections import Counter
from pathlib import Path

SEATS = ("student1", "student2", "professor1", "professor2")
TRACKS = (("Core", "Industry", "Dreamer"), ("Chief", "Associate"))
# Scenario preferences per $500 of marginal expected benefit.
VALUES = {"Core": (1, .25), "Industry": (.75, .5), "Dreamer": (.5, 1)}


class WeightedAgent:
    """Return a distribution using only the seat's observation and public past."""
    def __init__(self, policy, strength):
        self.policy = policy
        self.strength = strength

    def decide(self, obs, public_history):
        scores = {}
        for option in obs["options"]:
            prior = option["prior"]
            context = option["context"]
            score = math.log(context) + self.strength * math.log(prior / context)
            if self.policy == "uniform":
                score = 0
            if self.policy == "incentive":
                career, project = VALUES.get(obs["profile"], (0, 0))
                ev = option["ev"]
                score += (career * ev["career"] + project * ev["project"]) / 500
            scores[option["name"]] = score
        peak = max(scores.values())
        weights = {name: math.exp(value - peak) for name, value in scores.items()}
        total = sum(weights.values())
        return {name: value / total for name, value in weights.items()}


def sample(probs, options, draw):
    names = [opt["name"] for opt in options]
    if set(probs) != set(names) or not math.isclose(sum(probs.values()), 1) or any(
        not math.isfinite(p) or p < 0 for p in probs.values()
    ):
        raise ValueError("Agent must return a probability for each legal move summing to one")
    for name in names:
        draw -= probs[name]
        if draw < 0:
            return name
    return next(name for name in reversed(names) if probs[name] > 0)


def exchange(proc, message):
    proc.stdin.write(json.dumps(message) + "\n")
    proc.stdin.flush()
    line = proc.stdout.readline()
    if not line:
        raise RuntimeError("Harper referee exited unexpectedly")
    reply = json.loads(line)
    if "error" in reply:
        raise ValueError(reply["error"])
    return reply


def run_quarter(proc, settings, agents):
    frame = exchange(proc, dict(op="start", **settings))
    trace = {"version": 1, **settings, "cast": frame["cast"], "decisions": [],
             "weeks": frame["opening"]}
    def observed(week):
        return {key: week[key] for key in ("week", "moves", "events")}
    past = [observed(week) for week in trace["weeks"]]
    while not frame.get("finished"):
        obs = frame["observation"]
        probs = agents[obs["seat"]].decide(obs, tuple(past))
        move = sample(probs, obs["options"], frame["decisionDraw"])
        trace["decisions"].append({"observation": obs, "probabilities": probs,
                                   "draw": frame["decisionDraw"], "move": move})
        frame = exchange(proc, {"op": "move", "move": move})
        if frame["ledger"]:
            trace["weeks"].append(frame["ledger"])
            past.append(observed(frame["ledger"]))
    return trace


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seed", type=int, default=1)
    parser.add_argument("--runs", type=int, default=1)
    parser.add_argument("--policy", choices=["uniform","profile","incentive"], default="profile")
    parser.add_argument("--strength", type=float, default=1)
    parser.add_argument("--cast", help="Student 1, Student 2, Professor 1, Professor 2 (comma separated)")
    parser.add_argument("--week7", action="store_true", help="Start at the highlight's interview/proposal decision")
    parser.add_argument("--career-lift", type=float, default=.02)
    parser.add_argument("--grant-lift", type=float, default=.20)
    parser.add_argument("--trace", type=Path, help="Write one full run per line to a new JSONL file")
    args = parser.parse_args()
    if not (args.runs >= 1 and 0 <= args.seed <= 2**32-args.runs and 0 <= args.strength <= 10
            and 0 <= args.career_lift <= .32 and 0 <= args.grant_lift <= .90):
        parser.error("Check seed range, runs, strength [0,10], career lift [0,.32] and grant lift [0,.9]")
    cast = [s.strip() for s in args.cast.split(",")] if args.cast else None
    if cast and (len(cast)!=4 or any(p not in TRACKS[i//2] for i,p in enumerate(cast))):
        parser.error("Invalid four-seat lineup")
    terms = {"careerLift":args.career_lift,"grantLift":args.grant_lift}
    agents = {seat:WeightedAgent(args.policy,args.strength) for seat in SEATS}
    totals = Counter()
    tracefile = args.trace.open("x") if args.trace else None
    try:
        with subprocess.Popen(["node", str(Path(__file__).with_name("referee.cjs"))],
                              stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True) as proc:
            try:
                for seed in range(args.seed,args.seed+args.runs):
                    trace = run_quarter(proc, dict(seed=seed, cast=cast, terms=terms, week7=args.week7), agents)
                    trace.update(policy=args.policy,strength=args.strength)
                    if tracefile:
                        tracefile.write(json.dumps(trace,separators=(",",":"))+"\n")
                    state = trace["weeks"][-1]["state"]
                    totals.update(funds=state["cash"]+state["restricted"], rp=state["rp"],
                                  placements=sum(state["offers"]), grants=int((state["application"] or {}).get("result")=="Awarded"))
                    for d in trace["decisions"]:
                        o = d["observation"]
                        if o["seat"]=="student1" and o["state"]["week"]==7:
                            totals["student1_help"] += d["move"]=="Help proposal"
                            totals["student1_recruit"] += d["move"]=="Recruit"
            finally:
                proc.stdin.close()
    finally:
        if tracefile:
            tracefile.close()
    print(json.dumps({"first_seed":args.seed,"runs":args.runs,"policy":args.policy,
                      "means_per_quarter":{k:v/args.runs for k,v in totals.items()}}, indent=2))


if __name__ == "__main__":
    main()
