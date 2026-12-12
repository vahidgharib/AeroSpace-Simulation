"""
aurora_backend.state
Mission state management for Aurora-26.
"""

import copy
import json
import os
from datetime import datetime, timedelta, timezone

# ---------------------------------------------------------------------------
# Error codes shared by every module
# ---------------------------------------------------------------------------
E_INVALID_COMMAND = "INVALID_COMMAND"
E_UNKNOWN_ACTION = "UNKNOWN_ACTION"
E_UNKNOWN_BOT = "UNKNOWN_BOT"
E_SKILL_MISMATCH = "SKILL_MISMATCH"
E_DEPENDENCY_NOT_MET = "DEPENDENCY_NOT_MET"
E_MODULE_NOT_NOMINAL = "MODULE_NOT_NOMINAL"
E_PART_UNAVAILABLE = "PART_UNAVAILABLE"
E_EXCLUSIVE_CONFLICT = "EXCLUSIVE_ACTION_CONFLICT"
E_ALREADY_COMPLETED = "ACTION_ALREADY_COMPLETED"
E_INSUFFICIENT_ENERGY = "INSUFFICIENT_ENERGY"
E_INSUFFICIENT_BATTERY = "INSUFFICIENT_BATTERY"
E_INSUFFICIENT_OXYGEN = "INSUFFICIENT_OXYGEN"
E_TIME_LIMIT = "TIME_LIMIT_EXCEEDED"
E_DEPARTED = "MISSION_DEPARTED"
E_NOT_READY = "DEPARTURE_CONDITIONS_NOT_MET"

_HERE = os.path.dirname(os.path.abspath(__file__))
_CANDIDATE_PATHS = [
    os.path.join(_HERE, "space_station.json"),
    os.path.join(os.path.dirname(_HERE), "space_station.json"),
]

_DATASET_CACHE = None


def _resolve_default_path():
    for p in _CANDIDATE_PATHS:
        if os.path.exists(p):
            return p
    return _CANDIDATE_PATHS[0]


# ---------------------------------------------------------------------------
# Loading / resetting
# ---------------------------------------------------------------------------
def load_dataset(path=None):
    """Read space_station.json (cached). Never return it to callers directly."""
    global _DATASET_CACHE
    if path is None and _DATASET_CACHE is not None:
        return _DATASET_CACHE
    target = path or _resolve_default_path()
    with open(target, "r", encoding="utf-8") as f:
        data = json.load(f)
    if path is None:
        _DATASET_CACHE = data
    return data


def load_initial_state(path=None):
    """Fresh mission state: a deep copy of the dataset. JSON-serializable."""
    return copy.deepcopy(load_dataset(path))


def reset_mission(path=None):
    """Same as load_initial_state: resets elapsed time, resources and modules."""
    return load_initial_state(path)


def deep_copy(state):
    """Explicit deep copy for preview/search before mutating."""
    return copy.deepcopy(state)


# ---------------------------------------------------------------------------
# Accessors
# ---------------------------------------------------------------------------
def mission(state):
    return state["mission"]


def resources(state):
    return state["resources"]


def modules(state):
    return {m["id"]: m for m in state["modules"]}


def bots(state):
    return {b["id"]: b for b in state["bots"]}


def inventory(state):
    return {p["id"]: p["quantity"] for p in state["inventory"]}


def completed_actions(state):
    return state["initial_state"]["completed_action_ids"]


def repair_actions(state):
    return {a["id"]: a for a in state["repair_actions"]}


def launch_requirements(state):
    return state["launch_requirements"]


def oxygen_rate(state):
    """Current O2 drain rate. Restored rate applies only once life is nominal."""
    res = resources(state)
    if modules(state)["life"]["status"] == "nominal":
        return res["oxygen_rate_restored_per_min"]
    return res["oxygen_rate_faulted_per_min"]


def sim_time(state):
    """Mission clock: dataset start time + elapsed minutes (ISO 8601 UTC)."""
    start_str = state.get("meta", {}).get("as_of") or load_dataset()["meta"]["as_of"]
    start = datetime.fromisoformat(start_str.replace("Z", "+00:00"))
    return (start + timedelta(minutes=mission(state)["elapsed_min"])).astimezone(timezone.utc)


def iso_sim_time(state):
    return sim_time(state).strftime("%Y-%m-%dT%H:%M:%SZ")


# ---------------------------------------------------------------------------
# Goal / constraint descriptions
# ---------------------------------------------------------------------------
def goal_reached(state):
    """True when every launch requirement is satisfied (pre-departure state)."""
    req = launch_requirements(state)
    done = set(completed_actions(state))
    mods = modules(state)
    modules_ok = all(mods[m]["status"] == "nominal" for m in req["required_module_ids"])
    actions_ok = all(a in done for a in req["required_completed_action_ids"])
    return modules_ok and actions_ok


def describe_constraints(state):
    """JSON-serializable summary of every rule the CSP enforces."""
    res = resources(state)
    m = mission(state)
    req = launch_requirements(state)
    return {
        "mission_clock": {
            "start_utc": state["meta"]["as_of"],
            "elapsed_min": m["elapsed_min"],
            "departure_deadline_min": m["departure_deadline_min"],
            "return_duration_min": m["return_duration_min"],
            "arrival_deadline_utc": m["arrival_deadline"],
        },
        "resources": {
            "energy_units": res["energy_units"],
            "oxygen_units": res["oxygen_units"],
            "oxygen_rate_faulted_per_min": res["oxygen_rate_faulted_per_min"],
            "oxygen_rate_restored_per_min": res["oxygen_rate_restored_per_min"],
            "minimum_energy_at_departure": res["minimum_energy_at_departure"],
            "minimum_oxygen_at_departure": res["minimum_oxygen_at_departure"],
        },
        "rules": {
            "execution": "sequential_only",
            "invalid_command_effect": "none",
            "repeat_action_allowed": False,
            "recharge_allowed": False,
            "oxygen_rate_switch": "after_life_module_is_nominal",
            "commands_over_deadline_rejected": True,
        },
        "bots": [
            {"id": b["id"], "skills": b["skills"], "battery_units": b["battery_units"]}
            for b in state["bots"]
        ],
        "inventory": inventory(state),
        "actions": [
            {
                "id": a["id"],
                "required_skill": a["required_skill"],
                "duration_min": a["duration_min"],
                "energy_cost": a["energy_cost"],
                "battery_cost": a["battery_cost"],
                "parts_required": a["parts_required"],
                "depends_on": a["depends_on"],
                "exclusive_with": a.get("exclusive_with", []),
                "required_nominal_modules": a.get("required_nominal_modules", []),
                "makes_nominal": sorted(a.get("module_updates", {}).keys()),
            }
            for a in state["repair_actions"]
        ],
        "departure_conditions": {
            "required_module_ids": req["required_module_ids"],
            "required_completed_action_ids": req["required_completed_action_ids"],
            "crew_status": req["crew_status"],
            "capsule_status": "ready",
            "min_energy": res["minimum_energy_at_departure"],
            "min_oxygen": res["minimum_oxygen_at_departure"],
            "max_elapsed_min": m["departure_deadline_min"],
        },
        "supported_objectives": [
            "fastest",
            "energy_efficient",
            "oxygen_efficient",
            "battery_efficient",
            "balanced",
        ],
    }