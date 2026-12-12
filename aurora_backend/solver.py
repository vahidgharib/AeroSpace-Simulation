"""
aurora_backend.solver
Exact state-space DFS/backtracking CSP solver for Aurora-26.
"""

from datetime import timedelta
from . import state as S
from .readiness import check_return_readiness
from .simulator import apply_action, simulate_plan, validate_action

OBJECTIVES = (
    "fastest",
    "energy_efficient",
    "oxygen_efficient",
    "battery_efficient",
    "balanced",
)


def _total_battery(state):
    return sum(b["battery_units"] for b in state["bots"])


def _score_key(start_state, end_state, objective):
    """Lower tuple is better."""
    elapsed_added = (
        S.mission(end_state)["elapsed_min"] - S.mission(start_state)["elapsed_min"]
    )
    energy_used = (
        S.resources(start_state)["energy_units"]
        - S.resources(end_state)["energy_units"]
    )
    oxygen_left = S.resources(end_state)["oxygen_units"]
    battery_used = _total_battery(start_state) - _total_battery(end_state)

    if objective == "fastest":
        return (elapsed_added, -oxygen_left, energy_used, battery_used)
    if objective == "energy_efficient":
        return (energy_used, -oxygen_left, elapsed_added, battery_used)
    if objective == "oxygen_efficient":
        return (-oxygen_left, elapsed_added, energy_used, battery_used)
    if objective == "battery_efficient":
        return (battery_used, elapsed_added, -oxygen_left, energy_used)
    if objective == "balanced":
        # Normalized trade-off across duration, energy, oxygen drain, and battery
        oxygen_used = (
            S.resources(start_state)["oxygen_units"]
            - S.resources(end_state)["oxygen_units"]
        )
        weighted = (
            (elapsed_added / 360.0)
            + (energy_used / 220.0)
            + (oxygen_used / 460.0)
            + (battery_used / 170.0)
        )
        return (round(weighted, 6), elapsed_added, -oxygen_left, energy_used)

    raise ValueError(f"Unsupported objective: {objective!r}")


def _is_goal(state, repair_comms):
    readiness = check_return_readiness(state)
    if not readiness["ready"]:
        return False
    if repair_comms:
        if S.modules(state)["comms"]["status"] != "nominal":
            return False
    return True


def optimize_plan(state, objective="fastest", repair_comms=False):
    """Find an optimal valid command sequence from the current state."""
    if objective not in OBJECTIVES:
        return {
            "status": "invalid_objective",
            "objective": objective,
            "plan": [],
            "commands": [],
            "constraint_violations": [
                {
                    "code": S.E_INVALID_COMMAND,
                    "message": f"Bilinmeyen hedef: {objective!r}. Geçerli hedefler: {list(OBJECTIVES)}",
                }
            ],
            "projected_return_ready": False,
        }

    if S.mission(state).get("departed"):
        return {
            "status": "infeasible",
            "objective": objective,
            "plan": [],
            "commands": [],
            "constraint_violations": [
                {"code": S.E_DEPARTED, "message": "Kapsül zaten ayrıldı."}
            ],
            "projected_return_ready": False,
        }

    # Pre-index eligible bots per action
    action_bots = {}
    for action in state["repair_actions"]:
        eligible = [
            b["id"]
            for b in state["bots"]
            if action["required_skill"] in b.get("skills", [])
        ]
        action_bots[action["id"]] = eligible

    solutions = []
    visited = set()
    nodes_explored = 0

    def dfs(curr_state, path):
        nonlocal nodes_explored
        nodes_explored += 1

        if _is_goal(curr_state, repair_comms):
            solutions.append((list(path), S.deep_copy(curr_state)))
            return

        done = tuple(sorted(S.completed_actions(curr_state)))
        life_ok = S.modules(curr_state)["life"]["status"] == "nominal"
        sig = (
            done,
            life_ok,
            S.mission(curr_state)["elapsed_min"],
            S.resources(curr_state)["energy_units"],
            S.resources(curr_state)["oxygen_units"],
        )
        if sig in visited:
            return
        visited.add(sig)

        for action in curr_state["repair_actions"]:
            aid = action["id"]
            if aid in done:
                continue
            for bot_id in action_bots.get(aid, []):
                cmd = {"bot_id": bot_id, "action_id": aid}
                if validate_action(curr_state, cmd)["ok"]:
                    nxt = S.deep_copy(curr_state)
                    apply_action(nxt, cmd)
                    path.append(cmd)
                    dfs(nxt, path)
                    path.pop()

    dfs(S.deep_copy(state), [])

    if not solutions:
        return {
            "status": "infeasible",
            "objective": objective,
            "repair_comms": repair_comms,
            "plan": [],
            "commands": [],
            "constraint_violations": [
                {
                    "code": S.E_NOT_READY,
                    "message": "Mevcut kaynaklar ve zaman sınırı içinde geçerli dönüş planı bulunamadı.",
                }
            ],
            "projected_return_ready": False,
            "search_stats": {"nodes_explored": nodes_explored, "feasible_plans_found": 0},
        }

    solutions.sort(key=lambda item: _score_key(state, item[1], objective))
    best_cmds, best_end = solutions[0]

    sim = simulate_plan(state, best_cmds)
    start_inv = S.inventory(state)
    end_inv = S.inventory(best_end)
    parts_consumed = {
        pid: start_inv[pid] - end_inv[pid]
        for pid in start_inv
        if start_inv[pid] - end_inv[pid] > 0
    }

    projected_elapsed = S.mission(best_end)["elapsed_min"]
    total_duration = projected_elapsed - S.mission(state)["elapsed_min"]
    deadline = S.mission(best_end)["departure_deadline_min"]
    return_dur = S.mission(best_end)["return_duration_min"]

    dep_dt = S.sim_time(best_end)
    arr_dt = dep_dt + timedelta(minutes=return_dur)

    return {
        "status": "feasible",
        "objective": objective,
        "repair_comms": repair_comms,
        "plan": best_cmds,
        "commands": best_cmds,
        "total_duration_minutes": total_duration,
        "projected_elapsed_minutes": projected_elapsed,
        "remaining_time_minutes": deadline - projected_elapsed,
        "remaining_energy": S.resources(best_end)["energy_units"],
        "remaining_oxygen": S.resources(best_end)["oxygen_units"],
        "remaining_battery": {
            b["id"]: b["battery_units"] for b in best_end["bots"]
        },
        "resources_consumed": parts_consumed,
        "projected_departure_utc": dep_dt.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "projected_arrival_utc": arr_dt.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "timeline": sim["steps"],
        "constraint_violations": [],
        "projected_return_ready": check_return_readiness(best_end)["ready"],
        "search_stats": {
            "nodes_explored": nodes_explored,
            "feasible_plans_found": len(solutions),
        },
    }