"""
aurora_backend.views
Read-only, JSON-serializable status payloads for UI and NOVA.
"""

from . import state as S
from .simulator import validate_action


def get_station_status(state):
    mods = S.modules(state)
    return {
        "station": state["mission"]["station"],
        "ai_core": state["mission"]["ai_core"],
        "elapsed_min": state["mission"]["elapsed_min"],
        "sim_time": S.iso_sim_time(state),
        "capsule_status": state["mission"]["capsule_status"],
        "departed": state["mission"].get("departed", False),
        "completed_action_ids": list(S.completed_actions(state)),
        "goal_reached": S.goal_reached(state),
        "modules": [
            {
                "id": m["id"],
                "name": m["name"],
                "status": mods[m["id"]]["status"],
                "health_percent": mods[m["id"]]["health_percent"],
            }
            for m in state["modules"]
        ],
    }


def get_sensor_readings(state):
    """Current sensor values per module plus the historical telemetry/log records."""
    readings = []
    for m in state["modules"]:
        readings.append(
            {
                "module_id": m["id"],
                "metric": m["metric"],
                "reading": m["reading"],
                "nominal_reading": m["nominal_reading"],
                "unit": m["unit"],
                "status": m["status"],
                "deviation": m["reading"] - m["nominal_reading"],
            }
        )
    return {
        "readings": readings,
        "telemetry": state["telemetry"],
        "event_logs": state["event_logs"],
    }


def get_robot_status(state):
    out = []
    for b in state["bots"]:
        can_do = [
            a["id"]
            for a in state["repair_actions"]
            if a["required_skill"] in b.get("skills", [])
            and validate_action(state, {"bot_id": b["id"], "action_id": a["id"]})["ok"]
        ]
        out.append(
            {
                "id": b["id"],
                "name": b["name"],
                "battery_units": b["battery_units"],
                "skills": b["skills"],
                "status": b["status"],
                "executable_actions": can_do,
            }
        )
    return {"bots": out}


def get_inventory(state):
    return {
        "parts": [
            {"id": p["id"], "name": p["name"], "quantity": p["quantity"]}
            for p in state["inventory"]
        ]
    }