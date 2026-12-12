import json
import unittest

from aurora_backend import (
    E_ALREADY_COMPLETED,
    E_DEPARTED,
    E_DEPENDENCY_NOT_MET,
    E_EXCLUSIVE_CONFLICT,
    E_INSUFFICIENT_BATTERY,
    E_INSUFFICIENT_ENERGY,
    E_MODULE_NOT_NOMINAL,
    E_NOT_READY,
    E_SKILL_MISMATCH,
    E_TIME_LIMIT,
    OBJECTIVES,
    apply_action,
    check_return_readiness,
    depart,
    describe_constraints,
    get_available_tasks,
    get_inventory,
    get_robot_status,
    get_sensor_readings,
    get_station_status,
    load_initial_state,
    optimize_plan,
    reset_mission,
    simulate_plan,
    validate_action,
    validate_plan,
)


class TestAuroraBackend(unittest.TestCase):
    def setUp(self):
        self.state = load_initial_state()

    def test_first_scan_matches_official_example(self):
        res = apply_action(self.state, {"bot_id": "scout", "action_id": "scan"})
        self.assertTrue(res["ok"])
        self.assertEqual(self.state["mission"]["elapsed_min"], 15)
        self.assertEqual(self.state["resources"]["energy_units"], 212)
        self.assertEqual(self.state["resources"]["oxygen_units"], 430)
        scout = next(b for b in self.state["bots"] if b["id"] == "scout")
        self.assertEqual(scout["battery_units"], 42)
        power = next(m for m in self.state["modules"] if m["id"] == "power")
        self.assertEqual(power["status"], "critical")

    def test_validation_rules_and_no_mutation_on_failure(self):
        snapshot = json.dumps(self.state, sort_keys=True)

        # Dependency missing: power_fix before scan
        r1 = apply_action(self.state, {"bot_id": "spark", "action_id": "power_fix"})
        self.assertFalse(r1["ok"])
        self.assertEqual(r1["violations"][0]["code"], E_DEPENDENCY_NOT_MET)
        self.assertEqual(json.dumps(self.state, sort_keys=True), snapshot)

        # Skill mismatch: scan with spark
        r2 = validate_action(self.state, {"bot_id": "spark", "action_id": "scan"})
        self.assertFalse(r2["ok"])
        self.assertEqual(r2["violations"][0]["code"], E_SKILL_MISMATCH)

        # Repeat action rejected
        self.assertTrue(apply_action(self.state, {"bot_id": "scout", "action_id": "scan"})["ok"])
        r3 = apply_action(self.state, {"bot_id": "scout", "action_id": "scan"})
        self.assertFalse(r3["ok"])
        self.assertEqual(r3["violations"][0]["code"], E_ALREADY_COMPLETED)

    def test_exclusive_life_actions(self):
        self.assertTrue(apply_action(self.state, {"bot_id": "scout", "action_id": "scan"})["ok"])
        self.assertTrue(apply_action(self.state, {"bot_id": "spark", "action_id": "power_fix"})["ok"])
        self.assertTrue(apply_action(self.state, {"bot_id": "patch", "action_id": "life_fast"})["ok"])

        res = validate_action(self.state, {"bot_id": "patch", "action_id": "life_eco"})
        self.assertFalse(res["ok"])
        codes = {v["code"] for v in res["violations"]}
        self.assertIn(E_EXCLUSIVE_CONFLICT, codes)

    def test_verify_requires_nominal_modules(self):
        # Even if verify were forced, required modules are not nominal initially
        res = validate_action(self.state, {"bot_id": "scout", "action_id": "verify"})
        self.assertFalse(res["ok"])
        codes = {v["code"] for v in res["violations"]}
        self.assertIn(E_DEPENDENCY_NOT_MET, codes)
        self.assertIn(E_MODULE_NOT_NOMINAL, codes)

    def test_resource_and_deadline_boundaries(self):
        # Exceed time limit
        self.state["mission"]["elapsed_min"] = 350
        r_time = validate_action(self.state, {"bot_id": "scout", "action_id": "scan"})
        self.assertFalse(r_time["ok"])
        self.assertEqual(r_time["violations"][0]["code"], E_TIME_LIMIT)

        # Exact boundary allowed
        self.state["mission"]["elapsed_min"] = 345
        r_ok = validate_action(self.state, {"bot_id": "scout", "action_id": "scan"})
        self.assertTrue(r_ok["ok"])

        # Insufficient battery
        scout = next(b for b in self.state["bots"] if b["id"] == "scout")
        scout["battery_units"] = 7
        r_bat = validate_action(self.state, {"bot_id": "scout", "action_id": "scan"})
        self.assertFalse(r_bat["ok"])
        self.assertEqual(r_bat["violations"][0]["code"], E_INSUFFICIENT_BATTERY)

        # Insufficient station energy
        scout["battery_units"] = 50
        self.state["resources"]["energy_units"] = 7
        r_eng = validate_action(self.state, {"bot_id": "scout", "action_id": "scan"})
        self.assertFalse(r_eng["ok"])
        self.assertEqual(r_eng["violations"][0]["code"], E_INSUFFICIENT_ENERGY)

    def test_reference_sequences_a_b_c_d(self):
        seq_a = [
            {"bot_id": "scout", "action_id": "scan"},
            {"bot_id": "spark", "action_id": "power_fix"},
            {"bot_id": "patch", "action_id": "life_fast"},
            {"bot_id": "spark", "action_id": "attitude_fix"},
            {"bot_id": "scout", "action_id": "calibrate"},
            {"bot_id": "patch", "action_id": "dock_fix"},
            {"bot_id": "scout", "action_id": "verify"},
        ]
        seq_b = [
            {"bot_id": "patch", "action_id": "life_eco"} if c["action_id"] == "life_fast" else c
            for c in seq_a
        ]
        seq_c = seq_a[:-1] + [{"bot_id": "spark", "action_id": "comms_fix"}] + [seq_a[-1]]
        seq_d = seq_b[:-1] + [{"bot_id": "spark", "action_id": "comms_fix"}] + [seq_b[-1]]

        expected = [
            (seq_a, 190, 70, 190, {"spark": 15, "patch": 27, "scout": 17}),
            (seq_b, 215, 87, 140, {"spark": 15, "patch": 20, "scout": 17}),
            (seq_c, 210, 58, 170, {"spark": 5, "patch": 27, "scout": 17}),
            (seq_d, 235, 75, 120, {"spark": 5, "patch": 20, "scout": 17}),
        ]

        original_snapshot = json.dumps(self.state, sort_keys=True)
        for seq, dur, eng, oxy, bats in expected:
            sim = simulate_plan(self.state, seq)
            self.assertTrue(sim["ok"])
            self.assertEqual(sim["metrics"]["elapsed_min"], dur)
            self.assertEqual(sim["metrics"]["energy_units"], eng)
            self.assertEqual(sim["metrics"]["oxygen_units"], oxy)
            self.assertEqual(sim["metrics"]["battery_units"], bats)
            self.assertTrue(check_return_readiness(sim["final_state"])["ready"])
            # Preview must never mutate input state
            self.assertEqual(json.dumps(self.state, sort_keys=True), original_snapshot)

    def test_departure_gating_and_reset(self):
        # Initial state cannot depart
        init_dep = depart(self.state)
        self.assertFalse(init_dep["ok"])
        self.assertEqual(init_dep["violations"][0]["code"], E_NOT_READY)

        plan = optimize_plan(self.state, objective="fastest")
        sim = simulate_plan(self.state, plan["commands"])
        ready_state = sim["final_state"]

        dep1 = depart(ready_state)
        self.assertTrue(dep1["ok"])
        self.assertEqual(dep1["departed_at"], "2026-12-25T01:10:00Z")
        self.assertEqual(dep1["arrival_time"], "2026-12-25T03:10:00Z")

        # Second departure rejected
        dep2 = depart(ready_state)
        self.assertFalse(dep2["ok"])
        self.assertEqual(dep2["violations"][0]["code"], E_DEPARTED)

        # Actions after departure rejected
        act_after = apply_action(ready_state, {"bot_id": "spark", "action_id": "comms_fix"})
        self.assertFalse(act_after["ok"])
        self.assertEqual(act_after["violations"][0]["code"], E_DEPARTED)

        # Reset restores initial state
        fresh = reset_mission()
        self.assertFalse(fresh["mission"]["departed"])
        self.assertEqual(fresh["mission"]["elapsed_min"], 0)
        self.assertEqual(fresh["resources"]["energy_units"], 220)

    def test_solver_objectives_and_nova_contract_serializable(self):
        for obj in OBJECTIVES:
            res = optimize_plan(self.state, objective=obj, repair_comms=False)
            self.assertEqual(res["status"], "feasible")
            self.assertTrue(res["projected_return_ready"])
            val = validate_plan(self.state, res["commands"])
            self.assertTrue(val["ok"])
            json.dumps(res)  # Must be 100% JSON serializable

        # With optional comms repair
        res_comms = optimize_plan(self.state, objective="fastest", repair_comms=True)
        self.assertEqual(res_comms["status"], "feasible")
        self.assertEqual(res_comms["total_duration_minutes"], 210)
        self.assertEqual(res_comms["remaining_energy"], 58)
        self.assertEqual(res_comms["remaining_oxygen"], 170)

        # Check all read-only NOVA view functions are JSON serializable
        for payload in (
            describe_constraints(self.state),
            get_station_status(self.state),
            get_sensor_readings(self.state),
            get_robot_status(self.state),
            get_inventory(self.state),
            get_available_tasks(self.state),
        ):
            json.dumps(payload)


if __name__ == "__main__":
    unittest.main()