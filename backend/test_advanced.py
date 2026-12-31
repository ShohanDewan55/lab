"""Comprehensive unit tests for expanded Mathematics, Physics, Chemistry & Biology modules, CSV/MP4 exports, and hardened Sandbox."""

import math
import unittest

from fastapi.testclient import TestClient

from backend.chem_bio import (
    balance_chemical_equation,
    compute_acid_base_ph,
    compute_cell_3d,
    compute_dna_protein_3d,
    compute_periodic_element,
    compute_reaction_stoichiometry,
    get_periodic_table_data,
)
from backend.export_service import export_visualization
from backend.main import app
from backend.math_advanced import (
    compute_complex_math,
    compute_geometry,
    compute_linear_algebra,
    compute_number_theory,
    compute_probability_stats,
    compute_vector_calculus,
)
from backend.physics_advanced import (
    FluidDynamicsState,
    compute_electric_circuit,
    compute_optics,
    compute_relativity,
    compute_sound_waves,
    compute_thermodynamics,
)
from backend.sandbox import execute_sandbox_code


class AdvancedBackendTests(unittest.TestCase):
    def test_math_advanced_modules(self) -> None:
        vc = compute_vector_calculus({"vc_mode": "curl", "a": 1.2, "path_radius": 2.0})
        self.assertEqual(vc["mode"], "math_vector_calculus")
        self.assertGreater(len(vc["vectors"]), 50)

        vc_surf = compute_vector_calculus({"vc_mode": "surface_integral"})
        self.assertEqual(vc_surf["mode"], "math_3d")

        la2 = compute_linear_algebra({"la_mode": "transform_2d", "a11": 2.0, "a12": 0.0, "a21": 0.0, "a22": 3.0})
        self.assertAlmostEqual(la2["metrics"]["determinant"], 6.0, delta=1e-3)

        la3 = compute_linear_algebra({"la_mode": "transform_3d", "a11": 1.5, "a22": 1.0, "a33": 2.0, "rot_deg": 0.0})
        self.assertEqual(la3["mode"], "math_linear_3d")
        self.assertAlmostEqual(la3["metrics"]["determinant"], 3.0, delta=1e-3)

        prob = compute_probability_stats({"prob_mode": "distributions", "dist_name": "normal", "mu": 1.0, "sigma": 2.0})
        self.assertAlmostEqual(prob["metrics"]["mean"], 1.0, delta=1e-3)
        self.assertAlmostEqual(prob["metrics"]["variance"], 4.0, delta=1e-3)

        mc = compute_probability_stats({"prob_mode": "monte_carlo", "n_samples": 1200})
        self.assertAlmostEqual(mc["metrics"]["pi_estimate"], math.pi, delta=0.25)

        reg = compute_probability_stats({"prob_mode": "regression", "mu": 1.5, "noise": 0.2})
        self.assertGreater(reg["metrics"]["r_squared"], 0.9)

        c_dom = compute_complex_math({"complex_mode": "domain_coloring", "complex_fn": "cubic_roots"})
        self.assertTrue(c_dom["image_base64"].startswith("data:image/png;base64,"))
        c_conf = compute_complex_math({"complex_mode": "conformal_map", "complex_fn": "joukowsky"})
        self.assertEqual(c_conf["mode"], "math_conformal")

        geo = compute_geometry({"geo_mode": "conic_sections", "eccentricity": 0.6})
        self.assertEqual(geo["conic_kind"], "Ellipse")
        geo3d = compute_geometry({"geo_mode": "geometry_3d", "solid_type": "icosahedron"})
        self.assertEqual(geo3d["metrics"]["euler_chi"], 2)

        nt = compute_number_theory({"nt_mode": "ulam_spiral", "grid_n": 31})
        self.assertGreater(nt["metrics"]["total_primes"], 150)
        fib = compute_number_theory({"nt_mode": "fibonacci_golden"})
        self.assertAlmostEqual(fib["metrics"]["F20_over_F19"], (1 + math.sqrt(5)) / 2, delta=1e-5)

    def test_physics_advanced_modules(self) -> None:
        # Snell's law TIR check: glass n1=1.5 -> air n2=1.0 at 55 deg (crit ~41.81 deg)
        opt_tir = compute_optics({"optics_mode": "refraction", "n1": 1.5, "n2": 1.0, "angle_deg": 55.0})
        self.assertTrue(opt_tir["tir"])
        self.assertAlmostEqual(opt_tir["metrics"]["critical_angle_deg"], 41.81, delta=0.1)

        opt_lens = compute_optics({"optics_mode": "thin_lens", "focal_length": 2.0, "object_dist": 4.0})
        self.assertAlmostEqual(opt_lens["metrics"]["image_dist_di"], 4.0, delta=1e-2)
        self.assertAlmostEqual(opt_lens["metrics"]["magnification_M"], -1.0, delta=1e-2)

        opt_diff = compute_optics({"optics_mode": "diffraction"})
        self.assertEqual(opt_diff["optics_mode"], "diffraction")

        opt_prism = compute_optics({"optics_mode": "prism", "n2": 1.62, "angle_deg": 48.0, "prism_angle": 60.0})
        self.assertEqual(opt_prism["optics_mode"], "prism")
        self.assertEqual(len(opt_prism["prism_rays"]), 7)
        self.assertGreater(
            opt_prism["metrics"]["violet_deviation_deg"],
            opt_prism["metrics"]["red_deviation_deg"],
        )

        fl = FluidDynamicsState({"fluid_preset": "kelvin_helmholtz", "viscosity": 0.015})
        s0 = fl.snapshot()
        s1 = fl.step(0.05)
        self.assertGreater(s1["t"], s0["t"])
        self.assertGreater(s1["metrics"]["kinetic_energy"], 0.0)

        h1 = compute_thermodynamics({"thermo_mode": "heat_1d", "alpha": 0.25}, t_override=0.8)
        self.assertEqual(h1["mode"], "physics_heat_1d")
        h2 = compute_thermodynamics({"thermo_mode": "heat_2d", "alpha": 0.2}, t_override=0.4)
        self.assertEqual(len(h2["z"]), 36)

        rlc = compute_electric_circuit({"circuit_mode": "rlc_transient", "resistance": 10.0, "inductance_mh": 40.0, "capacitance_uf": 50.0})
        self.assertEqual(rlc["metrics"]["regime"], "Underdamped")
        ac = compute_electric_circuit({"circuit_mode": "rlc_ac", "inductance_mh": 50.0, "capacitance_uf": 50.0})
        self.assertGreater(ac["metrics"]["resonant_freq_Hz"], 95.0)

        rel = compute_relativity({"beta": 0.6, "proper_time": 2.0, "rest_length": 2.0})
        self.assertAlmostEqual(rel["metrics"]["lorentz_gamma"], 1.25, delta=1e-3)
        self.assertAlmostEqual(rel["metrics"]["dilated_time_dt"], 2.5, delta=1e-2)
        self.assertAlmostEqual(rel["metrics"]["contracted_length"], 1.6, delta=1e-2)

        dop = compute_sound_waves({"sound_mode": "doppler", "mach": 1.25})
        self.assertEqual(dop["mode"], "physics_doppler")
        res = compute_sound_waves({"sound_mode": "resonance", "harmonic": 2, "pipe_type": "open_open", "pipe_length": 1.0})
        self.assertAlmostEqual(res["metrics"]["frequency_Hz"], 343.0, delta=0.5)

    def test_chem_bio_modules(self) -> None:
        pt = get_periodic_table_data()
        self.assertEqual(len(pt), 118)
        fe = compute_periodic_element({"atomic_number": 26})
        self.assertEqual(fe["symbol"], "Fe")
        cu = compute_periodic_element({"atomic_number": 29})
        self.assertIn("4s¹ 3d¹⁰", cu["electron_config"])

        bal = balance_chemical_equation("C3H8 + O2 -> CO2 + H2O")
        self.assertEqual(bal["reactant_coeffs"], [1, 5])
        self.assertEqual(bal["product_coeffs"], [3, 4])

        stoich = compute_reaction_stoichiometry({"equation": "C3H8 + O2 -> CO2 + H2O", "moles_a": 2.0, "moles_b": 5.0})
        self.assertEqual(stoich["limiting_reagent"], "O2")
        self.assertAlmostEqual(stoich["metrics"]["product_yield_mol"], 3.0, delta=1e-2)

        ph = compute_acid_base_ph({"acid_conc": 0.1, "acid_vol": 25.0, "base_conc": 0.1, "pka": 4.76})
        self.assertAlmostEqual(ph["metrics"]["half_equiv_pH"], 4.76, delta=0.1)
        self.assertGreater(ph["metrics"]["equiv_pH"], 7.0)

        cell = compute_cell_3d({"cell_type": "eukaryote_plant"})
        self.assertGreater(len(cell["organelles"]), 4)

        dna = compute_dna_protein_3d({"bio_mode": "dna_helix", "base_pairs": 12})
        self.assertEqual(len(dna["atoms"]), 48)

    def test_csv_mp4_exports_and_endpoints(self) -> None:
        csv_bytes, mime, fname = export_visualization("chemistry", "acid_base_ph", {"pka": 4.76}, "csv", 0.0)
        self.assertIn("text/csv", mime)
        self.assertTrue(fname.endswith(".csv"))
        self.assertIn("x,y,secondary", csv_bytes.decode("utf-8"))

        mp4_bytes, mp4_mime, mp4_name = export_visualization("physics", "relativity", {"beta": 0.6}, "mp4", 0.0)
        self.assertEqual(mp4_mime, "video/mp4")
        self.assertTrue(mp4_name.endswith(".mp4"))
        self.assertGreater(len(mp4_bytes), 2000)

        client = TestClient(app)
        pt_resp = client.get("/api/periodic-table")
        self.assertEqual(pt_resp.status_code, 200)
        self.assertEqual(len(pt_resp.json()["elements"]), 118)

        cmp_resp = client.post(
            "/api/compare",
            json={
                "module": "physics",
                "subtype": "electric_circuits",
                "params_a": {"circuit_mode": "rlc_transient", "resistance": 8.0},
                "params_b": {"circuit_mode": "rlc_transient", "resistance": 45.0},
                "t": 0.0,
            },
        )
        self.assertEqual(cmp_resp.status_code, 200)
        self.assertIn("a", cmp_resp.json())
        self.assertIn("b", cmp_resp.json())

        bad_resp = client.post(
            "/api/compute",
            json={"module": "physics", "subtype": "invalid_physics_mode", "params": {}, "t": 0.0},
        )
        self.assertEqual(bad_resp.status_code, 422)

    def test_sandbox_network_and_resource_hardening(self) -> None:
        # Attempt dynamic import bypass or forbidden identifier
        r1 = execute_sandbox_code("import socket\nprint(socket.gethostname())")
        self.assertFalse(r1["ok"])
        self.assertIn("Blocked", r1["error"])

        r2 = execute_sandbox_code("x = [1, 2, 3]\nprint(x.__class__)")
        self.assertFalse(r2["ok"])
        self.assertIn("blocked", r2["error"].lower())


if __name__ == "__main__":
    unittest.main()
