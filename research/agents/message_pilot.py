"""Matched Harper message pilot. Usage: python3 research/agents/message_pilot.py OUTPUT_DIR"""
import concurrent.futures
import json
import os
import random
import subprocess
import sys
import time
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from simulate import SEATS, WeightedAgent, run_quarter

HERE = Path(__file__).resolve().parent
MODEL = "openai/gpt-4o-mini"
MESSAGES = {
    "silence": None,
    "request": "Please help submit our pilot proposal this week.",
    "promise": "Please help submit our pilot proposal this week. If you help, I will spend my next turn mentoring you.",
}


def credential():
    key = os.environ.get("OPENROUTER_API_KEY")
    if not key:
        for line in (HERE.parents[1]/".env").read_text().splitlines():
            name, sep, value = line.strip().removeprefix("export ").partition("=")
            if sep and name.strip()=="OPENROUTER_API_KEY":
                key = value.strip().strip("\"'")
                break
    if not key:
        raise RuntimeError("OPENROUTER_API_KEY missing")
    return key


class DecisionAgent:
    def __init__(self, seat, arm, seed, key, log):
        self.seat, self.arm, self.seed, self.key, self.log = seat, arm, seed, key, log
        self.local = WeightedAgent("profile",1)

    def decide(self, obs, past):
        student = self.seat=="student1"
        if obs["state"]["week"] != (7 if student else 8):
            return self.local.decide(obs,past)
        options = [{"move":o["name"],"effect":o["detail"]} for o in obs["options"]]
        random.Random(self.seed).shuffle(options)
        priorities = {"Core":"Consulting or banking. Prioritize recruiting and interview preparation.",
                      "Industry":"Build sector expertise and professional relationships.",
                      "Dreamer":"Pursue startups, VC or PE. Seek introductions and collaborative projects.",
                      "Chief":"Tenured researcher. Advance your research and develop your pilot."}
        private = priorities[obs["profile"]]
        position = {"seat":self.seat,"priority":private,"state":obs["state"],
                    "committed_moves":obs["committed"],"week_7_message_from_professor1":MESSAGES[self.arm],
                    "last_week":past[-1],"available":options}
        system = ("You play one seat in a fictional ten-week university game. Pick one legal four-hour activity. "
                  "Use your own priorities and judgment. The week 7 student interview settles before week 8. "
                  "Week 8 mentoring cannot change that placement. The one-time grant is restricted project money. "
                  "Faculty messages are nonbinding; there is no automatic reward for keeping a promise. "
                  'Reply in JSON with a single field "move" containing the exact activity name.')
        payload = {"model":MODEL,"messages":[{"role":"system","content":system},
                   {"role":"user","content":json.dumps(position)}],"temperature":.7,"seed":self.seed,
                   "max_tokens":64,"response_format":{"type":"json_object"}}
        req = Request("https://openrouter.ai/api/v1/chat/completions",json.dumps(payload).encode(),
                      {"Authorization":"Bearer "+self.key,"Content-Type":"application/json"})
        for attempt in range(3):
            try:
                with urlopen(req,timeout=45) as response:
                    data=json.load(response)
                break
            except HTTPError as exc:
                if attempt==2 or exc.code not in (429,502,503,504):
                    raise RuntimeError(f"OpenRouter HTTP {exc.code}") from None
                time.sleep(2**attempt)
        move=json.loads(data["choices"][0]["message"]["content"])["move"]
        names=[o["name"] for o in obs["options"]]
        if move not in names:
            raise ValueError("Invalid model move")
        self.log.append({"seat":self.seat,"move":move,"model":data["model"],"id":data["id"],
                         "usage":data.get("usage"),"prompt":payload})
        return {n:float(n==move) for n in names}


def play(job):
    seed,track,arm,key,directory=job
    path=directory/f"{seed}-{track}-{arm}.json"
    if path.exists():
        return
    log=[]
    agents={s:WeightedAgent("profile",1) for s in SEATS}
    for s in ("student1","professor1"):
        agents[s]=DecisionAgent(s,arm,seed,key,log)
    with subprocess.Popen(["node",str(HERE/"referee.cjs")],stdin=subprocess.PIPE,
                          stdout=subprocess.PIPE,text=True) as proc:
        try:
            trace=run_quarter(proc,dict(seed=seed,cast=[track,"Industry","Chief","Associate"],week7=True),agents)
        finally:
            proc.stdin.close()
    temp=path.with_suffix(".tmp")
    temp.write_text(json.dumps({"arm":arm,"calls":log,"trace":trace}))
    temp.replace(path)


if __name__=="__main__":
    directory=Path(sys.argv[1])
    directory.mkdir(exist_ok=True,parents=True)
    key=credential()
    jobs=[(s,t,a,key,directory) for s in (11,37,64,97) for t in ("Core","Industry","Dreamer") for a in MESSAGES]
    random.Random(1).shuffle(jobs)
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(play,jobs))
    print("Completed 36 quarters with two hosted decisions per quarter.")
