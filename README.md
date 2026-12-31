# Math & Science Visual Lab

An interactive scientific computing, simulation, and learning platform powered by **React + TypeScript + Three.js + KaTeX** on the frontend and **FastAPI + NumPy + SciPy + SymPy + Matplotlib** on the backend.

## Architecture

- **Frontend (`src/`)**: Vite + React 19 + Tailwind CSS + Three.js WebGL 3D viewports + KaTeX equation typesetting.
  - Searchable catalog across **37 simulation modules** (Mathematics, Physics, Waves & Quantum, Fractals, Chemistry & Biology, plus Python Sandbox).
  - Workspace productivity: Favorites, Recently Used, Collapsible Sidebar, Saved Configurations (`localStorage`), Fullscreen mode, Zoom/Pan/Reset View, Coordinate Probe, Contour/Cross-Section slices, and A/B Comparison Mode.
  - **Learn & Explore Mode**: Concept explanations, KaTeX governing equations, step-by-step derivations, units reference, guided one-click experiments, and interactive checkpoint quizzes.
- **Backend (`backend/`)**: FastAPI REST + WebSocket (`/ws/sim`) real-time simulation server running behind Express (`server.ts` on port `3000`).
  - **Mathematics**: 2D Curves & Calculus, 3D Surface Meshes, Taylor Series, ODE Phase Portraits, Vector Calculus & Integrals, 2D/3D Linear Algebra & Eigenvalues, Probability Distributions, Linear Regression & Correlation, Monte Carlo, Random Walks, Complex Domain Coloring & Conformal Mapping, Conic Sections, 3D Platonic Geometry, Ulam Prime Spiral, Prime Gaps & Fibonacci/Golden Ratio.
  - **Physics**: Double Pendulum, N-Body Gravity, Coulomb Particles, EM Fields, Lorenz Attractor, Geometrical & Wave Optics (Snell/TIR, Thin Lens, Diffraction), 2D Navier-Stokes Fluid Vorticity, 1D/2D Heat Transfer PDE, RC/RLC Electric Circuits, Special Relativity Minkowski Spacetime, Acoustic Doppler & Pipe Resonance.
  - **Waves & Fractals**: 1D Superposition + FFT, 2D Wave Interference, Quantum Gaussian Wavepacket, Quantum Tunneling; Mandelbrot, Julia, Burning Ship, Newton Root Basins.
  - **Chemistry & Biology**: 3D Molecules & Normal Modes, Hydrogen Quantum Orbitals, Gas Kinetics & Arrhenius, Interactive 118-Element Periodic Table + Aufbau Orbital Boxes, SymPy Chemical Equation Balancer & Stoichiometry ODE, Exact Charge-Balance Acid-Base pH Titration, 3D Biological Cell Structures, and 3D B-DNA / Protein α-Helix Folding.
  - **Exports**: PNG, JPG, SVG, animated GIF, tabular CSV, and H.264 MP4 video (`ffmpeg`).
  - **Hardened Python Sandbox**: AST import/call validation, concurrency semaphore, `RLIMIT_AS` memory limit, `RLIMIT_CPU` timeout, zero file-write limit, and `sys.meta_path` network/system blocker.

## Running Verification Tests

```bash
# Python scientific backend suite (13 tests)
.venv/bin/python -m unittest backend/test_backend.py backend/test_advanced.py -v

# TypeScript logic & curriculum completeness suite
npx --yes tsx --test src/utils/canvasMath.test.ts

# Production build & lint
npm run build
npm run lint
```
