"""Molecular geometry, normal-mode vibrations, quantum atomic orbitals, and Maxwell-Boltzmann gas kinetics."""

from __future__ import annotations

import math
from typing import Any, Dict, List

import numpy as np
import scipy.integrate as integrate
from scipy.special import assoc_laguerre, factorial, sph_harm_y

ATOM_PROPS: Dict[str, Dict[str, Any]] = {
    "H": {"mass": 1.008, "radius": 0.31, "color": "#E2E8F0", "en": 2.20},
    "C": {"mass": 12.011, "radius": 0.68, "color": "#475569", "en": 2.55},
    "N": {"mass": 14.007, "radius": 0.65, "color": "#3B82F6", "en": 3.04},
    "O": {"mass": 15.999, "radius": 0.60, "color": "#EF4444", "en": 3.44},
}


def _build_molecule_data(name: str, vib_mode: str = "symmetric") -> Dict[str, Any]:
    if name == "methane":
        d = 1.09
        t = d / math.sqrt(3.0)
        sign_alt = 1.0 if vib_mode == "symmetric" else -1.0
        atoms = [
            {"element": "C", "pos": [0.0, 0.0, 0.0], "vib": [0.0, 0.0, 0.0], "q": -0.36},
            {"element": "H", "pos": [t, t, t], "vib": [0.08, 0.08, 0.08], "q": 0.09},
            {"element": "H", "pos": [t, -t, -t], "vib": [0.08 * sign_alt, -0.08 * sign_alt, -0.08 * sign_alt], "q": 0.09},
            {"element": "H", "pos": [-t, t, -t], "vib": [-0.08, 0.08, -0.08], "q": 0.09},
            {"element": "H", "pos": [-t, -t, t], "vib": [-0.08 * sign_alt, -0.08 * sign_alt, 0.08 * sign_alt], "q": 0.09},
        ]
        bonds = [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]]
        return {
            "name": "Methane",
            "formula": "CH4",
            "geometry": "Tetrahedral (109.5 deg)",
            "dipole_debye": 0.0,
            "freq_cm1": 2917 if vib_mode == "symmetric" else 3019,
            "atoms": atoms,
            "bonds": bonds,
        }

    if name == "co2":
        if vib_mode == "bending":
            vib_c = [0.0, 0.08, 0.0]
            vib_o1 = [0.0, -0.06, 0.0]
            vib_o2 = [0.0, -0.06, 0.0]
            freq_cm1 = 667
        elif vib_mode == "antisymmetric":
            vib_c = [-0.12, 0.0, 0.0]
            vib_o1 = [0.09, 0.0, 0.0]
            vib_o2 = [0.09, 0.0, 0.0]
            freq_cm1 = 2349
        else:
            vib_c = [0.0, 0.0, 0.0]
            vib_o1 = [-0.09, 0.0, 0.0]
            vib_o2 = [0.09, 0.0, 0.0]
            freq_cm1 = 1388
        atoms = [
            {"element": "C", "pos": [0.0, 0.0, 0.0], "vib": vib_c, "q": 0.70},
            {"element": "O", "pos": [-1.16, 0.0, 0.0], "vib": vib_o1, "q": -0.35},
            {"element": "O", "pos": [1.16, 0.0, 0.0], "vib": vib_o2, "q": -0.35},
        ]
        bonds = [[0, 1, 2], [0, 2, 2]]
        return {
            "name": "Carbon Dioxide",
            "formula": "CO2",
            "geometry": "Linear (180.0 deg)",
            "dipole_debye": 0.0,
            "freq_cm1": freq_cm1,
            "atoms": atoms,
            "bonds": bonds,
        }

    if name == "ammonia":
        r_xy = 0.94
        z_h = -0.38
        # Umbrella inversion vs symmetric N-H breathing
        vib_n = [0.0, 0.0, -0.07 if vib_mode == "bending" else -0.03]
        atoms = [
            {"element": "N", "pos": [0.0, 0.0, 0.25], "vib": vib_n, "q": -0.84},
        ]
        for k in range(3):
            ang = 2 * math.pi * k / 3.0
            if vib_mode == "bending":
                vh = [0.03 * math.cos(ang), 0.03 * math.sin(ang), 0.11]
            elif vib_mode == "antisymmetric" and k == 0:
                vh = [-0.07 * math.cos(ang), -0.07 * math.sin(ang), -0.05]
            else:
                vh = [0.07 * math.cos(ang), 0.07 * math.sin(ang), -0.04]
            atoms.append({
                "element": "H",
                "pos": [r_xy * math.cos(ang), r_xy * math.sin(ang), z_h],
                "vib": vh,
                "q": 0.28,
            })
        bonds = [[0, 1, 1], [0, 2, 1], [0, 3, 1]]
        return {
            "name": "Ammonia",
            "formula": "NH3",
            "geometry": "Trigonal Pyramidal (107.8 deg)",
            "dipole_debye": 1.47,
            "freq_cm1": 950 if vib_mode == "bending" else 3337,
            "atoms": atoms,
            "bonds": bonds,
        }

    if name == "benzene":
        r_cc = 1.39
        r_ch = 2.48
        atoms = []
        bonds = []
        for k in range(6):
            ang = k * math.pi / 3.0
            alt = ((-1) ** k)
            vc = (
                [0.0, 0.0, 0.09 * alt]
                if vib_mode == "bending"
                else [0.06 * math.cos(ang) * (alt if vib_mode == "antisymmetric" else 1), 0.06 * math.sin(ang), 0.0]
            )
            atoms.append({
                "element": "C",
                "pos": [r_cc * math.cos(ang), r_cc * math.sin(ang), 0.0],
                "vib": vc,
                "q": -0.12,
            })
        for k in range(6):
            ang = k * math.pi / 3.0
            alt = ((-1) ** k)
            vh = (
                [0.0, 0.0, 0.14 * alt]
                if vib_mode == "bending"
                else [0.09 * math.cos(ang) * (alt if vib_mode == "antisymmetric" else 1), 0.09 * math.sin(ang), 0.0]
            )
            atoms.append({
                "element": "H",
                "pos": [r_ch * math.cos(ang), r_ch * math.sin(ang), 0.0],
                "vib": vh,
                "q": 0.12,
            })
        for k in range(6):
            bonds.append([k, (k + 1) % 6, 2 if k % 2 == 0 else 1])
            bonds.append([k, k + 6, 1])
        return {
            "name": "Benzene",
            "formula": "C6H6",
            "geometry": "Planar Aromatic Ring (120.0 deg)",
            "dipole_debye": 0.0,
            "freq_cm1": 673 if vib_mode == "bending" else 992,
            "atoms": atoms,
            "bonds": bonds,
        }

    if name == "ethanol":
        atoms = [
            {"element": "C", "pos": [-1.18, -0.20, 0.0], "vib": [-0.03, 0.02, 0.0], "q": -0.18},
            {"element": "C", "pos": [0.23, 0.35, 0.0], "vib": [0.02, -0.02, 0.0], "q": 0.14},
            {"element": "O", "pos": [1.14, -0.74, 0.0], "vib": [0.04, 0.04, 0.0], "q": -0.68},
            {"element": "H", "pos": [2.03, -0.37, 0.0], "vib": [0.10, 0.06, 0.0], "q": 0.42},
            {"element": "H", "pos": [-1.20, -0.83, 0.89], "vib": [-0.04, -0.05, 0.05], "q": 0.06},
            {"element": "H", "pos": [-1.20, -0.83, -0.89], "vib": [-0.04, -0.05, -0.05], "q": 0.06},
            {"element": "H", "pos": [-1.96, 0.56, 0.0], "vib": [-0.06, 0.05, 0.0], "q": 0.06},
            {"element": "H", "pos": [0.35, 0.98, 0.89], "vib": [0.03, 0.05, 0.05], "q": 0.06},
            {"element": "H", "pos": [0.35, 0.98, -0.89], "vib": [0.03, 0.05, -0.05], "q": 0.06},
        ]
        bonds = [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 4, 1], [0, 5, 1], [0, 6, 1], [1, 7, 1], [1, 8, 1]]
        return {
            "name": "Ethanol",
            "formula": "C2H5OH",
            "geometry": "Tetrahedral sp3 + Bent Hydroxyl",
            "dipole_debye": 1.69,
            "freq_cm1": 3650 if vib_mode == "symmetric" else 1050,
            "atoms": atoms,
            "bonds": bonds,
        }

    # Water (H2O) with physical normal modes: symmetric stretch (3657 cm-1), antisymmetric (3756 cm-1), bend (1595 cm-1)
    half_ang = math.radians(104.45 / 2.0)
    r_oh = 0.9572
    sx = math.sin(half_ang)
    cx = math.cos(half_ang)
    if vib_mode == "bending":
        vib_o = [0.0, 0.02, 0.0]
        vib_h1 = [-0.09 * cx, -0.09 * sx, 0.0]
        vib_h2 = [0.09 * cx, -0.09 * sx, 0.0]
        freq_cm1 = 1595
    elif vib_mode == "antisymmetric":
        vib_o = [-0.02, 0.0, 0.0]
        vib_h1 = [0.09 * sx, -0.09 * cx, 0.0]
        vib_h2 = [0.09 * sx, 0.09 * cx, 0.0]
        freq_cm1 = 3756
    else:
        vib_o = [0.0, -0.02, 0.0]
        vib_h1 = [0.09 * sx, -0.09 * cx, 0.0]
        vib_h2 = [-0.09 * sx, -0.09 * cx, 0.0]
        freq_cm1 = 3657

    atoms = [
        {"element": "O", "pos": [0.0, 0.12, 0.0], "vib": vib_o, "q": -0.82},
        {"element": "H", "pos": [r_oh * sx, 0.12 - r_oh * cx, 0.0], "vib": vib_h1, "q": 0.41},
        {"element": "H", "pos": [-r_oh * sx, 0.12 - r_oh * cx, 0.0], "vib": vib_h2, "q": 0.41},
    ]
    bonds = [[0, 1, 1], [0, 2, 1]]
    return {
        "name": "Water",
        "formula": "H2O",
        "geometry": "Bent (104.45 deg)",
        "dipole_debye": 1.85,
        "freq_cm1": freq_cm1,
        "atoms": atoms,
        "bonds": bonds,
    }


def _compute_hydrogen_orbital(params: Dict[str, Any], t_val: float) -> Dict[str, Any]:
    n = int(np.clip(int(params.get("orbital_n", 3)), 1, 5))
    l = int(np.clip(int(params.get("orbital_l", 2)), 0, n - 1))
    m = int(np.clip(int(params.get("orbital_m", 0)), -l, l))
    samples = int(np.clip(int(params.get("samples", 480)), 180, 800))

    rng = np.random.default_rng(1337)
    r_max = 3.2 * (n ** 1.45)
    pts: List[List[float]] = []
    phases: List[int] = []

    batch = samples * 16
    x = rng.uniform(-r_max, r_max, size=batch)
    y = rng.uniform(-r_max, r_max, size=batch)
    z = rng.uniform(-r_max, r_max, size=batch)
    r = np.sqrt(x ** 2 + y ** 2 + z ** 2) + 1e-9
    theta = np.arccos(np.clip(z / r, -1.0, 1.0))
    phi = np.mod(np.arctan2(y, x), 2.0 * math.pi)

    rho = 2.0 * r / n
    norm_r = math.sqrt(((2.0 / n) ** 3) * float(factorial(n - l - 1)) / (2.0 * n * float(factorial(n + l))))
    R_nl = norm_r * np.exp(-rho / 2.0) * (rho ** l) * assoc_laguerre(rho, n - l - 1, 2 * l + 1)
    Y_lm = sph_harm_y(l, abs(m), theta, phi)
    ang = np.real(Y_lm) if m >= 0 else np.imag(Y_lm)
    psi = R_nl * ang
    prob = psi ** 2
    max_p = float(np.max(prob)) + 1e-12
    keep = rng.uniform(0.0, max_p * 0.42, size=batch) < prob

    xs_k, ys_k, zs_k, psi_k = x[keep][:samples], y[keep][:samples], z[keep][:samples], psi[keep][:samples]
    rot = t_val * 0.25
    cos_r, sin_r = math.cos(rot), math.sin(rot)
    for xi, yi, zi, pi in zip(xs_k, ys_k, zs_k, psi_k):
        xr = xi * cos_r - zi * sin_r
        zr = xi * sin_r + zi * cos_r
        pts.append([round(float(xr), 3), round(float(yi), 3), round(float(zr), 3)])
        phases.append(1 if pi >= 0 else -1)

    energy_ev = -13.6057 / (n ** 2)
    expected_r_a0 = 0.5 * (3 * n * n - l * (l + 1))
    return {
        "mode": "chemistry_orbital",
        "t": round(t_val, 3),
        "quantum_numbers": {"n": n, "l": l, "m": m},
        "points": pts,
        "phases": phases,
        "metrics": {
            "n_l_m": f"({n}, {l}, {m})",
            "energy_ev": round(energy_ev, 3),
            "mean_radius_a0": round(expected_r_a0, 2),
            "radial_nodes": n - l - 1,
            "angular_nodes": l,
            "sample_count": len(pts),
        },
    }


def _compute_gas_kinetics(params: Dict[str, Any], t_val: float) -> Dict[str, Any]:
    """Maxwell-Boltzmann molecular speed distribution and Arrhenius activation fraction."""
    temp_k = float(np.clip(float(params.get("temperature", 320.0)), 80.0, 1500.0))
    molar_mass_g = float(np.clip(float(params.get("molar_mass_g", 28.0)), 2.0, 160.0))
    ea_kj = float(np.clip(float(params.get("activation_ea", 12.0)), 1.0, 60.0))

    R_gas = 8.314462618
    M_kg = molar_mass_g * 1e-3
    v_mp = math.sqrt(2.0 * R_gas * temp_k / M_kg)
    v_avg = math.sqrt(8.0 * R_gas * temp_k / (math.pi * M_kg))
    v_rms = math.sqrt(3.0 * R_gas * temp_k / M_kg)
    v_act = math.sqrt(2.0 * (ea_kj * 1000.0) / M_kg)

    v_max = max(2400.0, v_rms * 2.6, v_act * 1.25)
    vs = np.linspace(0.0, v_max, 240)
    pref = 4.0 * math.pi * ((M_kg / (2.0 * math.pi * R_gas * temp_k)) ** 1.5)
    fv = pref * (vs ** 2) * np.exp(-M_kg * (vs ** 2) / (2.0 * R_gas * temp_k))

    def mb_pdf(v: float) -> float:
        return pref * (v ** 2) * math.exp(-M_kg * (v ** 2) / (2.0 * R_gas * temp_k))

    reactive_frac, _ = integrate.quad(mb_pdf, v_act, v_max * 2.5, limit=60)
    reactive_pct = max(0.0, min(100.0, reactive_frac * 100.0))

    return {
        "mode": "chemistry_kinetics",
        "t": round(t_val, 3),
        "x": np.round(vs, 2).tolist(),
        "y": np.round(fv * 1000.0, 5).tolist(),  # scaled x1e3 s/m for crisp display
        "v_mp": round(v_mp, 1),
        "v_avg": round(v_avg, 1),
        "v_rms": round(v_rms, 1),
        "v_act": round(v_act, 1),
        "reactive_pct": round(reactive_pct, 3),
        "bounds": {"x_min": 0.0, "x_max": round(v_max, 1)},
        "metrics": {
            "v_mp_m_s": round(v_mp, 1),
            "v_rms_m_s": round(v_rms, 1),
            "v_act_m_s": round(v_act, 1),
            "reactive_pct": round(reactive_pct, 2),
            "temp_k": round(temp_k, 1),
            "molar_mass_g": round(molar_mass_g, 1),
        },
    }


def compute_chemistry(params: Dict[str, Any], t_override: float | None = None) -> Dict[str, Any]:
    subtype = str(params.get("subtype", "molecule"))
    t_val = float(t_override if t_override is not None else params.get("t", 0.0))

    if subtype == "orbital":
        return _compute_hydrogen_orbital(params, t_val)

    if subtype == "kinetics":
        return _compute_gas_kinetics(params, t_val)

    mol_id = str(params.get("molecule", "benzene"))
    vib_mode = str(params.get("vib_mode", "symmetric"))
    temp_k = float(np.clip(float(params.get("temperature", 300.0)), 10.0, 1200.0))
    vib_scale = math.sqrt(temp_k / 300.0) * float(params.get("vib_amplitude", 1.0))

    mol = _build_molecule_data(mol_id, vib_mode=vib_mode)
    # Frequency scaling proportional to spectroscopic cm^-1
    omega = max(2.0, mol["freq_cm1"] / 350.0)
    phase = math.sin(t_val * omega) * vib_scale

    displaced_atoms = []
    total_mass = 0.0
    for idx, atom in enumerate(mol["atoms"]):
        el = atom["element"]
        props = ATOM_PROPS[el]
        total_mass += props["mass"]
        px = atom["pos"][0] + atom["vib"][0] * phase
        py = atom["pos"][1] + atom["vib"][1] * phase
        pz = atom["pos"][2] + atom["vib"][2] * phase
        displaced_atoms.append({
            "id": idx,
            "element": el,
            "x": round(px, 4),
            "y": round(py, 4),
            "z": round(pz, 4),
            "radius": props["radius"],
            "color": props["color"],
            "mass": props["mass"],
            "partial_q": atom.get("q", 0.0),
        })

    bond_lengths: List[float] = []
    for a_i, b_i, _order in mol["bonds"]:
        a1, a2 = displaced_atoms[a_i], displaced_atoms[b_i]
        d = math.sqrt((a1["x"] - a2["x"]) ** 2 + (a1["y"] - a2["y"]) ** 2 + (a1["z"] - a2["z"]) ** 2)
        bond_lengths.append(d)

    return {
        "mode": "chemistry_molecule",
        "t": round(t_val, 3),
        "molecule": mol_id,
        "name": mol["name"],
        "formula": mol["formula"],
        "geometry": mol["geometry"],
        "atoms": displaced_atoms,
        "bonds": mol["bonds"],
        "metrics": {
            "molar_mass": round(total_mass, 3),
            "ir_freq_cm1": mol["freq_cm1"],
            "mean_bond_A": round(float(np.mean(bond_lengths)), 4) if bond_lengths else 0.0,
            "dipole_debye": mol["dipole_debye"],
            "temperature_k": round(temp_k, 1),
        },
    }
