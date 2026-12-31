"""Unified simulation compute dispatcher with bounded LRU response caching."""

from __future__ import annotations

from collections import OrderedDict
import json
import threading
from typing import Any, Dict

from .chem_bio import (
    compute_acid_base_ph,
    compute_cell_3d,
    compute_dna_protein_3d,
    compute_periodic_element,
    compute_reaction_stoichiometry,
)
from .chemistry import compute_chemistry
from .fractals import compute_fractal
from .math_advanced import (
    compute_complex_math,
    compute_geometry,
    compute_linear_algebra,
    compute_number_theory,
    compute_probability_stats,
    compute_vector_calculus,
)
from .mathematics import compute_2d_curve, compute_3d_surface, compute_ode_phase, compute_taylor_series
from .physics import PhysicsSimulationState
from .physics_advanced import (
    FluidDynamicsState,
    compute_electric_circuit,
    compute_optics,
    compute_relativity,
    compute_sound_waves,
    compute_thermodynamics,
)
from .waves import compute_wave_frame

_CACHE_LOCK = threading.Lock()
_COMPUTE_CACHE: OrderedDict[str, Dict[str, Any]] = OrderedDict()
_MAX_CACHE_ENTRIES = 128

_STATELESS_PHYSICS_SUBTYPES = {
    "optics",
    "thermodynamics",
    "electric_circuits",
    "relativity",
    "sound_waves",
}


def _cache_key(module: str, subtype: str, params: Dict[str, Any], t_val: float) -> str:
    return json.dumps(
        {"m": module, "s": subtype, "p": params, "t": round(t_val, 4)},
        sort_keys=True,
        default=str,
    )


def dispatch_compute(module: str, subtype: str, params: Dict[str, Any], t_val: float = 0.0) -> Dict[str, Any]:
    # Check bounded cache for stateless modules
    is_stateful_physics = (module == "physics" and subtype not in _STATELESS_PHYSICS_SUBTYPES)
    key = ""
    if not is_stateful_physics:
        key = _cache_key(module, subtype, params, t_val)
        with _CACHE_LOCK:
            if key in _COMPUTE_CACHE:
                _COMPUTE_CACHE.move_to_end(key)
                return _COMPUTE_CACHE[key]

    result = _compute_uncached(module, subtype, params, t_val)

    if not is_stateful_physics:
        with _CACHE_LOCK:
            _COMPUTE_CACHE[key] = result
            if len(_COMPUTE_CACHE) > _MAX_CACHE_ENTRIES:
                _COMPUTE_CACHE.popitem(last=False)
    return result


def _compute_uncached(module: str, subtype: str, params: Dict[str, Any], t_val: float) -> Dict[str, Any]:
    if module == "mathematics":
        if subtype == "math_3d":
            return compute_3d_surface(params, t_override=t_val)
        if subtype == "taylor_series":
            return compute_taylor_series(params, t_override=t_val)
        if subtype == "ode_phase":
            return compute_ode_phase(params, t_override=t_val)
        if subtype == "vector_calculus":
            return compute_vector_calculus(params, t_override=t_val)
        if subtype == "linear_algebra":
            return compute_linear_algebra(params, t_override=t_val)
        if subtype == "probability_stats":
            return compute_probability_stats(params, t_override=t_val)
        if subtype == "complex_math":
            return compute_complex_math(params, t_override=t_val)
        if subtype == "geometry":
            return compute_geometry(params, t_override=t_val)
        if subtype == "number_theory":
            return compute_number_theory(params, t_override=t_val)
        return compute_2d_curve(params, t_override=t_val)

    if module == "fractals":
        return compute_fractal({**params, "subtype": subtype})

    if module == "waves":
        return compute_wave_frame({**params, "subtype": subtype}, t_override=t_val)

    if module == "chemistry":
        if subtype == "periodic_table":
            return compute_periodic_element(params)
        if subtype == "reaction_stoichiometry":
            return compute_reaction_stoichiometry(params, t_override=t_val)
        if subtype == "acid_base_ph":
            return compute_acid_base_ph(params)
        if subtype == "cell_3d":
            return compute_cell_3d(params, t_override=t_val)
        if subtype == "dna_protein_3d":
            return compute_dna_protein_3d(params, t_override=t_val)
        return compute_chemistry({**params, "subtype": subtype}, t_override=t_val)

    if module == "physics":
        if subtype == "optics":
            return compute_optics(params, t_override=t_val)
        if subtype == "thermodynamics":
            return compute_thermodynamics(params, t_override=t_val)
        if subtype == "electric_circuits":
            return compute_electric_circuit(params, t_override=t_val)
        if subtype == "relativity":
            return compute_relativity(params, t_override=t_val)
        if subtype == "sound_waves":
            return compute_sound_waves(params, t_override=t_val)
        if subtype == "fluid_dynamics":
            sim = FluidDynamicsState(params=params)
            if t_val > 0:
                steps = min(40, max(1, int(t_val / 0.04)))
                data = sim.snapshot()
                for _ in range(steps):
                    data = sim.step(0.04)
                return data
            return sim.snapshot()
        sim = PhysicsSimulationState(subtype=subtype, params=params)
        if t_val > 0:
            steps = min(60, max(1, int(t_val / 0.03)))
            data = sim.snapshot()
            for _ in range(steps):
                data = sim.step(0.03)
            return data
        return sim.snapshot()

    raise ValueError(f"Unknown module '{module}'")
