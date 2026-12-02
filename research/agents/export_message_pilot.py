"""Export only settled decisions and outcomes for the public reel. Prints JS to stdout."""
import json
import sys
from pathlib import Path
from message_pilot import MESSAGES

def export(directory):
    rows = []
    for seed in (11,37,64,97):
        for track in ("Core","Industry","Dreamer"):
            branches = {}
            for arm in MESSAGES:
                data = json.loads((directory/f"{seed}-{track}-{arm}.json").read_text())
                trace = data["trace"]
                assert (trace["seed"],trace["cast"][0],data["arm"])==(seed,track,arm)
                student, faculty = data["calls"]
                w7, w8 = trace["weeks"][6:8]
                assert student["move"] == w7["moves"][0] and faculty["move"] == w8["moves"][2]
                branches[arm] = {"student":student["move"],"faculty":faculty["move"],
                                 "offer":w7["state"]["offers"][0],"grant":w8["state"]["application"]["result"]}
            rows.append({"seed":seed,"track":track,"branches":branches})
    return {"messages":MESSAGES,"rows":rows}

if __name__=="__main__":
    print("const messagePilot = "+json.dumps(export(Path(sys.argv[1])),indent=2)+";")
