"""Unit tests for all Python backend simulation, export, and sandbox modules."""

import math
import unittest

from fastapi.testclient import TestClient

from backend.chemistry import compute_chemistry
from backend.export_service import export_visualization
from backend.fractals import compute_fractal
from backend.main import app
from backend.mathematics import compute_2d_curve, compute_3d_surface, compute_ode_phase, compute_taylor_series
from backend.physics import PhysicsSimulationState
from backend.sandbox import execute_sandbox_code
from backend.waves import compute_wave_frame


class BackendTests(unittest.TestCase):
    def test_math_2d_and_3d_and_taylor_and_ode(self) -> None:
        r2 = compute_2d_curve({"formula": "sin(x)", "x_max": 3.5, "resolution": 120})
        self.assertEqual(r2["mode"], "math_2d")
        self.assertEqual(len(r2["x"]), 120)
        self.assertIn("cos", r2["derivative_latex"])
        # Brentq should find pi (~3.141593) cleanly
        self.assertTrue(any(abs(rt - math.pi) < 1e-4 for rt in r2["roots"]))
        # Extrema at +/- pi/2 (~1.5708)
        self.assertTrue(any(abs(ex["x"] - math.pi / 2) < 1e-3 and ex["kind"] == "max" for ex in r2["extrema"]))

        r3 = compute_3d_surface({"formula": "cos(x) * sin(y)", "grid_size": 20})
        self.assertEqual(r3["mode"], "math_3d")
        self.assertEqual(len(r3["z"]), 20)

        rt = compute_taylor_series({"formula": "sin(x)", "x0": 0.0, "order": 5, "x_max": 3.0})
        self.assertEqual(rt["mode"], "math_taylor")
        self.assertLess(rt["metrics"]["local_max_err"], 0.05)

        ro = compute_ode_phase({"ode_system": "van_der_pol", "mu": 1.2}, t_override=0.5)
        self.assertEqual(ro["mode"], "math_ode")
        self.assertGreater(len(ro["vectors"]), 50)
        self.assertEqual(len(ro["trajectories"]), 5)

        with self.assertRaises(ValueError):
            compute_2d_curve({"formula": "__import__('os').system('ls')"})

    def test_physics_simulations_and_conservation(self) -> None:
        for subtype in ("double_pendulum", "gravity", "particles", "em_field", "lorenz"):
            sim = PhysicsSimulationState(subtype=subtype, params={"damping": 0.0})
            s0 = sim.snapshot()
            s1 = sim.step(0.03)
            self.assertGreater(s1["t"], s0["t"])

        # DOP853 undamped double pendulum should conserve energy tightly and produce twin chaos divergence
        dp = PhysicsSimulationState(subtype="double_pendulum", params={"damping": 0.0})
        for _ in range(40):
            snap = dp.step(0.03)
        self.assertLess(snap["metrics"]["energy_drift"], 1e-3)
        self.assertIn("twin_joints", snap)

        # Symplectic Velocity-Verlet solar preset should keep energy drift tiny
        grav = PhysicsSimulationState(subtype="gravity", params={"orbital_preset": "solar_inner"})
        for _ in range(30):
            gsnap = grav.step(0.03)
        self.assertLess(gsnap["metrics"]["energy_drift_pct"], 0.5)

    def test_fractals(self) -> None:
        for sub in ("mandelbrot", "julia", "burning_ship", "newton"):
            res = compute_fractal({"subtype": sub, "width": 160, "height": 120, "max_iter": 30})
            self.assertTrue(res["image_base64"].startswith("data:image/png;base64,"))

    def test_waves_and_ssfm_quantum(self) -> None:
        w2 = compute_wave_frame({"subtype": "interference_2d", "grid_size": 28}, t_override=0.5)
        self.assertEqual(w2["mode"], "wave_2d")

        qp = compute_wave_frame({"subtype": "quantum_packet", "grid_size": 28, "frequency": 2.0}, t_override=0.4)
        self.assertEqual(qp["mode"], "wave_2d")
        self.assertAlmostEqual(qp["metrics"]["norm_integral"], 1.0, delta=0.02)

        tun = compute_wave_frame({"subtype": "quantum_tunneling", "k0": 3.2, "barrier_height": 5.5}, t_override=1.2)
        self.assertEqual(tun["mode"], "wave_tunneling")
        self.assertAlmostEqual(tun["metrics"]["norm_total"], 1.0, delta=0.02)
        total_pct = tun["metrics"]["transmission_pct"] + tun["metrics"]["reflection_pct"] + tun["metrics"]["in_barrier_pct"]
        self.assertAlmostEqual(total_pct, 100.0, delta=0.2)

        w1 = compute_wave_frame({"subtype": "fourier_1d", "harmonics": 4}, t_override=0.5)
        self.assertEqual(w1["mode"], "wave_1d")
        self.assertGreater(len(w1["fft_mag"]), 0)

    def test_chemistry_and_kinetics(self) -> None:
        mol = compute_chemistry({"subtype": "molecule", "molecule": "water", "vib_mode": "bending"}, t_override=0.4)
        self.assertEqual(mol["formula"], "H2O")
        self.assertEqual(mol["metrics"]["ir_freq_cm1"], 1595)

        orb = compute_chemistry({"subtype": "orbital", "orbital_n": 3, "orbital_l": 2, "orbital_m": 0, "samples": 180})
        self.assertEqual(orb["mode"], "chemistry_orbital")
        self.assertGreater(len(orb["points"]), 50)
        self.assertAlmostEqual(orb["metrics"]["mean_radius_a0"], 10.5, delta=0.1)

        kin = compute_chemistry({"subtype": "kinetics", "temperature": 400, "molar_mass_g": 28, "activation_ea": 10})
        self.assertEqual(kin["mode"], "chemistry_kinetics")
        self.assertGreater(kin["metrics"]["reactive_pct"], 0.0)
        self.assertLess(kin["metrics"]["reactive_pct"], 100.0)

    def test_exports(self) -> None:
        for fmt in ("png", "jpg", "svg", "gif"):
            data, _mime, fname = export_visualization("mathematics", "math_2d", {"formula": "sin(x)"}, fmt, 0.0)
            self.assertGreater(len(data), 500)
            self.assertTrue(fname.endswith(f".{fmt}"))

        for mod, sub, prm in [
            ("mathematics", "taylor_series", {"formula": "sin(x)", "order": 5}),
            ("mathematics", "ode_phase", {"ode_system": "van_der_pol"}),
            ("physics", "em_field", {"em_config": "dipole"}),
            ("waves", "quantum_tunneling", {"k0": 3.2}),
            ("chemistry", "kinetics", {"temperature": 350}),
        ]:
            png_bytes, _m, _f = export_visualization(mod, sub, prm, "png", 0.3)
            self.assertGreater(len(png_bytes), 500)

    def test_sandbox_security_and_execution(self) -> None:
        ok_res = execute_sandbox_code("import numpy as np\nimport matplotlib.pyplot as plt\nx = np.linspace(0, 6.28, 50)\nplt.plot(x, np.sin(x))\nprint('mean:', round(float(np.mean(np.sin(x))), 4))")
        self.assertTrue(ok_res["ok"], ok_res.get("error"))
        self.assertIn("mean:", ok_res["stdout"])
        self.assertTrue((ok_res["image_base64"] or "").startswith("data:image/png;base64,"))

        blocked = execute_sandbox_code("import os\nprint(os.listdir('.'))")
        self.assertFalse(blocked["ok"])
        self.assertIn("Blocked import", blocked["error"])

    def test_fastapi_http_and_websocket(self) -> None:
        client = TestClient(app)
        h = client.get("/api/health")
        self.assertEqual(h.status_code, 200)
        self.assertEqual(h.json()["status"], "connected")

        r = client.post("/api/compute", json={"module": "waves", "subtype": "quantum_tunneling", "params": {"k0": 3.4}, "t": 0.5})
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["mode"], "wave_tunneling")

        with client.websocket_connect("/ws/sim") as ws:
            msg = ws.receive_json()
            self.assertEqual(msg["type"], "frame")
            ws.send_json({"action": "play"})
            msg2 = ws.receive_json()
            self.assertTrue(msg2["playing"])
            ws.send_json({"action": "pause"})
            ws.receive_json()


if __name__ == "__main__":
    unittest.main()
