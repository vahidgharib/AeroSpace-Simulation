"""
aurora_backend.readiness
Departure gating: check_return_readiness (pure) and depart (mutating).
"""

from datetime import timedelta
from . import state as S


def _violation(code, message, **details):
    v = {"code": code, "message": message}
    if details:
        v["details"] = details
    return v


def _arrival_iso(state):
    return (
        S.sim_time(state)
        + timedelta(minutes=S.mission(state)["return_duration_min"])
    ).strftime("%Y-%m-%dT%H:%M:%SZ")


def check_return_readiness(state):
    """Every departure condition, data-backed. Pure; never mutates state."""
    mission = S.mission(state)
    res = S.resources(state)
    mods = S.modules(state)
    req = S.launch_requirements(state)
    done = set(S.completed_actions(state))

    expected_crew_status = req.get("crew_status", "safe")
    missing_modules = [
        m for m in req["required_module_ids"] if mods[m]["status"] != "nominal"
    ]
    missing_actions = [
        a for a in req["required_completed_action_ids"] if a not in done
    ]
    crew_unsafe = [
        c["id"] for c in state["crew"] if c["status"] != expected_crew_status
    ]

    elapsed = mission["elapsed_min"]
    return_dur = mission["return_duration_min"]
    max_total = mission["departure_deadline_min"] + return_dur

    checks = [
        {
            "id": "capsule_ready",
            "ok": mission.get("capsule_status") == "ready",
            "detail": mission.get("capsule_status"),
        },
        {
            "id": "not_departed",
            "ok": not mission.get("departed"),
            "detail": "already_departed" if mission.get("departed") else "on_station",
        },
        {
            "id": "modules_nominal",
            "ok": not missing_modules,
            "missing": missing_modules,
        },
        {
            "id": "required_actions_done",
            "ok": not missing_actions,
            "missing": missing_actions,
        },
        {
            "id": "crew_safe",
            "ok": not crew_unsafe,
            "missing": crew_unsafe,
        },
        {
            "id": "energy_reserve",
            "ok": res["energy_units"] >= res["minimum_energy_at_departure"],
            "detail": {
                "have": res["energy_units"],
                "need": res["minimum_energy_at_departure"],
            },
        },
        {
            "id": "oxygen_reserve",
            "ok": res["oxygen_units"] >= res["minimum_oxygen_at_departure"],
            "detail": {
                "have": res["oxygen_units"],
                "need": res["minimum_oxygen_at_departure"],
            },
        },
        {
            "id": "time_window",
            "ok": elapsed + return_dur <= max_total,
            "detail": {
                "elapsed_min": elapsed,
                "arrival_if_depart_now_min": elapsed + return_dur,
            },
        },
    ]

    failed = [c["id"] for c in checks if not c["ok"]]
    return {
        "ready": not failed,
        "mission_complete": bool(mission.get("departed")),
        "checks": checks,
        "failed_checks": failed,
        "violations": [
            {"code": S.E_NOT_READY, "message": c["id"]}
            for c in checks
            if not c["ok"]
        ],
        "elapsed_min": elapsed,
        "sim_time": S.iso_sim_time(state),
        "arrival_time_if_depart_now": (
            _arrival_iso(state) if not mission.get("departed") else None
        ),
    }


def depart(state):
    """Confirm departure when every condition holds. Mutates state on success."""
    if S.mission(state).get("departed"):
        return {
            "ok": False,
            "violations": [_violation(S.E_DEPARTED, "Kapsül zaten ayrıldı.")],
            "readiness": check_return_readiness(state),
        }

    readiness = check_return_readiness(state)
    if not readiness["ready"]:
        return {
            "ok": False,
            "violations": readiness["violations"],
            "readiness": readiness,
        }

    S.mission(state)["departed"] = True
    S.mission(state)["arrival_time"] = _arrival_iso(state)
    return {
        "ok": True,
        "violations": [],
        "departed_at": readiness["sim_time"],
        "arrival_time": S.mission(state)["arrival_time"],
        "readiness": check_return_readiness(state),
    }