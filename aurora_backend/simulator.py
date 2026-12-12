"""
aurora_backend.simulator
Deterministic sequential execution engine.
"""

from . import state as S


def _violation(code, message, **details):
    v = {"code": code, "message": message}
    if details:
        v["details"] = details
    return v


def validate_action(state, cmd):
    """Check cmd = {"bot_id": ..., "action_id": ...} against every rule."""
    violations = []

    if S.mission(state).get("departed"):
        violations.append(
            _violation(S.E_DEPARTED, "Kapsül ayrıldı; görev tamamlandı.")
        )
        return {"ok": False, "violations": violations}

    if not isinstance(cmd, dict):
        violations.append(
            _violation(
                S.E_INVALID_COMMAND,
                "Komut sözlüğü olmalı: {'bot_id': ..., 'action_id': ...}.",
            )
        )
        return {"ok": False, "violations": violations}

    bot_id = cmd.get("bot_id")
    action_id = cmd.get("action_id")
    if not isinstance(action_id, str) or not isinstance(bot_id, str):
        violations.append(
            _violation(
                S.E_INVALID_COMMAND,
                "Komut 'bot_id' ve 'action_id' dizgileri gerektirir.",
            )
        )
        return {"ok": False, "violations": violations}

    actions = S.repair_actions(state)
    bots = S.bots(state)
    if action_id not in actions:
        violations.append(
            _violation(
                S.E_UNKNOWN_ACTION,
                f"Bilinmeyen görev: {action_id!r}.",
                action_id=action_id,
            )
        )
    if bot_id not in bots:
        violations.append(
            _violation(
                S.E_UNKNOWN_BOT,
                f"Bilinmeyen robot: {bot_id!r}.",
                bot_id=bot_id,
            )
        )
    if violations:
        return {"ok": False, "violations": violations}

    action = actions[action_id]
    bot = bots[bot_id]
    done = set(S.completed_actions(state))
    inv = S.inventory(state)
    res = S.resources(state)
    mods = S.modules(state)

    if action["required_skill"] not in bot.get("skills", []):
        violations.append(
            _violation(
                S.E_SKILL_MISMATCH,
                f"{bot_id}, '{action['required_skill']}' yeteneğine sahip değil.",
                required_skill=action["required_skill"],
                bot_skills=bot.get("skills", []),
            )
        )

    if action_id in done:
        violations.append(
            _violation(S.E_ALREADY_COMPLETED, f"'{action_id}' zaten tamamlandı.")
        )

    for other in action.get("exclusive_with", []):
        if other in done:
            violations.append(
                _violation(
                    S.E_EXCLUSIVE_CONFLICT,
                    f"'{action_id}', '{other}' ile çakışıyor; aynı planda birlikte olamaz.",
                )
            )

    missing = [d for d in action.get("depends_on", []) if d not in done]
    if missing:
        violations.append(
            _violation(
                S.E_DEPENDENCY_NOT_MET,
                f"Ön koşul görevler eksik: {', '.join(missing)}.",
                missing=missing,
            )
        )

    not_nominal = [
        m
        for m in action.get("required_nominal_modules", [])
        if mods[m]["status"] != "nominal"
    ]
    if not_nominal:
        violations.append(
            _violation(
                S.E_MODULE_NOT_NOMINAL,
                f"Modüller nominal değil: {', '.join(not_nominal)}.",
                modules=not_nominal,
            )
        )

    short = {
        p: n
        for p, n in action.get("parts_required", {}).items()
        if inv.get(p, 0) < n
    }
    if short:
        violations.append(
            _violation(
                S.E_PART_UNAVAILABLE,
                "Yedek parça stoğu yetersiz.",
                missing=short,
            )
        )

    if bot["battery_units"] < action["battery_cost"]:
        violations.append(
            _violation(
                S.E_INSUFFICIENT_BATTERY,
                f"{bot_id} bataryası yetersiz ({bot['battery_units']} < {action['battery_cost']}).",
            )
        )

    if res["energy_units"] < action["energy_cost"]:
        violations.append(
            _violation(
                S.E_INSUFFICIENT_ENERGY,
                f"Enerji yetersiz ({res['energy_units']} < {action['energy_cost']}).",
            )
        )

    deadline = S.mission(state)["departure_deadline_min"]
    elapsed_after = S.mission(state)["elapsed_min"] + action["duration_min"]
    if elapsed_after > deadline:
        violations.append(
            _violation(
                S.E_TIME_LIMIT,
                f"Komut süreyi {elapsed_after} dk ile {deadline} dk sınırının üzerine çıkarır.",
            )
        )

    oxygen_after = res["oxygen_units"] - action["duration_min"] * S.oxygen_rate(state)
    if oxygen_after < 0:
        violations.append(
            _violation(
                S.E_INSUFFICIENT_OXYGEN,
                f"Oksijen sıfırın altına iner ({oxygen_after}).",
            )
        )

    return {"ok": not violations, "violations": violations}


def apply_action(state, cmd):
    """Validate then execute cmd on the given state (mutates it on success)."""
    check = validate_action(state, cmd)
    if not check["ok"]:
        return {"ok": False, "violations": check["violations"], "applied": None}

    action = S.repair_actions(state)[cmd["action_id"]]
    bot = S.bots(state)[cmd["bot_id"]]
    res = S.resources(state)
    mods = S.modules(state)

    rate_before = S.oxygen_rate(state)
    oxygen_used = action["duration_min"] * rate_before

    S.mission(state)["elapsed_min"] += action["duration_min"]
    res["energy_units"] -= action["energy_cost"]
    res["oxygen_units"] -= oxygen_used
    bot["battery_units"] -= action["battery_cost"]

    for part_id, qty in action.get("parts_required", {}).items():
        for item in state["inventory"]:
            if item["id"] == part_id:
                item["quantity"] -= qty

    for mod_id, new_status in action.get("module_updates", {}).items():
        mod = mods[mod_id]
        mod["status"] = new_status
        if new_status == "nominal":
            mod["health_percent"] = 100
            mod["reading"] = mod["nominal_reading"]

    S.completed_actions(state).append(action["id"])

    return {
        "ok": True,
        "violations": [],
        "applied": {
            "action_id": action["id"],
            "bot_id": bot["id"],
            "duration_min": action["duration_min"],
            "energy_used": action["energy_cost"],
            "battery_used": action["battery_cost"],
            "oxygen_used": oxygen_used,
            "oxygen_rate_per_min": rate_before,
            "elapsed_min": S.mission(state)["elapsed_min"],
            "module_updates": action.get("module_updates", {}),
        },
    }


def simulate_plan(state, cmds):
    """Run a command list sequentially on a deep copy."""
    work = S.deep_copy(state)
    steps = []
    violations = []

    for i, cmd in enumerate(cmds):
        result = apply_action(work, cmd)
        steps.append(
            {
                "index": i,
                "cmd": cmd,
                "ok": result["ok"],
                "violations": result["violations"],
                "applied": result.get("applied"),
            }
        )
        if not result["ok"]:
            violations = result["violations"]
            break

    executed = sum(1 for s in steps if s["ok"])
    res = S.resources(work)
    metrics = {
        "elapsed_min": S.mission(work)["elapsed_min"],
        "energy_units": res["energy_units"],
        "oxygen_units": res["oxygen_units"],
        "battery_units": {b["id"]: b["battery_units"] for b in work["bots"]},
        "completed_action_ids": list(S.completed_actions(work)),
        "module_status": {m["id"]: m["status"] for m in work["modules"]},
        "goal_reached": S.goal_reached(work),
    }

    return {
        "ok": len(violations) == 0,
        "violations": violations,
        "steps": steps,
        "executed_count": executed,
        "metrics": metrics,
        "final_state": work,
    }


def validate_plan(state, cmds):
    """simulate_plan without the heavy final_state payload."""
    result = simulate_plan(state, cmds)
    result.pop("final_state", None)
    return result


def get_available_tasks(state):
    """Every action with static/executable status and blocker codes."""
    out = []
    done = set(S.completed_actions(state))
    for action in state["repair_actions"]:
        aid = action["id"]
        blockers = []
        if aid in done:
            blockers.append(S.E_ALREADY_COMPLETED)
        for other in action.get("exclusive_with", []):
            if other in done:
                blockers.append(S.E_EXCLUSIVE_CONFLICT)
        missing = [d for d in action.get("depends_on", []) if d not in done]
        if missing:
            blockers.append(S.E_DEPENDENCY_NOT_MET)
        mods = S.modules(state)
        not_nominal = [
            m
            for m in action.get("required_nominal_modules", [])
            if mods[m]["status"] != "nominal"
        ]
        if not_nominal:
            blockers.append(S.E_MODULE_NOT_NOMINAL)

        capable_bots = [
            b["id"]
            for b in state["bots"]
            if action["required_skill"] in b.get("skills", [])
        ]
        executable = any(
            validate_action(state, {"bot_id": bot_id, "action_id": aid})["ok"]
            for bot_id in capable_bots
        )

        out.append(
            {
                "action_id": aid,
                "name": action["name"],
                "required_skill": action["required_skill"],
                "capable_bots": capable_bots,
                "duration_min": action["duration_min"],
                "energy_cost": action["energy_cost"],
                "battery_cost": action["battery_cost"],
                "parts_required": action.get("parts_required", {}),
                "executable_now": executable,
                "blocked_by": sorted(set(blockers)),
            }
        )
    return out