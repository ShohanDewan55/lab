"""Chemistry & Biology Expansion: 118-element Periodic Table, Electron Configuration, SymPy Reaction Balancing & Stoichiometry, Acid-Base pH Titration, 3D Cell, and 3D DNA/Protein."""

from __future__ import annotations

import math
import re
from typing import Any, Dict, List, Tuple

import numpy as np
from scipy.integrate import solve_ivp
import sympy as sp


# Compact verified 118-element IUPAC dataset: (Z, Symbol, Name, Mass, Category, Period, Group, Electronegativity)
_RAW_ELEMENTS: List[Tuple[int, str, str, float, str, int, int, float | None]] = [
    (1, "H", "Hydrogen", 1.008, "nonmetal", 1, 1, 2.20),
    (2, "He", "Helium", 4.0026, "noble_gas", 1, 18, None),
    (3, "Li", "Lithium", 6.94, "alkali_metal", 2, 1, 0.98),
    (4, "Be", "Beryllium", 9.0122, "alkaline_earth", 2, 2, 1.57),
    (5, "B", "Boron", 10.81, "metalloid", 2, 13, 2.04),
    (6, "C", "Carbon", 12.011, "nonmetal", 2, 14, 2.55),
    (7, "N", "Nitrogen", 14.007, "nonmetal", 2, 15, 3.04),
    (8, "O", "Oxygen", 15.999, "nonmetal", 2, 16, 3.44),
    (9, "F", "Fluorine", 18.998, "halogen", 2, 17, 3.98),
    (10, "Ne", "Neon", 20.180, "noble_gas", 2, 18, None),
    (11, "Na", "Sodium", 22.990, "alkali_metal", 3, 1, 0.93),
    (12, "Mg", "Magnesium", 24.305, "alkaline_earth", 3, 2, 1.31),
    (13, "Al", "Aluminium", 26.982, "post_transition", 3, 13, 1.61),
    (14, "Si", "Silicon", 28.085, "metalloid", 3, 14, 1.90),
    (15, "P", "Phosphorus", 30.974, "nonmetal", 3, 15, 2.19),
    (16, "S", "Sulfur", 32.06, "nonmetal", 3, 16, 2.58),
    (17, "Cl", "Chlorine", 35.45, "halogen", 3, 17, 3.16),
    (18, "Ar", "Argon", 39.948, "noble_gas", 3, 18, None),
    (19, "K", "Potassium", 39.098, "alkali_metal", 4, 1, 0.82),
    (20, "Ca", "Calcium", 40.078, "alkaline_earth", 4, 2, 1.00),
    (21, "Sc", "Scandium", 44.956, "transition_metal", 4, 3, 1.36),
    (22, "Ti", "Titanium", 47.867, "transition_metal", 4, 4, 1.54),
    (23, "V", "Vanadium", 50.942, "transition_metal", 4, 5, 1.63),
    (24, "Cr", "Chromium", 51.996, "transition_metal", 4, 6, 1.66),
    (25, "Mn", "Manganese", 54.938, "transition_metal", 4, 7, 1.55),
    (26, "Fe", "Iron", 55.845, "transition_metal", 4, 8, 1.83),
    (27, "Co", "Cobalt", 58.933, "transition_metal", 4, 9, 1.88),
    (28, "Ni", "Nickel", 58.693, "transition_metal", 4, 10, 1.91),
    (29, "Cu", "Copper", 63.546, "transition_metal", 4, 11, 1.90),
    (30, "Zn", "Zinc", 65.38, "transition_metal", 4, 12, 1.65),
    (31, "Ga", "Gallium", 69.723, "post_transition", 4, 13, 1.81),
    (32, "Ge", "Germanium", 72.630, "metalloid", 4, 14, 2.01),
    (33, "As", "Arsenic", 74.922, "metalloid", 4, 15, 2.18),
    (34, "Se", "Selenium", 78.971, "nonmetal", 4, 16, 2.55),
    (35, "Br", "Bromine", 79.904, "halogen", 4, 17, 2.96),
    (36, "Kr", "Krypton", 83.798, "noble_gas", 4, 18, 3.00),
    (37, "Rb", "Rubidium", 85.468, "alkali_metal", 5, 1, 0.82),
    (38, "Sr", "Strontium", 87.62, "alkaline_earth", 5, 2, 0.95),
    (39, "Y", "Yttrium", 88.906, "transition_metal", 5, 3, 1.22),
    (40, "Zr", "Zirconium", 91.224, "transition_metal", 5, 4, 1.33),
    (41, "Nb", "Niobium", 92.906, "transition_metal", 5, 5, 1.60),
    (42, "Mo", "Molybdenum", 95.95, "transition_metal", 5, 6, 2.16),
    (43, "Tc", "Technetium", 98.0, "transition_metal", 5, 7, 1.90),
    (44, "Ru", "Ruthenium", 101.07, "transition_metal", 5, 8, 2.20),
    (45, "Rh", "Rhodium", 102.91, "transition_metal", 5, 9, 2.28),
    (46, "Pd", "Palladium", 106.42, "transition_metal", 5, 10, 2.20),
    (47, "Ag", "Silver", 107.87, "transition_metal", 5, 11, 1.93),
    (48, "Cd", "Cadmium", 112.41, "transition_metal", 5, 12, 1.69),
    (49, "In", "Indium", 114.82, "post_transition", 5, 13, 1.78),
    (50, "Sn", "Tin", 118.71, "post_transition", 5, 14, 1.96),
    (51, "Sb", "Antimony", 121.76, "metalloid", 5, 15, 2.05),
    (52, "Te", "Tellurium", 127.60, "metalloid", 5, 16, 2.10),
    (53, "I", "Iodine", 126.90, "halogen", 5, 17, 2.66),
    (54, "Xe", "Xenon", 131.29, "noble_gas", 5, 18, 2.60),
    (55, "Cs", "Caesium", 132.91, "alkali_metal", 6, 1, 0.79),
    (56, "Ba", "Barium", 137.33, "alkaline_earth", 6, 2, 0.89),
    (57, "La", "Lanthanum", 138.91, "lanthanide", 6, 3, 1.10),
    (58, "Ce", "Cerium", 140.12, "lanthanide", 8, 4, 1.12),
    (59, "Pr", "Praseodymium", 140.91, "lanthanide", 8, 5, 1.13),
    (60, "Nd", "Neodymium", 144.24, "lanthanide", 8, 6, 1.14),
    (61, "Pm", "Promethium", 145.0, "lanthanide", 8, 7, 1.13),
    (62, "Sm", "Samarium", 150.36, "lanthanide", 8, 8, 1.17),
    (63, "Eu", "Europium", 151.96, "lanthanide", 8, 9, 1.20),
    (64, "Gd", "Gadolinium", 157.25, "lanthanide", 8, 10, 1.20),
    (65, "Tb", "Terbium", 158.93, "lanthanide", 8, 11, 1.10),
    (66, "Dy", "Dysprosium", 162.50, "lanthanide", 8, 12, 1.22),
    (67, "Ho", "Holmium", 164.93, "lanthanide", 8, 13, 1.23),
    (68, "Er", "Erbium", 167.26, "lanthanide", 8, 14, 1.24),
    (69, "Tm", "Thulium", 168.93, "lanthanide", 8, 15, 1.25),
    (70, "Yb", "Ytterbium", 173.05, "lanthanide", 8, 16, 1.10),
    (71, "Lu", "Lutetium", 174.97, "lanthanide", 8, 17, 1.27),
    (72, "Hf", "Hafnium", 178.49, "transition_metal", 6, 4, 1.30),
    (73, "Ta", "Tantalum", 180.95, "transition_metal", 6, 5, 1.50),
    (74, "W", "Tungsten", 183.84, "transition_metal", 6, 6, 2.36),
    (75, "Re", "Rhenium", 186.21, "transition_metal", 6, 7, 1.90),
    (76, "Os", "Osmium", 190.23, "transition_metal", 6, 8, 2.20),
    (77, "Ir", "Iridium", 192.22, "transition_metal", 6, 9, 2.20),
    (78, "Pt", "Platinum", 195.08, "transition_metal", 6, 10, 2.28),
    (79, "Au", "Gold", 196.97, "transition_metal", 6, 11, 2.54),
    (80, "Hg", "Mercury", 200.59, "transition_metal", 6, 12, 2.00),
    (81, "Tl", "Thallium", 204.38, "post_transition", 6, 13, 1.62),
    (82, "Pb", "Lead", 207.2, "post_transition", 6, 14, 2.33),
    (83, "Bi", "Bismuth", 208.98, "post_transition", 6, 15, 2.02),
    (84, "Po", "Polonium", 209.0, "metalloid", 6, 16, 2.00),
    (85, "At", "Astatine", 210.0, "halogen", 6, 17, 2.20),
    (86, "Rn", "Radon", 222.0, "noble_gas", 6, 18, 2.20),
    (87, "Fr", "Francium", 223.0, "alkali_metal", 7, 1, 0.70),
    (88, "Ra", "Radium", 226.0, "alkaline_earth", 7, 2, 0.90),
    (89, "Ac", "Actinium", 227.0, "actinide", 7, 3, 1.10),
    (90, "Th", "Thorium", 232.04, "actinide", 9, 4, 1.30),
    (91, "Pa", "Protactinium", 231.04, "actinide", 9, 5, 1.50),
    (92, "U", "Uranium", 238.03, "actinide", 9, 6, 1.38),
    (93, "Np", "Neptunium", 237.0, "actinide", 9, 7, 1.36),
    (94, "Pu", "Plutonium", 244.0, "actinide", 9, 8, 1.28),
    (95, "Am", "Americium", 243.0, "actinide", 9, 9, 1.30),
    (96, "Cm", "Curium", 247.0, "actinide", 9, 10, 1.30),
    (97, "Bk", "Berkelium", 247.0, "actinide", 9, 11, 1.30),
    (98, "Cf", "Californium", 251.0, "actinide", 9, 12, 1.30),
    (99, "Es", "Einsteinium", 252.0, "actinide", 9, 13, 1.30),
    (100, "Fm", "Fermium", 257.0, "actinide", 9, 14, 1.30),
    (101, "Md", "Mendelevium", 258.0, "actinide", 9, 15, 1.30),
    (102, "No", "Nobelium", 259.0, "actinide", 9, 16, 1.30),
    (103, "Lr", "Lawrencium", 266.0, "actinide", 9, 17, 1.30),
    (104, "Rf", "Rutherfordium", 267.0, "transition_metal", 7, 4, None),
    (105, "Db", "Dubnium", 268.0, "transition_metal", 7, 5, None),
    (106, "Sg", "Seaborgium", 269.0, "transition_metal", 7, 6, None),
    (107, "Bh", "Bohrium", 270.0, "transition_metal", 7, 7, None),
    (108, "Hs", "Hassium", 277.0, "transition_metal", 7, 8, None),
    (109, "Mt", "Meitnerium", 278.0, "transition_metal", 7, 9, None),
    (110, "Ds", "Darmstadtium", 281.0, "transition_metal", 7, 10, None),
    (111, "Rg", "Roentgenium", 282.0, "transition_metal", 7, 11, None),
    (112, "Cn", "Copernicium", 285.0, "transition_metal", 7, 12, None),
    (113, "Nh", "Nihonium", 286.0, "post_transition", 7, 13, None),
    (114, "Fl", "Flerovium", 289.0, "post_transition", 7, 14, None),
    (115, "Mc", "Moscovium", 290.0, "post_transition", 7, 15, None),
    (116, "Lv", "Livermorium", 293.0, "post_transition", 7, 16, None),
    (117, "Ts", "Tennessine", 294.0, "halogen", 7, 17, None),
    (118, "Og", "Oganesson", 294.0, "noble_gas", 7, 18, None),
]

_AUFBAU_ORDER: List[Tuple[str, int, int, str]] = [
    ("1s", 1, 2, "s"), ("2s", 2, 2, "s"), ("2p", 2, 6, "p"),
    ("3s", 3, 2, "s"), ("3p", 3, 6, "p"), ("4s", 4, 2, "s"),
    ("3d", 3, 10, "d"), ("4p", 4, 6, "p"), ("5s", 5, 2, "s"),
    ("4d", 4, 10, "d"), ("5p", 5, 6, "p"), ("6s", 6, 2, "s"),
    ("4f", 4, 14, "f"), ("5d", 5, 10, "d"), ("6p", 6, 6, "p"),
    ("7s", 7, 2, "s"), ("5f", 5, 14, "f"), ("6d", 6, 10, "d"), ("7p", 7, 6, "p"),
]

_CONFIG_EXCEPTIONS: Dict[int, Dict[str, int]] = {
    24: {"4s": 1, "3d": 5},
    29: {"4s": 1, "3d": 10},
    41: {"5s": 1, "4d": 4},
    42: {"5s": 1, "4d": 5},
    44: {"5s": 1, "4d": 7},
    45: {"5s": 1, "4d": 8},
    46: {"5s": 0, "4d": 10},
    47: {"5s": 1, "4d": 10},
    78: {"6s": 1, "5d": 9},
    79: {"6s": 1, "5d": 10},
}

_SUPERSCRIPTS = str.maketrans("0123456789", "⁰¹²³⁴⁵⁶⁷⁸⁹")


def compute_electron_config(z: int) -> Dict[str, Any]:
    z = max(1, min(118, int(z)))
    rem = z
    subshells: List[Dict[str, Any]] = []
    counts: Dict[str, int] = {}
    for orb, n_shell, cap, block in _AUFBAU_ORDER:
        if rem <= 0:
            break
        take = min(rem, cap)
        counts[orb] = take
        rem -= take
        subshells.append({"orbital": orb, "n": n_shell, "cap": cap, "block": block, "electrons": take})

    if z in _CONFIG_EXCEPTIONS:
        exc = _CONFIG_EXCEPTIONS[z]
        for s in subshells:
            if s["orbital"] in exc:
                s["electrons"] = exc[s["orbital"]]
                counts[s["orbital"]] = exc[s["orbital"]]
        # Ensure missing subshell if added by promotion
        existing = {s["orbital"] for s in subshells}
        for orb, val in exc.items():
            if orb not in existing and val > 0:
                subshells.append({"orbital": orb, "n": int(orb[0]), "cap": 10, "block": orb[1], "electrons": val})

    subshells = [s for s in subshells if s["electrons"] > 0]
    shells = [0] * 7
    for s in subshells:
        shells[s["n"] - 1] += s["electrons"]
    shells = [c for c in shells if c > 0]

    config_str = " ".join(f"{s['orbital']}{str(s['electrons']).translate(_SUPERSCRIPTS)}" for s in subshells)
    last_block = subshells[-1]["block"] if subshells else "s"
    return {
        "config_str": config_str,
        "subshells": subshells,
        "shells": shells,
        "block": last_block,
        "valence_electrons": shells[-1] if shells else 0,
    }


def get_periodic_table_data() -> List[Dict[str, Any]]:
    rows = []
    for z, sym, name, mass, cat, period, group, en in _RAW_ELEMENTS:
        ec = compute_electron_config(z)
        rows.append({
            "z": z,
            "symbol": sym,
            "name": name,
            "mass": mass,
            "category": cat,
            "period": period,
            "group": group,
            "electronegativity": en,
            "electron_config": ec["config_str"],
            "shells": ec["shells"],
            "block": ec["block"],
        })
    return rows


def compute_periodic_element(params: Dict[str, Any]) -> Dict[str, Any]:
    z = int(max(1, min(118, float(params.get("atomic_number", 6)))))
    el = _RAW_ELEMENTS[z - 1]
    ec = compute_electron_config(z)
    return {
        "mode": "chemistry_periodic",
        "atomic_number": el[0],
        "symbol": el[1],
        "name": el[2],
        "mass": el[3],
        "category": el[4],
        "period": el[5],
        "group": el[6],
        "electronegativity": el[7],
        "electron_config": ec["config_str"],
        "subshells": ec["subshells"],
        "shells": ec["shells"],
        "latex": f"\\text{{{el[1]}}}_{{{el[0]}}}:\\; {ec['config_str']}",
        "metrics": {
            "atomic_number_Z": el[0],
            "atomic_mass_u": el[3],
            "period": el[5],
            "group": el[6],
            "electronegativity": el[7] if el[7] is not None else "—",
            "shells": "-".join(str(s) for s in ec["shells"]),
        },
    }


def _parse_formula_counts(formula: str) -> Dict[str, int]:
    """Parse chemical formula like Fe2(SO4)3 or C6H12O6 into element counts."""
    cleaned = formula.strip()
    if not cleaned:
        raise ValueError("Empty chemical species.")
    tokens = re.findall(r"([A-Z][a-z]*|\(|\)|[0-9]+)", cleaned)
    if "".join(tokens) != cleaned:
        raise ValueError(f"Invalid characters in chemical formula '{formula}'.")

    stack: List[Dict[str, int]] = [{}]
    i = 0
    while i < len(tokens):
        tok = tokens[i]
        if tok == "(":
            stack.append({})
            i += 1
        elif tok == ")":
            if len(stack) == 1:
                raise ValueError(f"Unmatched ')' in '{formula}'.")
            top = stack.pop()
            mult = 1
            if i + 1 < len(tokens) and tokens[i + 1].isdigit():
                mult = int(tokens[i + 1])
                i += 1
            for el, cnt in top.items():
                stack[-1][el] = stack[-1].get(el, 0) + cnt * mult
            i += 1
        elif re.match(r"^[A-Z][a-z]*$", tok):
            mult = 1
            if i + 1 < len(tokens) and tokens[i + 1].isdigit():
                mult = int(tokens[i + 1])
                i += 1
            stack[-1][tok] = stack[-1].get(tok, 0) + mult
            i += 1
        else:
            raise ValueError(f"Unexpected token '{tok}' in '{formula}'.")

    if len(stack) != 1:
        raise ValueError(f"Unclosed '(' in '{formula}'.")
    return stack[0]


def balance_chemical_equation(equation: str) -> Dict[str, Any]:
    """Balance an arbitrary chemical equation using SymPy Matrix.nullspace()."""
    if "->" in equation:
        lhs_str, rhs_str = equation.split("->", 1)
    elif "=" in equation:
        lhs_str, rhs_str = equation.split("=", 1)
    else:
        raise ValueError("Equation must contain '->' or '=' separating reactants and products.")

    reactants = [re.sub(r"^\s*\d+\s*", "", s.strip()) for s in lhs_str.split("+") if s.strip()]
    products = [re.sub(r"^\s*\d+\s*", "", s.strip()) for s in rhs_str.split("+") if s.strip()]
    if not reactants or not products:
        raise ValueError("Both reactants and products are required.")

    r_counts = [_parse_formula_counts(r) for r in reactants]
    p_counts = [_parse_formula_counts(p) for p in products]
    elements = sorted({el for d in r_counts + p_counts for el in d})

    rows = []
    for el in elements:
        row = [d.get(el, 0) for d in r_counts] + [-d.get(el, 0) for d in p_counts]
        rows.append(row)

    M = sp.Matrix(rows)
    ns = M.nullspace()
    if not ns:
        raise ValueError("No valid stoichiometric balance exists for this equation.")

    vec = ns[0]
    lcm_den = sp.ilcm(*[sp.fraction(v)[1] for v in vec])
    int_vec = [int(v * lcm_den) for v in vec]
    if all(v <= 0 for v in int_vec):
        int_vec = [-v for v in int_vec]
    if any(v <= 0 for v in int_vec):
        raise ValueError("Could not find strictly positive integer stoichiometric coefficients.")

    g = math.gcd(*int_vec)
    coeffs = [v // g for v in int_vec]
    r_coeffs = coeffs[: len(reactants)]
    p_coeffs = coeffs[len(reactants) :]

    lhs_fmt = " + ".join(f"{c if c > 1 else ''}{r}" for c, r in zip(r_coeffs, reactants))
    rhs_fmt = " + ".join(f"{c if c > 1 else ''}{p}" for c, p in zip(p_coeffs, products))
    return {
        "balanced_equation": f"{lhs_fmt} -> {rhs_fmt}",
        "reactants": reactants,
        "products": products,
        "reactant_coeffs": r_coeffs,
        "product_coeffs": p_coeffs,
        "elements": elements,
    }


def compute_reaction_stoichiometry(params: Dict[str, Any], t_override: float | None = None) -> Dict[str, Any]:
    eq_str = str(params.get("equation", "C3H8 + O2 -> CO2 + H2O"))
    moles_a = max(0.1, min(10.0, float(params.get("moles_a", 2.0))))
    moles_b = max(0.1, min(15.0, float(params.get("moles_b", 6.0))))
    rate_k = max(0.05, min(2.0, float(params.get("rate_k", 0.45))))

    bal = balance_chemical_equation(eq_str)
    rc = bal["reactant_coeffs"]
    pc = bal["product_coeffs"]
    cA = rc[0]
    cB = rc[1] if len(rc) > 1 else 0
    cP = pc[0]

    # Limiting reagent extent xi_max
    xi_a = moles_a / cA
    xi_b = (moles_b / cB) if cB > 0 else float("inf")
    xi_max = min(xi_a, xi_b)
    limiting = bal["reactants"][0] if xi_a <= xi_b else bal["reactants"][1]

    # Solve ODE d(xi)/dt = k * (A0 - cA*xi) * (B0 - cB*xi if cB>0 else 1)
    def rxn_rhs(_t: float, y: List[float]) -> List[float]:
        xi = max(0.0, min(xi_max, y[0]))
        a_rem = max(0.0, moles_a - cA * xi)
        b_rem = max(0.0, moles_b - cB * xi) if cB > 0 else 1.0
        return [rate_k * a_rem * b_rem]

    ts = np.linspace(0.0, 6.0, 180)
    sol = solve_ivp(rxn_rhs, (0.0, 6.0), [0.0], t_eval=ts, method="RK45")
    xis = np.clip(sol.y[0], 0.0, xi_max)
    conc_a = moles_a - cA * xis
    conc_b = moles_b - cB * xis if cB > 0 else np.zeros_like(xis)
    conc_p = cP * xis

    return {
        "mode": "chemistry_stoichiometry",
        "balanced_equation": bal["balanced_equation"],
        "limiting_reagent": limiting,
        "latex": bal["balanced_equation"].replace("->", "\\longrightarrow"),
        "x": [round(float(t0), 3) for t0 in ts],
        "y": [round(float(v), 4) for v in conc_a],
        "dy": [round(float(v), 4) for v in conc_p],
        "conc_b": [round(float(v), 4) for v in conc_b],
        "reactants": bal["reactants"],
        "products": bal["products"],
        "metrics": {
            "limiting_reagent": limiting,
            "max_extent_mol": round(xi_max, 3),
            "product_yield_mol": round(cP * xi_max, 3),
            "excess_remaining_mol": round(max(0.0, (moles_b - cB * xi_max) if limiting == bal["reactants"][0] else (moles_a - cA * xi_max)), 3),
        },
    }


def compute_acid_base_ph(params: Dict[str, Any]) -> Dict[str, Any]:
    acid_conc = max(0.02, min(0.5, float(params.get("acid_conc", 0.1))))  # mol/L
    acid_vol = max(10.0, min(50.0, float(params.get("acid_vol", 25.0))))  # mL
    base_conc = max(0.02, min(0.5, float(params.get("base_conc", 0.1))))  # mol/L
    pka = max(-2.0, min(11.0, float(params.get("pka", 4.76))))  # Acetic acid default
    ka = 10.0 ** (-pka)
    kw = 1e-14

    v_eq = (acid_conc * acid_vol) / base_conc
    v_max = max(50.0, v_eq * 2.0)
    vs = np.linspace(0.0, v_max, 240)
    phs: List[float] = []

    for vb in vs:
        v_tot = acid_vol + vb
        ca = (acid_conc * acid_vol) / v_tot
        cb = (base_conc * vb) / v_tot
        # Exact charge balance: [H+] + cb - Kw/[H+] - ca*Ka/(Ka+[H+]) = 0
        # Cubic polynomial in h = [H+]: h^3 + (Ka + cb)*h^2 + (Ka*(cb - ca) - Kw)*h - Ka*Kw = 0
        coeffs = [1.0, ka + cb, ka * (cb - ca) - kw, -ka * kw]
        roots = np.roots(coeffs)
        real_pos = [float(r.real) for r in roots if abs(r.imag) < 1e-12 and r.real > 0]
        h_ion = max(1e-14, min(1.0, min(real_pos) if real_pos else 1e-7))
        phs.append(round(-math.log10(h_ion), 3))

    dph_dv = np.gradient(np.array(phs), vs)
    eq_idx = int(np.argmin(np.abs(vs - v_eq)))
    half_idx = int(np.argmin(np.abs(vs - v_eq * 0.5)))

    return {
        "mode": "chemistry_ph",
        "latex": f"\\text{{pH}} = \\text{{p}}K_a + \\log_{{{10}}}\\frac{{[\\text{{A}}^-]}}{{[\\text{{HA}}]}}\\quad (\\text{{p}}K_a = {pka:.2f})",
        "x": [round(float(v), 3) for v in vs],
        "y": phs,
        "dy": [round(float(d), 3) for d in dph_dv],
        "v_eq": round(v_eq, 2),
        "ph_eq": phs[eq_idx],
        "metrics": {
            "initial_pH": phs[0],
            "half_equiv_pH": phs[half_idx],
            "equiv_volume_mL": round(v_eq, 2),
            "equiv_pH": phs[eq_idx],
            "pKa": round(pka, 2),
        },
    }


def compute_cell_3d(params: Dict[str, Any], t_override: float | None = None) -> Dict[str, Any]:
    cell_type = str(params.get("cell_type", "eukaryote_animal"))
    cell_scale = max(0.7, min(1.6, float(params.get("cell_scale", 1.0))))
    t_val = float(t_override if t_override is not None else params.get("t", 0.0))

    organelles: List[Dict[str, Any]] = []
    if cell_type == "prokaryote":
        organelles = [
            {"name": "Nucleoid (Circular DNA)", "x": 0.0, "y": 0.0, "z": 0.0, "r": 0.65, "color": "#a855f7", "role": "Genetic information storage"},
            {"name": "70S Ribosomes Cluster A", "x": 1.1, "y": 0.45, "z": 0.3, "r": 0.16, "color": "#38bdf8", "role": "Protein translation"},
            {"name": "70S Ribosomes Cluster B", "x": -1.0, "y": -0.4, "z": 0.4, "r": 0.16, "color": "#38bdf8", "role": "Protein translation"},
            {"name": "Plasmid Ring", "x": 0.7, "y": -0.6, "z": -0.3, "r": 0.22, "color": "#f59e0b", "role": "Accessory circular DNA"},
        ]
        membrane_color = "#10b981"
        radius_um = 1.5 * cell_scale
    elif cell_type == "eukaryote_plant":
        organelles = [
            {"name": "Nucleus", "x": -0.9, "y": 0.45, "z": 0.1, "r": 0.68, "color": "#8b5cf6", "role": "Nuclear DNA & transcription"},
            {"name": "Central Vacuole", "x": 0.55, "y": 0.0, "z": 0.0, "r": 0.95, "color": "#0ea5e9", "role": "Turgor pressure & storage"},
            {"name": "Chloroplast A", "x": -0.8, "y": -0.9, "z": 0.55, "r": 0.34, "color": "#22c55e", "role": "Photosynthesis (ATP + glucose)"},
            {"name": "Chloroplast B", "x": 0.2, "y": 1.1, "z": -0.5, "r": 0.34, "color": "#22c55e", "role": "Photosynthesis"},
            {"name": "Mitochondrion", "x": -0.2, "y": -1.0, "z": -0.6, "r": 0.28, "color": "#f97316", "role": "Cellular respiration (ATP)"},
            {"name": "Golgi Apparatus", "x": -1.2, "y": -0.3, "z": -0.4, "r": 0.26, "color": "#eab308", "role": "Vesicle sorting & secretion"},
        ]
        membrane_color = "#22c55e"
        radius_um = 18.0 * cell_scale
    else:
        organelles = [
            {"name": "Nucleus", "x": 0.0, "y": 0.1, "z": 0.0, "r": 0.72, "color": "#8b5cf6", "role": "Chromatin & mRNA synthesis"},
            {"name": "Nucleolus", "x": 0.15, "y": 0.2, "z": 0.12, "r": 0.26, "color": "#ec4899", "role": "Ribosome biogenesis"},
            {"name": "Mitochondrion A", "x": 1.25, "y": 0.5, "z": 0.4, "r": 0.30, "color": "#f97316", "role": "Oxidative phosphorylation (ATP)"},
            {"name": "Mitochondrion B", "x": -1.15, "y": -0.65, "z": 0.35, "r": 0.28, "color": "#f97316", "role": "ATP synthesis"},
            {"name": "Rough ER", "x": -0.75, "y": 0.65, "z": -0.45, "r": 0.38, "color": "#38bdf8", "role": "Membrane protein folding"},
            {"name": "Golgi Apparatus", "x": 0.95, "y": -0.85, "z": -0.3, "r": 0.32, "color": "#eab308", "role": "Glycosylation & packaging"},
            {"name": "Lysosome", "x": -0.5, "y": -1.05, "z": -0.5, "r": 0.21, "color": "#10b981", "role": "Hydrolytic digestion"},
        ]
        membrane_color = "#38bdf8"
        radius_um = 10.0 * cell_scale

    sa = 4.0 * math.pi * (radius_um**2)
    vol = (4.0 / 3.0) * math.pi * (radius_um**3)
    return {
        "mode": "bio_cell_3d",
        "cell_type": cell_type,
        "t": round(t_val, 3),
        "latex": f"\\frac{{SA}}{{V}} = \\frac{{3}}{{R}} = {3.0/radius_um:.3f}\\;\\mu\\text{{m}}^{{-1}}",
        "membrane_radius": round(2.2 * cell_scale, 3),
        "membrane_color": membrane_color,
        "organelles": [
            {**o, "x": round(o["x"] * cell_scale, 3), "y": round(o["y"] * cell_scale, 3), "z": round(o["z"] * cell_scale, 3), "r": round(o["r"] * cell_scale, 3)}
            for o in organelles
        ],
        "metrics": {
            "cell_type": cell_type.replace("_", " ").title(),
            "organelle_count": len(organelles),
            "radius_um": round(radius_um, 2),
            "surface_to_vol_ratio": round(sa / vol, 3),
        },
    }


def compute_dna_protein_3d(params: Dict[str, Any], t_override: float | None = None) -> Dict[str, Any]:
    bio_mode = str(params.get("bio_mode", "dna_helix"))
    n_units = int(max(8, min(36, float(params.get("base_pairs", 18)))))
    twist_deg = float(params.get("twist_deg", 34.3))
    t_val = float(t_override if t_override is not None else params.get("t", 0.0))

    if bio_mode == "protein_helix":
        # Alpha-helix backbone (3.6 residues per turn, 1.5 A rise per residue, 2.3 A radius)
        residues = []
        bonds = []
        aa_types = ["Ala (Hydrophobic)", "Glu (Acidic)", "Lys (Basic)", "Leu (Hydrophobic)", "Ser (Polar)"]
        aa_cols = ["#f59e0b", "#ef4444", "#3b82f6", "#f59e0b", "#10b981"]
        for i in range(n_units):
            angle = math.radians(i * (100.0 + (twist_deg - 34.3) * 1.2) + t_val * 20.0)
            y_pos = (i - n_units / 2.0) * 0.24
            r = 1.15
            x = r * math.cos(angle)
            z = r * math.sin(angle)
            kind_idx = i % len(aa_types)
            residues.append({
                "id": i,
                "element": aa_types[kind_idx].split()[0],
                "x": round(x, 4),
                "y": round(y_pos, 4),
                "z": round(z, 4),
                "radius": 0.24,
                "color": aa_cols[kind_idx],
            })
            if i > 0:
                bonds.append([i - 1, i, 2])
            if i >= 4:
                # i -> i-4 backbone hydrogen bond
                bonds.append([i - 4, i, 1])

        return {
            "mode": "bio_dna_protein_3d",
            "bio_mode": "protein_helix",
            "t": round(t_val, 3),
            "latex": "\\alpha\\text{-Helix}:\\; 3.6\\text{ residues/turn},\\; 5.4\\,\\text{\\AA pitch},\\; \\text{C=O}_i \\cdots \\text{H-N}_{i+4}",
            "atoms": residues,
            "bonds": bonds,
            "metrics": {
                "residues": n_units,
                "residues_per_turn": 3.6,
                "helix_length_A": round(n_units * 1.5, 1),
                "h_bonds": max(0, n_units - 4),
            },
        }

    # B-DNA Double Helix
    atoms: List[Dict[str, Any]] = []
    bonds: List[List[int]] = []
    pairs = [("A", "T", "#38bdf8", "#f59e0b"), ("G", "C", "#10b981", "#ec4899"), ("C", "G", "#ec4899", "#10b981"), ("T", "A", "#f59e0b", "#38bdf8")]
    rise = 0.28
    radius = 1.25
    twist_rad = math.radians(twist_deg)
    phase_offset = math.radians(140.0)  # Major/minor groove asymmetry

    for i in range(n_units):
        ang = i * twist_rad + t_val * 0.45
        y = (i - n_units / 2.0) * rise
        b1, b2, c1, c2 = pairs[i % len(pairs)]

        idx_p1 = len(atoms)
        atoms.append({"id": idx_p1, "element": "P", "x": round(radius * math.cos(ang), 4), "y": round(y, 4), "z": round(radius * math.sin(ang), 4), "radius": 0.19, "color": "#cbd5e1"})
        idx_b1 = len(atoms)
        atoms.append({"id": idx_b1, "element": b1, "x": round(0.45 * radius * math.cos(ang), 4), "y": round(y, 4), "z": round(0.45 * radius * math.sin(ang), 4), "radius": 0.20, "color": c1})

        idx_p2 = len(atoms)
        atoms.append({"id": idx_p2, "element": "P", "x": round(radius * math.cos(ang + phase_offset), 4), "y": round(y, 4), "z": round(radius * math.sin(ang + phase_offset), 4), "radius": 0.19, "color": "#cbd5e1"})
        idx_b2 = len(atoms)
        atoms.append({"id": idx_b2, "element": b2, "x": round(0.45 * radius * math.cos(ang + phase_offset), 4), "y": round(y, 4), "z": round(0.45 * radius * math.sin(ang + phase_offset), 4), "radius": 0.20, "color": c2})

        bonds.append([idx_p1, idx_b1, 2])
        bonds.append([idx_p2, idx_b2, 2])
        bonds.append([idx_b1, idx_b2, 1])
        if i > 0:
            prev = (i - 1) * 4
            bonds.append([prev, idx_p1, 2])
            bonds.append([prev + 2, idx_p2, 2])

    return {
        "mode": "bio_dna_protein_3d",
        "bio_mode": "dna_helix",
        "t": round(t_val, 3),
        "latex": f"\\text{{B-DNA}}: 10.5\\,\\text{{bp/turn}},\\; \\Delta\\theta={twist_deg:.1f}^\\circ,\\; 3.4\\,\\text{{\\AA/bp}}",
        "atoms": atoms,
        "bonds": bonds,
        "metrics": {
            "base_pairs": n_units,
            "twist_per_bp_deg": round(twist_deg, 1),
            "helix_length_nm": round(n_units * 0.34, 2),
            "full_turns": round((n_units * twist_deg) / 360.0, 2),
        },
    }
