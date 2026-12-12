import argparse
import os

from copy import deepcopy
from threading import RLock
from typing import Literal

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

import uvicorn

import aurora_backend as backend
import nova


# ==========================================
# REQUEST SCHEMAS
# ==========================================

class ActionRequest(BaseModel):

    bot_id: str
    action_id: str


class OptimizeRequest(BaseModel):

    objective: Literal[
        "fastest",
        "energy_efficient",
        "oxygen_efficient",
        "battery_efficient",
        "balanced"
    ] = "fastest"

    repair_comms: bool = False


class PlanRequest(BaseModel):

    commands: list[ActionRequest] = Field(
        min_length=1,
        max_length=9
    )

    expected_revision: int | None = None


# ==========================================
# NEW CUSTOM MISSION SETTINGS SCHEMA
# ==========================================

class MissionSettingsRequest(BaseModel):

    energy: int = Field(
        default=220,
        ge=140,
        le=300,
        strict=True
    )

    oxygen: int = Field(
        default=460,
        ge=250,
        le=600,
        strict=True
    )

    repair_minutes: int = Field(
        default=360,
        ge=180,
        le=360,
        strict=True
    )

    spark: int = Field(
        default=60,
        ge=30,
        le=100,
        strict=True
    )

    patch: int = Field(
        default=60,
        ge=30,
        le=100,
        strict=True
    )

    scout: int = Field(
        default=50,
        ge=30,
        le=100,
        strict=True
    )


class ChatRequest(BaseModel):

    message: str = Field(
        min_length=1,
        max_length=4000
    )


# ==========================================
# NOVA PLAN FORMAT
# ==========================================

def ui_plan(preview):

    timing = preview["timing"]

    applied = [
        s["applied"]
        for s in preview.get("steps", [])
        if s.get("applied")
    ]

    return {

        "preview_id": preview["preview_id"],

        "objective": preview.get(
            "objective",
            "manual"
        ),

        "repair_comms": preview.get(
            "repair_comms"
        ),

        "commands": preview["commands"],

        "total_duration_minutes":
            timing["repair_duration_minutes"],

        "projected_arrival_utc":
            timing["projected_arrival_utc"],

        "remaining_energy":
            preview["remaining_energy"],

        "remaining_oxygen":
            preview["remaining_oxygen"],

        "remaining_battery":
            preview["remaining_battery"],

        "energy_consumed": sum(
            s["energy_used"]
            for s in applied
        ),

        "oxygen_consumed": sum(
            s["oxygen_used"]
            for s in applied
        ),

        "battery_consumed": sum(
            s["battery_used"]
            for s in applied
        ),

        "projected_return_ready":
            preview["projected_return_ready"]

    }


# ==========================================
# TOOL FEEDBACK SUMMARY
# ==========================================

def summarize_tool(trace):

    result = trace["result"]

    status = result.get(
        "status",
        "completed"
    )

    if (
        result.get("ok") is False
        or result.get("valid") is False
    ):

        status = "invalid"

    elif (
        trace["tool"] == "check_return_readiness"
        and "ready" in result
    ):

        status = (
            "ready"
            if result["ready"]
            else "not_ready"
        )

    violations = (
        result.get("violations")
        or result.get("constraint_violations")
        or []
    )

    return {

        "tool": trace["tool"],

        "status": status,

        "violations": [

            v.get("code", "UNKNOWN")
            if isinstance(v, dict)
            else str(v)

            for v in violations

        ]

    }


# ==========================================
# CREATE FASTAPI APPLICATION
# ==========================================

def create_app(
    client=None,
    model=None,
    provider="gemini"
):

    app = FastAPI(
        title="Aurora-26 Mission Control"
    )

    lock = RLock()

    state = nova.load_data()

    revision = 0

    # Preserve the selected starting conditions.
    # Reset Mission returns to these conditions.

    initial_state = deepcopy(state)


    # ======================================
    # INITIAL MISSION SETTINGS
    # ======================================

    def starting_settings():

        batteries = {

            b["id"]: b["battery_units"]

            for b in initial_state["bots"]

        }

        return {

            "energy":
                initial_state["resources"]["energy_units"],

            "oxygen":
                initial_state["resources"]["oxygen_units"],

            "repair_minutes":
                initial_state["mission"]["departure_deadline_min"],

            **{
                name: batteries[name]

                for name in (
                    "spark",
                    "patch",
                    "scout"
                )
            }

        }


    # ======================================
    # SHARED MISSION STATE
    # ======================================

    def state_payload():

        return deepcopy({

            "revision": revision,

            "mission_settings":
                starting_settings(),

            "meta":
                state["meta"],

            "mission":
                state["mission"],

            "resources":
                state["resources"],

            "crew":
                state["crew"],

            "station_status":
                backend.get_station_status(state),

            "sensors":
                backend.get_sensor_readings(state),

            "robots":
                backend.get_robot_status(state),

            "inventory":
                backend.get_inventory(state),

            "tasks":
                backend.get_available_tasks(state),

            "readiness":
                backend.check_return_readiness(state)

        })


    # ======================================
    # GET CURRENT MISSION STATE
    # ======================================

    @app.get("/api/state")

    def get_state():

        with lock:

            return state_payload()


    # ======================================
    # VALIDATE ROBOT ACTION
    # ======================================

    @app.post("/api/action/validate")

    def validate_action(req: ActionRequest):

        with lock:

            return backend.validate_action(
                state,
                req.model_dump()
            )


    # ======================================
    # EXECUTE ROBOT ACTION
    # ======================================

    @app.post("/api/action/execute")

    def execute_action(req: ActionRequest):

        nonlocal state, revision

        with lock:

            work = deepcopy(state)

            result = backend.apply_action(
                work,
                req.model_dump()
            )

            if result["ok"]:

                state = work

                revision += 1

            return {

                "ok": result["ok"],

                "result": result,

                "state": state_payload()

            }


    # ======================================
    # OPTIMIZE REPAIR PLAN
    # ======================================

    @app.post("/api/plan/optimize")

    def optimize_plan(req: OptimizeRequest):

        with lock:

            result = backend.optimize_plan(
                state,
                **req.model_dump()
            )

            return {

                **result,

                "revision": revision

            }


    # ======================================
    # SIMULATE PLAN
    # ======================================

    @app.post("/api/plan/simulate")

    def simulate_plan(req: PlanRequest):

        with lock:

            start_elapsed = (
                state["mission"]["elapsed_min"]
            )

            result = backend.simulate_plan(

                state,

                [
                    c.model_dump()
                    for c in req.commands
                ]

            )

            end = result.pop("final_state")

            return {

                **result,

                "revision": revision,

                "start_elapsed_min":
                    start_elapsed,

                "projected_return_ready": (

                    result["ok"]

                    and backend.check_return_readiness(
                        end
                    )["ready"]

                )

            }


    # ======================================
    # EXECUTE APPROVED PLAN
    # ======================================

    @app.post("/api/plan/execute")

    def execute_plan(req: PlanRequest):

        nonlocal state, revision

        with lock:

            # Reject outdated previews.

            if (

                req.expected_revision is not None

                and req.expected_revision != revision

            ):

                return {

                    "ok": False,

                    "executed": [],

                    "state": state_payload(),

                    "violations": [

                        {

                            "code": "STALE_PREVIEW",

                            "message":
                                "Mission changed. Preview the plan again."

                        }

                    ]

                }


            # Revalidate the complete plan
            # against the current mission state.

            result = backend.simulate_plan(

                state,

                [
                    c.model_dump()
                    for c in req.commands
                ]

            )

            if not result["ok"]:

                return {

                    "ok": False,

                    "executed": [],

                    "violations":
                        result["violations"],

                    "state":
                        state_payload()

                }


            state = result["final_state"]

            revision += 1

            return {

                "ok": True,

                "executed":
                    result["steps"],

                "violations": [],

                "state":
                    state_payload()

            }


    # ======================================
    # AUTHORIZE DEPARTURE
    # ======================================

    @app.post("/api/depart")

    def depart():

        nonlocal state, revision

        with lock:

            work = deepcopy(state)

            result = backend.depart(work)

            if result["ok"]:

                state = work

                revision += 1

            return {

                "ok": result["ok"],

                "result": result,

                "state": state_payload()

            }


    # ======================================
    # NEW: CONFIGURE CUSTOM MISSION
    # ======================================

    @app.post("/api/mission/configure")

    def configure_mission(
        req: MissionSettingsRequest
    ):

        nonlocal state
        nonlocal revision
        nonlocal initial_state

        with lock:

            # Start from the original dataset.

            candidate = nova.load_data()


            # APPLY ENERGY AND OXYGEN

            candidate["resources"]["energy_units"] = (
                req.energy
            )

            candidate["resources"]["oxygen_units"] = (
                req.oxygen
            )


            # APPLY REPAIR WINDOW

            candidate["mission"]["departure_deadline_min"] = (
                req.repair_minutes
            )


            # APPLY ROBOT BATTERIES

            values = req.model_dump()

            for bot in candidate["bots"]:

                bot["battery_units"] = (
                    values[bot["id"]]
                )


            # ==================================
            # CHECK CSP FEASIBILITY
            # ==================================

            result = backend.optimize_plan(

                candidate,

                objective="fastest",

                repair_comms=False

            )


            # Reject impossible conditions.
            # The current mission remains unchanged.

            if (

                result["status"] != "feasible"

                or not result.get(
                    "projected_return_ready"
                )

            ):

                raise HTTPException(

                    status_code=422,

                    detail=(
                        "No safe return plan exists "
                        "for these settings. Increase "
                        "resources, robot batteries "
                        "or repair time."
                    )

                )


            # ==================================
            # APPLY VALID CONDITIONS
            # ==================================

            initial_state = deepcopy(candidate)

            state = candidate

            revision += 1

            return {

                "ok": True,

                "state":
                    state_payload(),

                "feasible_plan":
                    result

            }


    # ======================================
    # RESET MISSION
    # ======================================

    @app.post("/api/reset")

    def reset():

        nonlocal state, revision

        with lock:

            # Reset to the last selected
            # custom starting conditions.

            state = deepcopy(initial_state)

            revision += 1

            return {

                "ok": True,

                "state": state_payload()

            }


    # ======================================
    # NOVA LLM CHAT
    # ======================================

    @app.post("/api/nova/chat")

    def nova_chat(req: ChatRequest):

        if not req.message.strip():

            raise HTTPException(
                422,
                "Enter a question."
            )

        if client is None or model is None:

            raise HTTPException(

                503,

                "Start mission_api.py with a configured LLM provider."

            )


        # Provide NOVA with the CURRENT state.

        with lock:

            snapshot = deepcopy(state)

            snapshot_revision = revision


        # NOVA planning is read-only.

        try:

            response = nova.ask(

                req.message.strip(),

                client,

                model,

                nova.MissionTools(snapshot),

                provider

            )

        except Exception as exc:

            print(
                "NOVA request failed:",
                type(exc).__name__
            )

            raise HTTPException(

                502,

                "NOVA request failed. Check backend configuration."

            ) from None


        # Check whether the mission changed
        # while the LLM was processing.

        with lock:

            if revision != snapshot_revision:

                raise HTTPException(

                    409,

                    "Mission changed during planning. Ask NOVA again."

                )


        if response.source != "llm":

            raise HTTPException(

                502,

                "NOVA could not complete the request. Check the API key and model."

            )


        plans = [

            ui_plan(p)

            for p in response.available_previews

            if p.get("valid")

        ]


        selected = response.plan_preview

        suggested = (

            ui_plan(selected)

            if (

                selected

                and selected.get("valid")

                and selected.get("commands")

            )

            else None

        )


        return {

            "reply":
                response.message,

            "source":
                response.source,

            "warnings":
                response.warnings,

            "suggested_plan":
                suggested,

            "available_plans":
                plans,

            "planning_attempts_used":
                response.planning_attempts_used,

            "max_planning_attempts":
                response.max_planning_attempts,

            "current_return_ready":
                response.current_return_ready,

            "requires_user_approval":
                response.requires_user_approval,

            "tool_trace": [

                summarize_tool(t)

                for t in response.tool_trace

            ],

            "revision":
                snapshot_revision

        }


    return app


# ==========================================
# START WEB BACKEND
# ==========================================

def main():

    parser = argparse.ArgumentParser()

    parser.add_argument(

        "--provider",

        choices=list(nova.PROVIDERS),

        default=os.getenv(
            "LLM_PROVIDER",
            "gemini"
        )

    )

    args = parser.parse_args()


    client, model = nova.configure_api(
        args.provider
    )


    app = create_app(

        client,

        model,

        args.provider

    )


    print()
    print("AURORA-26 WEB BACKEND")
    print("Provider:", args.provider)
    print("Model:", model)
    print("NOVA: CONNECTED")
    print("CSP: CONNECTED")
    print("CUSTOM MISSION SETTINGS: ENABLED")
    print()


    uvicorn.run(
        app,
        host="0.0.0.0" if os.getenv("PORT") else "127.0.0.1",
        port=int(os.getenv("PORT", "8000")),
        workers=1
    )


if __name__ == "__main__":

    main()