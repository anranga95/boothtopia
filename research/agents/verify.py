"""Compare each decision and settlement against the browser engine's original policy."""
import json
from pathlib import Path
import subprocess
import unittest

from simulate import SEATS, WeightedAgent, run_quarter, sample

HERE = Path(__file__).resolve().parent


class AgentTests(unittest.TestCase):
    def test_engine_parity(self):
        reference = """
          const H=require('./public/main/game.js'), out=[];
          for (let seed=1;seed<=32;seed++) {
            const g=H.newGame(seed);
            while(g.history.length<10) H.advance(g,g.turn===4?undefined:H.randomMove(g));
            out.push(g.history);
          }
          console.log(JSON.stringify(out));
        """
        expected = json.loads(subprocess.check_output(["node","-e",reference], cwd=HERE.parents[1]))
        agents = {seat: WeightedAgent("profile",1) for seat in SEATS}
        with subprocess.Popen(["node",str(HERE/"referee.cjs")],stdin=subprocess.PIPE,
                              stdout=subprocess.PIPE,text=True) as proc:
            try:
                for seed, weeks in enumerate(expected,1):
                    trace = run_quarter(proc,{"seed":seed},agents)
                    self.assertEqual(trace["weeks"],weeks)
                    self.assertEqual(len(trace["decisions"]),40)
                    obs = trace["decisions"][0]["observation"]
                    self.assertFalse({"seed","trials","decisionDraw"} & set(obs))
                terms = {"careerLift":0,"grantLift":0}
                trace = run_quarter(proc,{"seed":64,"week7":True,"terms":terms},agents)
                obs = trace["decisions"][0]["observation"]
                self.assertEqual((obs["seat"],obs["state"]["week"]),("student1",7))
                self.assertEqual(len(trace["weeks"]),10)
                for item in obs["options"]:
                    self.assertEqual(item["ev"],{"career":0,"project":0})
                self.assertEqual(agents["student1"].decide(obs,()),WeightedAgent("incentive",1).decide(obs,()))
            finally:
                proc.stdin.close()

    def test_illegal_response(self):
        with self.assertRaises(ValueError):
            sample({"invalid":1},[{"name":"Study"}],.2)


if __name__=="__main__":
    unittest.main()
