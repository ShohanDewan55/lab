"""Wave interference, Fourier FFT synthesis, and real Split-Step Fourier Schrödinger PDE solvers."""

from __future__ import annotations

import math
from typing import Any, Dict, Tuple

import numpy as np
from scipy.fft import rfft, rfftfreq

# Lightweight state cache so sequential WebSocket frames advance the true unitary PDE in O(1) step
_SSFM_2D_CACHE: Dict[Tuple[Any, ...], Tuple[float, np.ndarray]] = {}
_SSFM_1D_CACHE: Dict[Tuple[Any, ...], Tuple[float, np.ndarray]] = {}


def _propagate_2d_harmonic_ssfm(
    t_target: float, freq: float, amplitude: float, grid_n: int
) -> Tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray, float]:
    """Solve 2D TDSE i dψ/dt = (-0.5 ∇² + 0.5 ω² (x² + y²)) ψ using Split-Step Fourier Method."""
    span = 6.0
    xs = np.linspace(-span, span, grid_n, endpoint=False)
    ys = np.linspace(-span, span, grid_n, endpoint=False)
    dx = (2.0 * span) / grid_n
    X, Y = np.meshgrid(xs, ys)

    omega = max(0.3, freq * 0.55)
    # Initial displaced coherent state (oscillates cleanly in harmonic trap with dispersion/breathing)
    x0, y0 = 1.9, 0.0
    p0_y = 1.6 * omega
    sigma0 = 0.95
    psi0 = np.exp(-((X - x0) ** 2 + (Y - y0) ** 2) / (2.0 * sigma0 ** 2)) * np.exp(1j * p0_y * Y)
    norm0 = math.sqrt(float(np.sum(np.abs(psi0) ** 2)) * dx * dx)
    psi0 = psi0 / max(norm0, 1e-12)

    V = 0.5 * (omega ** 2) * (X ** 2 + Y ** 2)
    kx = 2.0 * math.pi * np.fft.fftfreq(grid_n, d=dx)
    ky = 2.0 * math.pi * np.fft.fftfreq(grid_n, d=dx)
    KX, KY = np.meshgrid(kx, ky)
    K2 = KX ** 2 + KY ** 2

    cache_key = ("2d", round(freq, 4), grid_n)
    cached = _SSFM_2D_CACHE.get(cache_key)
    t_target = max(0.0, float(t_target))
    if cached is not None and cached[0] <= t_target + 1e-9 and (t_target - cached[0]) < 1.5:
        cur_t, psi = cached[0], cached[1].copy()
    else:
        cur_t, psi = 0.0, psi0.copy()

    rem = t_target - cur_t
    if rem > 1e-6:
        n_steps = max(1, int(math.ceil(rem / 0.035)))
        dt = rem / n_steps
        half_v = np.exp(-0.5j * V * dt)
        full_k = np.exp(-0.5j * K2 * dt)
        for _ in range(n_steps):
            psi = half_v * psi
            psi = np.fft.ifft2(full_k * np.fft.fft2(psi))
            psi = half_v * psi
        cur_t = t_target

    if len(_SSFM_2D_CACHE) > 8:
        _SSFM_2D_CACHE.clear()
    _SSFM_2D_CACHE[cache_key] = (cur_t, psi.copy())

    prob = np.abs(psi) ** 2
    total_norm = float(np.sum(prob) * dx * dx)
    # Render real wave amplitude modulated by probability density for clear phase/wavefront intuition
    Z = amplitude * (np.real(psi) * 2.2)
    return xs, ys, Z, prob, total_norm


def _propagate_1d_tunneling_ssfm(
    t_target: float, k0: float, barrier_height: float, barrier_width: float
) -> Dict[str, Any]:
    """Solve 1D TDSE i dψ/dt = (-0.5 ∂²/∂x² + V(x)) ψ against a rectangular potential barrier."""
    n_pts = 256
    x_min, x_max = -12.0, 12.0
    xs = np.linspace(x_min, x_max, n_pts, endpoint=False)
    dx = (x_max - x_min) / n_pts

    # Smooth-edged rectangular potential barrier centered at x = 0.8
    bar_center = 0.8
    half_w = max(0.2, barrier_width * 0.5)
    # Smooth logistic edges prevent Gibbs ringing in FFT kinetic operator
    steep = 10.0
    V = barrier_height * 0.5 * (
        np.tanh(steep * (xs - (bar_center - half_w))) - np.tanh(steep * (xs - (bar_center + half_w)))
    )

    x0 = -5.2
    sigma = 1.05
    psi0 = np.exp(-((xs - x0) ** 2) / (2.0 * sigma ** 2)) * np.exp(1j * k0 * xs)
    norm0 = math.sqrt(float(np.sum(np.abs(psi0) ** 2)) * dx)
    psi0 = psi0 / max(norm0, 1e-12)

    kx = 2.0 * math.pi * np.fft.fftfreq(n_pts, d=dx)
    k2 = kx ** 2

    cache_key = ("1d_tunnel", round(k0, 4), round(barrier_height, 4), round(barrier_width, 4))
    cached = _SSFM_1D_CACHE.get(cache_key)
    t_target = max(0.0, float(t_target))
    if cached is not None and cached[0] <= t_target + 1e-9 and (t_target - cached[0]) < 1.5:
        cur_t, psi = cached[0], cached[1].copy()
    else:
        cur_t, psi = 0.0, psi0.copy()

    # Keep total evolution bounded cleanly inside periodic box before artificial wrap-around
    effective_t = t_target % 6.5
    if effective_t < cur_t:
        cur_t, psi = 0.0, psi0.copy()

    rem = effective_t - cur_t
    if rem > 1e-6:
        n_steps = max(1, int(math.ceil(rem / 0.025)))
        dt = rem / n_steps
        half_v = np.exp(-0.5j * V * dt)
        full_k = np.exp(-0.5j * k2 * dt)
        for _ in range(n_steps):
            psi = half_v * psi
            psi = np.fft.ifft(full_k * np.fft.fft(psi))
            psi = half_v * psi
        cur_t = effective_t

    if len(_SSFM_1D_CACHE) > 8:
        _SSFM_1D_CACHE.clear()
    _SSFM_1D_CACHE[cache_key] = (cur_t, psi.copy())

    prob = np.abs(psi) ** 2
    total_norm = float(np.sum(prob) * dx)
    trans_mask = xs > (bar_center + half_w)
    refl_mask = xs < (bar_center - half_w)
    transmission = float(np.sum(prob[trans_mask]) * dx) / max(total_norm, 1e-12) * 100.0
    reflection = float(np.sum(prob[refl_mask]) * dx) / max(total_norm, 1e-12) * 100.0
    barrier_pct = max(0.0, 100.0 - transmission - reflection)

    return {
        "mode": "wave_tunneling",
        "subtype": "quantum_tunneling",
        "t": round(t_target, 3),
        "x": np.round(xs, 4).tolist(),
        "prob": np.round(prob, 5).tolist(),
        "re_psi": np.round(np.real(psi), 5).tolist(),
        "barrier": np.round(V, 4).tolist(),
        "barrier_height": round(barrier_height, 3),
        "bounds": {"x_min": x_min, "x_max": x_max},
        "metrics": {
            "t": round(t_target, 2),
            "transmission_pct": round(transmission, 2),
            "reflection_pct": round(reflection, 2),
            "in_barrier_pct": round(barrier_pct, 2),
            "norm_total": round(total_norm, 4),
            "kinetic_energy": round(0.5 * k0 * k0, 3),
        },
    }


def compute_wave_frame(params: Dict[str, Any], t_override: float | None = None) -> Dict[str, Any]:
    """Compute 2D wave interference, true SSFM quantum wavepacket / tunneling, OR 1D Fourier + FFT."""
    subtype = str(params.get("subtype", "interference_2d"))
    t_val = float(t_override if t_override is not None else params.get("t", 0.0))
    freq = float(params.get("frequency", 2.2))
    amplitude = float(params.get("amplitude", 1.0))
    damping = float(params.get("damping", 0.08))
    slit_sep = float(params.get("slit_separation", 2.6))

    if subtype == "quantum_tunneling":
        k0 = float(params.get("k0", 3.2))
        barrier_height = float(params.get("barrier_height", 5.5))
        barrier_width = float(params.get("barrier_width", 1.2))
        return _propagate_1d_tunneling_ssfm(t_val, k0, barrier_height, barrier_width)

    if subtype == "fourier_1d":
        harmonics = int(np.clip(int(params.get("harmonics", 5)), 1, 15))
        n_pts = 256
        x = np.linspace(0.0, 2.0 * math.pi, n_pts, endpoint=False)
        y = np.zeros_like(x)
        for n in range(1, harmonics + 1):
            k_n = 2 * n - 1
            y += (amplitude / k_n) * np.sin(k_n * x - freq * k_n * t_val * 0.6)

        dx = (2.0 * math.pi) / n_pts
        spectrum = np.abs(rfft(y)) / (n_pts / 2.0)
        freqs = rfftfreq(n_pts, d=dx) * (2.0 * math.pi)

        return {
            "mode": "wave_1d",
            "subtype": subtype,
            "t": round(t_val, 3),
            "x": np.round(x, 4).tolist(),
            "y": np.round(y, 4).tolist(),
            "fft_freqs": np.round(freqs[:24], 3).tolist(),
            "fft_mag": np.round(spectrum[:24], 4).tolist(),
            "metrics": {
                "t": round(t_val, 2),
                "peak_amplitude": round(float(np.max(np.abs(y))), 3),
                "rms_energy": round(float(np.sqrt(np.mean(y ** 2))), 3),
                "harmonics": harmonics,
            },
        }

    grid_n = int(np.clip(int(params.get("grid_size", 40)), 24, 56))
    if subtype == "quantum_packet":
        xs, ys, Z, prob, total_norm = _propagate_2d_harmonic_ssfm(t_val, freq, amplitude, grid_n)
        span = 6.0
        dx = (2.0 * span) / grid_n
        X, Y = np.meshgrid(xs, ys)
        exp_x = float(np.sum(X * prob) * dx * dx) / max(total_norm, 1e-12)
        exp_y = float(np.sum(Y * prob) * dx * dx) / max(total_norm, 1e-12)

        return {
            "mode": "wave_2d",
            "subtype": subtype,
            "t": round(t_val, 3),
            "x": np.round(xs, 3).tolist(),
            "y": np.round(ys, 3).tolist(),
            "z": np.round(Z, 4).tolist(),
            "bounds": {"x_min": -span, "x_max": span, "y_min": -span, "y_max": span, "z_min": -amplitude, "z_max": amplitude},
            "metrics": {
                "t": round(t_val, 2),
                "expect_x": round(exp_x, 3),
                "expect_y": round(exp_y, 3),
                "norm_integral": round(total_norm, 4),
                "peak_prob": round(float(np.max(prob)), 3),
            },
        }

    # 2D Interference with optional Doppler source drift
    span = 6.0
    xs = np.linspace(-span, span, grid_n)
    ys = np.linspace(-span, span, grid_n)
    X, Y = np.meshgrid(xs, ys)
    k = freq * 1.4
    omega = freq * 2.4
    doppler_v = float(params.get("source_speed", 0.0))
    drift_x = math.sin(t_val * 0.7) * doppler_v * 1.4 if doppler_v > 0 else 0.0

    r1 = np.sqrt((X + slit_sep / 2.0 - drift_x) ** 2 + Y ** 2) + 0.15
    r2 = np.sqrt((X - slit_sep / 2.0 - drift_x) ** 2 + Y ** 2) + 0.15
    w1 = amplitude * np.sin(k * r1 - omega * t_val) * np.exp(-damping * r1) / np.sqrt(r1)
    w2 = amplitude * np.sin(k * r2 - omega * t_val) * np.exp(-damping * r2) / np.sqrt(r2)
    Z = w1 + w2

    return {
        "mode": "wave_2d",
        "subtype": "interference_2d",
        "t": round(t_val, 3),
        "x": np.round(xs, 3).tolist(),
        "y": np.round(ys, 3).tolist(),
        "z": np.round(Z, 4).tolist(),
        "bounds": {"x_min": -span, "x_max": span, "y_min": -span, "y_max": span, "z_min": -2.0 * amplitude, "z_max": 2.0 * amplitude},
        "metrics": {
            "t": round(t_val, 2),
            "wavelength": round(2.0 * math.pi / max(k, 1e-4), 3),
            "peak_displacement": round(float(np.max(np.abs(Z))), 3),
            "rms_amplitude": round(float(np.sqrt(np.mean(Z ** 2))), 3),
            "slit_sep": round(slit_sep, 2),
        },
    }
