"""Real-time physics, orbital gravity, electromagnetism, chaos attractors, and elastic particle dynamics engine."""

from __future__ import annotations

import math
from typing import Any, Dict, List

import numpy as np
from scipy.integrate import solve_ivp


class PhysicsSimulationState:
    """Stateful real-time solver for Double Pendulum (DOP853 Twin Chaos), N-Body Gravity, Particles, Lorenz, and Electromagnetism."""

    def __init__(self, subtype: str = "double_pendulum", params: Dict[str, Any] | None = None) -> None:
        self.subtype = subtype
        self.params: Dict[str, Any] = dict(params or {})
        self.t: float = 0.0
        self.trail: List[List[float]] = []
        self.twin_trail: List[List[float]] = []
        self.initial_energy: float | None = None
        self.collision_count: int = 0
        self.reset(subtype, self.params)

    def reset(self, subtype: str | None = None, params: Dict[str, Any] | None = None) -> Dict[str, Any]:
        if subtype:
            self.subtype = subtype
        if params is not None:
            self.params = dict(params)
        self.t = 0.0
        self.trail = []
        self.twin_trail = []
        self.initial_energy = None
        self.collision_count = 0

        if self.subtype == "double_pendulum":
            th1 = math.radians(float(self.params.get("angle1", 125.0)))
            th2 = math.radians(float(self.params.get("angle2", -40.0)))
            self.state = np.array([th1, 0.0, th2, 0.0], dtype=np.float64)
            # Perturb twin pendulum by 0.01 deg to visualize sensitive dependence (butterfly effect)
            self.twin_state = np.array([th1 + math.radians(0.01), 0.0, th2, 0.0], dtype=np.float64)

        elif self.subtype == "gravity":
            preset = str(self.params.get("orbital_preset", "chaotic_nbody"))
            G = float(self.params.get("gravity_g", 1.2))
            central_mass = float(self.params.get("central_mass", 18.0))

            if preset == "solar_inner":
                # Scaled inner solar system (Sun + Mercury, Venus, Earth, Mars, Ceres)
                radii = [0.0, 0.85, 1.55, 2.15, 3.25, 4.4]
                rel_masses = [central_mass, 0.04, 0.12, 0.15, 0.06, 0.02]
                angles = [0.0, 0.4, 2.1, 4.2, 1.1, 5.1]
                n_bodies = len(radii)
                pos = np.zeros((n_bodies, 2), dtype=np.float64)
                vel = np.zeros((n_bodies, 2), dtype=np.float64)
                masses = np.array(rel_masses, dtype=np.float64)
                for i in range(1, n_bodies):
                    r_i, a_i = radii[i], angles[i]
                    pos[i] = [r_i * math.cos(a_i), r_i * math.sin(a_i)]
                    v_circ = math.sqrt(G * central_mass / r_i)
                    vel[i] = [-v_circ * math.sin(a_i), v_circ * math.cos(a_i)]
            elif preset == "binary_star":
                n_bodies = int(np.clip(int(self.params.get("bodies", 5)), 3, 8))
                pos = np.zeros((n_bodies, 2), dtype=np.float64)
                vel = np.zeros((n_bodies, 2), dtype=np.float64)
                masses = np.ones(n_bodies, dtype=np.float64)
                m_star = central_mass * 0.55
                sep = 1.05
                masses[0], masses[1] = m_star, m_star * 0.92
                pos[0], pos[1] = [-sep, 0.0], [sep, 0.0]
                v_bin = math.sqrt(G * (masses[0] + masses[1]) / (4.0 * sep))
                vel[0], vel[1] = [0.0, -v_bin], [0.0, v_bin]
                for i in range(2, n_bodies):
                    rad = 2.9 + (i - 2) * 0.85
                    ang = 2 * math.pi * (i - 2) / max(1, n_bodies - 2)
                    pos[i] = [rad * math.cos(ang), rad * math.sin(ang)]
                    v_orb = math.sqrt(G * (masses[0] + masses[1]) / rad)
                    vel[i] = [-v_orb * math.sin(ang), v_orb * math.cos(ang)]
                    masses[i] = 0.22
            else:
                n_bodies = int(np.clip(int(self.params.get("bodies", 5)), 3, 8))
                seed = int(self.params.get("seed", 42))
                rng = np.random.default_rng(seed)
                pos = np.zeros((n_bodies, 2), dtype=np.float64)
                vel = np.zeros((n_bodies, 2), dtype=np.float64)
                masses = np.ones(n_bodies, dtype=np.float64)
                masses[0] = central_mass
                for i in range(1, n_bodies):
                    radius = 1.4 + (i - 1) * 0.95
                    angle = (2 * math.pi * (i - 1) / max(1, n_bodies - 1)) + rng.uniform(-0.2, 0.2)
                    pos[i] = [radius * math.cos(angle), radius * math.sin(angle)]
                    speed = math.sqrt(G * central_mass / radius) * rng.uniform(0.92, 1.06)
                    vel[i] = [-speed * math.sin(angle), speed * math.cos(angle)]
                    masses[i] = rng.uniform(0.15, 0.85)

            total_m = np.sum(masses)
            com_v = np.sum(masses[:, None] * vel, axis=0) / total_m
            vel -= com_v
            self.pos = pos
            self.vel = vel
            self.masses = masses
            self.body_trails: List[List[List[float]]] = [[] for _ in range(len(masses))]

        elif self.subtype == "particles":
            count = int(np.clip(int(self.params.get("particle_count", 80)), 20, 180))
            temp = float(self.params.get("temperature", 1.8))
            rng = np.random.default_rng(7)
            self.p_pos = rng.uniform(-4.1, 4.1, size=(count, 2))
            angles = rng.uniform(0, 2 * math.pi, size=count)
            speeds = rng.rayleigh(scale=max(0.2, temp), size=count)
            self.p_vel = np.column_stack([speeds * np.cos(angles), speeds * np.sin(angles)])
            self.p_charge = rng.choice([-1.0, 1.0], size=count)

        elif self.subtype == "lorenz":
            self.lorenz_state = np.array([1.0, 1.0, 1.0], dtype=np.float64)
            self.lorenz_trail: List[List[float]] = [[1.0, 1.0, 1.0]]

        elif self.subtype == "em_field":
            self._init_em_field()

        else:
            raise ValueError(f"Unknown physics simulation subtype '{self.subtype}'")

        return self.snapshot()

    def _init_em_field(self) -> None:
        cfg = str(self.params.get("em_config", "dipole"))
        q_strength = float(self.params.get("charge_strength", 2.2))
        if cfg == "quadrupole":
            self.em_sources = [
                {"x": -1.6, "y": 1.6, "q": q_strength},
                {"x": 1.6, "y": 1.6, "q": -q_strength},
                {"x": 1.6, "y": -1.6, "q": q_strength},
                {"x": -1.6, "y": -1.6, "q": -q_strength},
            ]
            self.em_probes = [
                {"x": -0.2, "y": 2.4, "vx": 1.3, "vy": -0.5, "q": 1.0, "m": 1.0, "trail": []},
                {"x": 0.2, "y": -2.4, "vx": -1.3, "vy": 0.5, "q": -1.0, "m": 1.0, "trail": []},
            ]
        elif cfg == "capacitor_gap":
            self.em_sources = [
                {"x": -2.6, "y": -1.8, "q": q_strength * 0.7},
                {"x": -2.6, "y": -0.6, "q": q_strength * 0.7},
                {"x": -2.6, "y": 0.6, "q": q_strength * 0.7},
                {"x": -2.6, "y": 1.8, "q": q_strength * 0.7},
                {"x": 2.6, "y": -1.8, "q": -q_strength * 0.7},
                {"x": 2.6, "y": -0.6, "q": -q_strength * 0.7},
                {"x": 2.6, "y": 0.6, "q": -q_strength * 0.7},
                {"x": 2.6, "y": 1.8, "q": -q_strength * 0.7},
            ]
            self.em_probes = [
                {"x": -1.6, "y": 0.8, "vx": 0.5, "vy": 1.5, "q": 1.0, "m": 1.0, "trail": []},
                {"x": 1.6, "y": -0.8, "vx": -0.5, "vy": -1.5, "q": -1.0, "m": 1.0, "trail": []},
            ]
        elif cfg == "cyclotron_trap":
            self.em_sources = [
                {"x": 0.0, "y": 0.0, "q": -q_strength * 1.1},
            ]
            self.em_probes = [
                {"x": -2.4, "y": 0.0, "vx": 0.0, "vy": 2.1, "q": 1.0, "m": 1.0, "trail": []},
                {"x": 1.6, "y": 0.4, "vx": -0.4, "vy": 1.8, "q": -1.0, "m": 1.0, "trail": []},
            ]
        else:
            # Classic Dipole
            self.em_sources = [
                {"x": -1.8, "y": 0.0, "q": q_strength},
                {"x": 1.8, "y": 0.0, "q": -q_strength},
            ]
            self.em_probes = [
                {"x": -1.3, "y": 1.6, "vx": 1.4, "vy": 0.6, "q": 1.0, "m": 1.0, "trail": []},
                {"x": 1.3, "y": -1.6, "vx": -1.4, "vy": -0.6, "q": -1.0, "m": 1.0, "trail": []},
            ]

    def _eval_electric_field(self, x: float, y: float) -> tuple[float, float, float]:
        ex, ey, pot = 0.0, 0.0, 0.0
        soft2 = 0.16
        for src in self.em_sources:
            dx = x - src["x"]
            dy = y - src["y"]
            r2 = dx * dx + dy * dy + soft2
            r = math.sqrt(r2)
            inv_r3 = src["q"] / (r2 * r)
            ex += inv_r3 * dx
            ey += inv_r3 * dy
            pot += src["q"] / r
        return ex, ey, pot

    def update_params(self, params: Dict[str, Any]) -> None:
        old_bodies = self.params.get("bodies")
        old_preset = self.params.get("orbital_preset")
        old_count = self.params.get("particle_count")
        old_em = self.params.get("em_config")
        old_q = self.params.get("charge_strength")
        old_a1 = self.params.get("angle1")
        old_a2 = self.params.get("angle2")
        self.params.update(params)

        if self.subtype == "double_pendulum" and (
            (params.get("angle1") is not None and params.get("angle1") != old_a1)
            or (params.get("angle2") is not None and params.get("angle2") != old_a2)
        ):
            self.reset("double_pendulum", self.params)
        if self.subtype == "gravity" and (
            (params.get("bodies") is not None and params.get("bodies") != old_bodies)
            or (params.get("orbital_preset") is not None and params.get("orbital_preset") != old_preset)
        ):
            self.reset("gravity", self.params)
        if self.subtype == "particles" and params.get("particle_count") is not None and params.get("particle_count") != old_count:
            self.reset("particles", self.params)
        if self.subtype == "em_field" and (
            (params.get("em_config") is not None and params.get("em_config") != old_em)
            or (params.get("charge_strength") is not None and params.get("charge_strength") != old_q)
        ):
            self.reset("em_field", self.params)

    def _double_pendulum_rhs(
        self, _t: float, y: np.ndarray, m1: float, m2: float, l1: float, l2: float, g: float, damping: float
    ) -> List[float]:
        th1, w1, th2, w2 = y
        delta = th1 - th2
        sin_d = math.sin(delta)
        cos_d = math.cos(delta)
        den1 = (m1 + m2) * l1 - m2 * l1 * cos_d * cos_d
        den2 = (l2 / l1) * den1

        dth1 = w1
        dw1 = (
            -m2 * l1 * w1 * w1 * sin_d * cos_d
            + m2 * g * math.sin(th2) * cos_d
            - m2 * l2 * w2 * w2 * sin_d
            - (m1 + m2) * g * math.sin(th1)
        ) / den1 - damping * w1

        dth2 = w2
        dw2 = (
            m2 * l2 * w2 * w2 * sin_d * cos_d
            + (m1 + m2) * g * math.sin(th1) * cos_d
            + (m1 + m2) * l1 * w1 * w1 * sin_d
            - (m1 + m2) * g * math.sin(th2)
        ) / den2 - damping * w2

        return [dth1, dw1, dth2, dw2]

    def step(self, dt: float = 0.03) -> Dict[str, Any]:
        dt = float(np.clip(dt, 0.002, 0.12))

        if self.subtype == "double_pendulum":
            m1 = float(self.params.get("mass1", 1.5))
            m2 = float(self.params.get("mass2", 1.2))
            l1 = float(self.params.get("length1", 1.5))
            l2 = float(self.params.get("length2", 1.3))
            g = float(self.params.get("gravity", 9.81))
            damping = float(self.params.get("damping", 0.01))

            # 8th-order Dormand-Prince solver for conservation-grade accuracy
            sol = solve_ivp(
                self._double_pendulum_rhs,
                (0.0, dt),
                self.state,
                args=(m1, m2, l1, l2, g, damping),
                method="DOP853",
                rtol=1e-9,
                atol=1e-11,
            )
            self.state = sol.y[:, -1]

            sol_twin = solve_ivp(
                self._double_pendulum_rhs,
                (0.0, dt),
                self.twin_state,
                args=(m1, m2, l1, l2, g, damping),
                method="DOP853",
                rtol=1e-9,
                atol=1e-11,
            )
            self.twin_state = sol_twin.y[:, -1]
            self.t += dt

            th1, _, th2, _ = self.state
            x1 = l1 * math.sin(th1)
            y1 = -l1 * math.cos(th1)
            x2 = x1 + l2 * math.sin(th2)
            y2 = y1 - l2 * math.cos(th2)
            self.trail.append([round(x2, 4), round(y2, 4)])
            if len(self.trail) > 180:
                self.trail.pop(0)

            tth1, _, tth2, _ = self.twin_state
            tx1 = l1 * math.sin(tth1)
            ty1 = -l1 * math.cos(tth1)
            tx2 = tx1 + l2 * math.sin(tth2)
            ty2 = ty1 - l2 * math.cos(tth2)
            self.twin_trail.append([round(tx2, 4), round(ty2, 4)])
            if len(self.twin_trail) > 180:
                self.twin_trail.pop(0)

        elif self.subtype == "gravity":
            G = float(self.params.get("gravity_g", 1.2))
            softening = float(self.params.get("softening", 0.18))
            substeps = 8
            sub_dt = dt / substeps
            n = len(self.masses)

            def compute_acc(positions: np.ndarray) -> np.ndarray:
                diff = positions[None, :, :] - positions[:, None, :]
                dist_sq = np.sum(diff ** 2, axis=-1) + softening ** 2
                inv_dist3 = dist_sq ** (-1.5)
                np.fill_diagonal(inv_dist3, 0.0)
                return G * np.einsum("ij,ijk->ik", inv_dist3 * self.masses[None, :], diff)

            acc = compute_acc(self.pos)
            for _ in range(substeps):
                self.pos = self.pos + self.vel * sub_dt + 0.5 * acc * (sub_dt ** 2)
                new_acc = compute_acc(self.pos)
                self.vel = self.vel + 0.5 * (acc + new_acc) * sub_dt
                acc = new_acc
            self.t += dt

            for i in range(n):
                self.body_trails[i].append([round(float(self.pos[i, 0]), 4), round(float(self.pos[i, 1]), 4)])
                if len(self.body_trails[i]) > 100:
                    self.body_trails[i].pop(0)

        elif self.subtype == "particles":
            box = 4.6
            vortex = float(self.params.get("vortex", 0.8))
            coulomb = float(self.params.get("interaction", 0.45))
            b_field = float(self.params.get("b_field", 0.6))
            damping = float(self.params.get("damping", 0.0))
            grav = float(self.params.get("gravity", 0.4))
            disk_diam = 0.24

            substeps = 4
            sub_dt = dt / substeps
            n_p = len(self.p_pos)
            for _ in range(substeps):
                diff = self.p_pos[:, None, :] - self.p_pos[None, :, :]
                dist2 = np.sum(diff ** 2, axis=-1) + 0.06
                inv_r3 = dist2 ** (-1.5)
                np.fill_diagonal(inv_r3, 0.0)
                charge_mat = np.outer(self.p_charge, self.p_charge)
                force_mag = coulomb * charge_mat * inv_r3
                acc = np.einsum("ij,ijk->ik", force_mag, diff)

                # Lorentz magnetic force q * (v x Bz) = q * B * (vy, -vx) + vortex + chamber gravity
                acc[:, 0] += self.p_charge * b_field * self.p_vel[:, 1] - vortex * self.p_pos[:, 1] * 0.35 - damping * self.p_vel[:, 0]
                acc[:, 1] += -self.p_charge * b_field * self.p_vel[:, 0] + vortex * self.p_pos[:, 0] * 0.35 - grav - damping * self.p_vel[:, 1]

                self.p_vel += acc * sub_dt
                speeds = np.linalg.norm(self.p_vel, axis=1, keepdims=True)
                self.p_vel = np.where(speeds > 12.0, self.p_vel * (12.0 / np.maximum(speeds, 1e-6)), self.p_vel)
                self.p_pos += self.p_vel * sub_dt

                # True 2D elastic equal-mass sphere-sphere impulse collisions
                d_vec = self.p_pos[:, None, :] - self.p_pos[None, :, :]
                d_sq = np.sum(d_vec ** 2, axis=-1)
                iu, ju = np.triu_indices(n_p, k=1)
                hits = d_sq[iu, ju] < (disk_diam ** 2)
                for idx in np.where(hits)[0]:
                    i, j = int(iu[idx]), int(ju[idx])
                    delta = self.p_pos[i] - self.p_pos[j]
                    dist = float(np.linalg.norm(delta))
                    if dist < 1e-6:
                        continue
                    n_hat = delta / dist
                    rel_v = self.p_vel[i] - self.p_vel[j]
                    vn = float(np.dot(rel_v, n_hat))
                    if vn < 0.0:
                        self.p_vel[i] -= vn * n_hat
                        self.p_vel[j] += vn * n_hat
                        self.collision_count += 1
                    overlap = 0.5 * (disk_diam - dist)
                    self.p_pos[i] += overlap * n_hat
                    self.p_pos[j] -= overlap * n_hat

                for axis in (0, 1):
                    hit_hi = self.p_pos[:, axis] > box
                    hit_lo = self.p_pos[:, axis] < -box
                    self.p_pos[hit_hi, axis] = box
                    self.p_pos[hit_lo, axis] = -box
                    self.p_vel[hit_hi | hit_lo, axis] *= -1.0
            self.t += dt

        elif self.subtype == "lorenz":
            sigma = float(self.params.get("sigma", 10.0))
            rho = float(self.params.get("rho", 28.0))
            beta = float(self.params.get("beta", 2.667))

            def lorenz_rhs(_t: float, s: np.ndarray) -> List[float]:
                x, y, z = s
                return [sigma * (y - x), x * (rho - z) - y, x * y - beta * z]

            sol = solve_ivp(lorenz_rhs, (0.0, dt * 0.6), self.lorenz_state, method="DOP853", max_step=0.01)
            for k in range(1, sol.y.shape[1]):
                pt = sol.y[:, k]
                self.lorenz_trail.append([round(float(pt[0]), 4), round(float(pt[1]), 4), round(float(pt[2]), 4)])
            self.lorenz_state = sol.y[:, -1]
            if len(self.lorenz_trail) > 900:
                self.lorenz_trail = self.lorenz_trail[-900:]
            self.t += dt

        elif self.subtype == "em_field":
            b_field = float(self.params.get("b_field", 0.8))
            substeps = 6
            sub_dt = dt / substeps
            box = 4.6
            for _ in range(substeps):
                for pr in self.em_probes:
                    ex, ey, _ = self._eval_electric_field(pr["x"], pr["y"])
                    qm = pr["q"] / pr["m"]
                    # Boris pusher for accurate cyclotron energy conservation
                    vx_minus = pr["vx"] + 0.5 * qm * ex * sub_dt
                    vy_minus = pr["vy"] + 0.5 * qm * ey * sub_dt
                    t_z = 0.5 * qm * b_field * sub_dt
                    s_z = 2.0 * t_z / (1.0 + t_z * t_z)
                    vx_prime = vx_minus + vy_minus * t_z
                    vy_prime = vy_minus - vx_minus * t_z
                    vx_plus = vx_minus + vy_prime * s_z
                    vy_plus = vy_minus - vx_prime * s_z
                    pr["vx"] = vx_plus + 0.5 * qm * ex * sub_dt
                    pr["vy"] = vy_plus + 0.5 * qm * ey * sub_dt

                    # Cap extreme singularity accelerations near source centers
                    spd = math.hypot(pr["vx"], pr["vy"])
                    if spd > 8.5:
                        pr["vx"] *= 8.5 / spd
                        pr["vy"] *= 8.5 / spd

                    pr["x"] += pr["vx"] * sub_dt
                    pr["y"] += pr["vy"] * sub_dt
                    if pr["x"] > box or pr["x"] < -box:
                        pr["x"] = max(-box, min(box, pr["x"]))
                        pr["vx"] *= -1.0
                    if pr["y"] > box or pr["y"] < -box:
                        pr["y"] = max(-box, min(box, pr["y"]))
                        pr["vy"] *= -1.0

            for pr in self.em_probes:
                pr["trail"].append([round(pr["x"], 3), round(pr["y"], 3)])
                if len(pr["trail"]) > 160:
                    pr["trail"].pop(0)
            self.t += dt

        return self.snapshot()

    def snapshot(self) -> Dict[str, Any]:
        if self.subtype == "double_pendulum":
            m1 = float(self.params.get("mass1", 1.5))
            m2 = float(self.params.get("mass2", 1.2))
            l1 = float(self.params.get("length1", 1.5))
            l2 = float(self.params.get("length2", 1.3))
            g = float(self.params.get("gravity", 9.81))

            th1, w1, th2, w2 = self.state
            x1 = l1 * math.sin(th1)
            y1 = -l1 * math.cos(th1)
            x2 = x1 + l2 * math.sin(th2)
            y2 = y1 - l2 * math.cos(th2)

            tth1, _, tth2, _ = self.twin_state
            tx1 = l1 * math.sin(tth1)
            ty1 = -l1 * math.cos(tth1)
            tx2 = tx1 + l2 * math.sin(tth2)
            ty2 = ty1 - l2 * math.cos(tth2)

            v1_sq = (l1 * w1) ** 2
            v2_sq = v1_sq + (l2 * w2) ** 2 + 2 * l1 * l2 * w1 * w2 * math.cos(th1 - th2)
            kinetic = 0.5 * m1 * v1_sq + 0.5 * m2 * v2_sq
            potential = -(m1 + m2) * g * l1 * math.cos(th1) - m2 * g * l2 * math.cos(th2)
            tot_e = kinetic + potential
            if self.initial_energy is None:
                self.initial_energy = tot_e
            drift = abs(tot_e - self.initial_energy)
            chaos_div_deg = math.degrees(math.hypot(th1 - tth1, th2 - tth2))

            return {
                "mode": "physics_double_pendulum",
                "t": round(self.t, 3),
                "joints": [[0.0, 0.0], [round(x1, 4), round(y1, 4)], [round(x2, 4), round(y2, 4)]],
                "twin_joints": [[0.0, 0.0], [round(tx1, 4), round(ty1, 4)], [round(tx2, 4), round(ty2, 4)]],
                "masses": [m1, m2],
                "trail": self.trail,
                "twin_trail": self.twin_trail,
                "bounds": {"range": l1 + l2 + 0.6},
                "metrics": {
                    "t": round(self.t, 2),
                    "kinetic_energy": round(kinetic, 3),
                    "potential_energy": round(potential, 3),
                    "total_energy": round(tot_e, 4),
                    "energy_drift": round(drift, 5),
                    "chaos_div_deg": round(chaos_div_deg, 3),
                },
            }

        if self.subtype == "gravity":
            G = float(self.params.get("gravity_g", 1.2))
            softening = float(self.params.get("softening", 0.18))
            ke = float(0.5 * np.sum(self.masses * np.sum(self.vel ** 2, axis=1)))
            pe = 0.0
            n = len(self.masses)
            for i in range(n):
                for j in range(i + 1, n):
                    diff = self.pos[i] - self.pos[j]
                    r_soft = math.sqrt(float(np.dot(diff, diff)) + softening * softening)
                    pe -= G * self.masses[i] * self.masses[j] / r_soft
            tot_e = ke + pe
            if self.initial_energy is None:
                self.initial_energy = tot_e
            drift_pct = (abs(tot_e - self.initial_energy) / max(1e-6, abs(self.initial_energy))) * 100.0
            ang_mom = float(np.sum(self.masses * (self.pos[:, 0] * self.vel[:, 1] - self.pos[:, 1] * self.vel[:, 0])))
            virial_ratio = (2.0 * ke) / max(1e-6, abs(pe))

            return {
                "mode": "physics_gravity",
                "t": round(self.t, 3),
                "bodies": [
                    {
                        "x": round(float(self.pos[i, 0]), 4),
                        "y": round(float(self.pos[i, 1]), 4),
                        "vx": round(float(self.vel[i, 0]), 3),
                        "vy": round(float(self.vel[i, 1]), 3),
                        "mass": round(float(self.masses[i]), 3),
                        "trail": self.body_trails[i],
                    }
                    for i in range(n)
                ],
                "bounds": {"range": 6.5},
                "metrics": {
                    "t": round(self.t, 2),
                    "total_energy": round(tot_e, 3),
                    "energy_drift_pct": round(drift_pct, 4),
                    "angular_momentum": round(ang_mom, 3),
                    "virial_2K_U": round(virial_ratio, 3),
                },
            }

        if self.subtype == "particles":
            speeds = np.linalg.norm(self.p_vel, axis=1)
            ke_avg = float(0.5 * np.mean(speeds ** 2))
            return {
                "mode": "physics_particles",
                "t": round(self.t, 3),
                "particles": [
                    {
                        "x": round(float(self.p_pos[i, 0]), 3),
                        "y": round(float(self.p_pos[i, 1]), 3),
                        "vx": round(float(self.p_vel[i, 0]), 3),
                        "vy": round(float(self.p_vel[i, 1]), 3),
                        "charge": float(self.p_charge[i]),
                    }
                    for i in range(len(self.p_pos))
                ],
                "bounds": {"range": 4.8},
                "metrics": {
                    "t": round(self.t, 2),
                    "particle_count": len(self.p_pos),
                    "mean_speed": round(float(np.mean(speeds)), 3),
                    "kinetic_temp": round(ke_avg, 3),
                    "collisions": self.collision_count,
                },
            }

        if self.subtype == "em_field":
            gx = np.linspace(-4.2, 4.2, 13)
            gy = np.linspace(-4.2, 4.2, 13)
            vectors: List[List[float]] = []
            for xv in gx:
                for yv in gy:
                    ex, ey, pot = self._eval_electric_field(float(xv), float(yv))
                    mag = math.hypot(ex, ey) + 1e-9
                    vectors.append([
                        round(float(xv), 2),
                        round(float(yv), 2),
                        round(ex / mag, 3),
                        round(ey / mag, 3),
                        round(max(-6.0, min(6.0, pot)), 3),
                    ])
            p0 = self.em_probes[0]
            spd0 = math.hypot(p0["vx"], p0["vy"])
            return {
                "mode": "physics_em_field",
                "t": round(self.t, 3),
                "sources": self.em_sources,
                "probes": self.em_probes,
                "vectors": vectors,
                "bounds": {"range": 4.8},
                "metrics": {
                    "t": round(self.t, 2),
                    "b_field_T": round(float(self.params.get("b_field", 0.8)), 2),
                    "probe_speed": round(spd0, 3),
                    "sources": len(self.em_sources),
                },
            }

        x, y, z = self.lorenz_state
        return {
            "mode": "physics_lorenz",
            "t": round(self.t, 3),
            "current": [round(float(x), 4), round(float(y), 4), round(float(z), 4)],
            "trail": self.lorenz_trail,
            "bounds": {"x_range": 28.0, "y_range": 30.0, "z_min": 0.0, "z_max": 52.0},
            "metrics": {
                "t": round(self.t, 2),
                "x": round(float(x), 3),
                "y": round(float(y), 3),
                "z": round(float(z), 3),
                "points": len(self.lorenz_trail),
            },
        }
