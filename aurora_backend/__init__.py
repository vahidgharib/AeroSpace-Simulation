"""
aurora_backend — deterministic mission backend for Aurora-26 (NOVA tool layer).

The teammate's LLM (NOVA) only needs these functions; every input/output is a
JSON-serializable dict, and no function mutates the caller's state unless the
name says so (apply_action / depart).
"""

from .state import (
    E_ALREADY_COMPLETED,
    E_DEPARTED,
    E_DEPENDENCY_NOT_MET,
    E_EXCLUSIVE_CONFLICT,
    E_INSUFFICIENT_BATTERY,
    E_INSUFFICIENT_ENERGY,
    E_INSUFFICIENT_OXYGEN,
    E_INVALID_COMMAND,
    E_MODULE_NOT_NOMINAL,
    E_NOT_READY,
    E_PART_UNAVAILABLE,
    E_SKILL_MISMATCH,
    E_TIME_LIMIT,
    E_UNKNOWN_ACTION,
    E_UNKNOWN_BOT,
    describe_constraints,
    deep_copy,
    goal_reached,
    iso_sim_time,
    load_dataset,
    load_initial_state,
    reset_mission,
    sim_time,
)
from .simulator import (
    apply_action,
    get_available_tasks,
    simulate_plan,
    validate_action,
    validate_plan,
)
from .solver import OBJECTIVES, optimize_plan
from .readiness import check_return_readiness, depart
from .views import (
    get_inventory,
    get_robot_status,
    get_sensor_readings,
    get_station_status,
)

__all__ = [
    # state
    "load_initial_state", "reset_mission", "load_dataset", "deep_copy",
    "sim_time", "iso_sim_time", "goal_reached", "describe_constraints",
    # views
    "get_station_status", "get_sensor_readings", "get_robot_status",
    "get_inventory", "get_available_tasks",
    # execution
    "validate_action", "apply_action", "simulate_plan", "validate_plan",
    # search
    "optimize_plan", "OBJECTIVES",
    # departure
    "check_return_readiness", "depart",
    # error codes
    "E_INVALID_COMMAND", "E_UNKNOWN_ACTION", "E_UNKNOWN_BOT",
    "E_SKILL_MISMATCH", "E_DEPENDENCY_NOT_MET", "E_MODULE_NOT_NOMINAL",
    "E_PART_UNAVAILABLE", "E_EXCLUSIVE_CONFLICT", "E_ALREADY_COMPLETED",
    "E_INSUFFICIENT_ENERGY", "E_INSUFFICIENT_BATTERY", "E_INSUFFICIENT_OXYGEN",
    "E_TIME_LIMIT", "E_DEPARTED", "E_NOT_READY",
]