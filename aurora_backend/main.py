import json
from aurora_backend import load_initial_state, optimize_plan, simulate_plan, depart

state = load_initial_state()
res = optimize_plan(state, objective="fastest", repair_comms=False)
print(json.dumps({k: v for k, v in res.items() if k != "timeline"}, indent=2))

sim = simulate_plan(state, res["commands"])
dep = depart(sim["final_state"])
print("Departure:", dep["ok"], dep["departed_at"], "->", dep["arrival_time"])