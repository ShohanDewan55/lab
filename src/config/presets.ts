import type { NonSandboxModule, SubtypeConfig } from '../types/lab';

export const MODULE_SUBTYPES: Record<NonSandboxModule, SubtypeConfig[]> = {
  mathematics: [
    {
      id: 'math_2d',
      label: '2D Curves & Calculus',
      description: 'SymPy symbolic differentiation, SciPy quad integration, Brentq roots & critical extrema.',
      supportsAnimation: true,
      supportsFormula: true,
      defaultFormula: 'a * sin(k * x - t) * exp(-0.08 * x^2) + b * cos(0.5 * x)',
      formulaPresets: [
        { label: 'Wave Packet', formula: 'a * sin(k * x - t) * exp(-0.08 * x^2) + b * cos(0.5 * x)' },
        { label: 'Sinc Diffraction', formula: 'a * sin(k * x) / (x + 0.001) + b * cos(t)' },
        { label: 'Damped Harmonic', formula: 'a * exp(-0.15 * abs(x)) * cos(k * x - t)' },
        { label: 'Cubic Oscillator', formula: '0.04 * x^3 - b * x + a * sin(k * x - t)' },
      ],
      sliders: [
        { key: 'a', label: 'Amplitude (a)', min: -3, max: 3, step: 0.1, defaultValue: 1.5 },
        { key: 'b', label: 'Offset / Mix (b)', min: -2, max: 2, step: 0.05, defaultValue: 0.35 },
        { key: 'k', label: 'Frequency (k)', min: 0.2, max: 6, step: 0.1, unit: 'rad/u', defaultValue: 2.0 },
        { key: 'x_max', label: 'Domain Half-Width', min: 3, max: 16, step: 0.5, defaultValue: 8.0 },
      ],
    },
    {
      id: 'math_3d',
      label: '3D Surface Mesh',
      description: 'Vectorized NumPy 3D surfaces z = f(x, y, t) with partial derivatives and volume integral.',
      supportsAnimation: true,
      supportsFormula: true,
      defaultFormula: 'a * sin(k * sqrt(x^2 + y^2) - t) * exp(-0.08 * (x^2 + y^2))',
      formulaPresets: [
        { label: 'Radial Ripple', formula: 'a * sin(k * sqrt(x^2 + y^2) - t) * exp(-0.08 * (x^2 + y^2))' },
        { label: 'Eggcrate Lattice', formula: 'a * sin(k * x * 0.6) * cos(k * y * 0.6) * cos(t * 0.7)' },
        { label: 'Hyperbolic Saddle', formula: '0.12 * a * (x^2 - y^2) + b * sin(k * x - t)' },
        { label: 'Gaussian Peak', formula: 'a * exp(-0.18 * (x^2 + y^2)) * (1 + b * cos(t))' },
      ],
      sliders: [
        { key: 'a', label: 'Vertical Scale (a)', min: 0.2, max: 3.0, step: 0.1, defaultValue: 1.4 },
        { key: 'b', label: 'Modulation (b)', min: -1.5, max: 1.5, step: 0.05, defaultValue: 0.5 },
        { key: 'k', label: 'Spatial Freq (k)', min: 0.5, max: 4.5, step: 0.1, defaultValue: 2.2 },
        { key: 'grid_size', label: 'Mesh Resolution', min: 18, max: 48, step: 2, unit: 'pts', defaultValue: 34 },
      ],
    },
    {
      id: 'taylor_series',
      label: 'Taylor Series Expansion',
      description: 'SymPy symbolic polynomial expansion P_N(x) around x₀ compared against exact f(x).',
      supportsAnimation: true,
      supportsFormula: true,
      defaultFormula: 'a * sin(k * x) * exp(-0.08 * x^2)',
      formulaPresets: [
        { label: 'Gaussian Sine', formula: 'a * sin(k * x) * exp(-0.08 * x^2)' },
        { label: 'Cosine Wave', formula: 'a * cos(k * x - t * 0.5)' },
        { label: 'Exponential Growth', formula: '0.4 * a * exp(0.45 * x) + b' },
        { label: 'Lorentzian Peak', formula: 'a / (1 + k * x^2)' },
      ],
      sliders: [
        { key: 'order', label: 'Taylor Order (N)', min: 1, max: 11, step: 1, defaultValue: 5 },
        { key: 'x0', label: 'Center (x₀)', min: -3.0, max: 3.0, step: 0.2, defaultValue: 0.0 },
        { key: 'a', label: 'Amplitude (a)', min: 0.2, max: 2.5, step: 0.1, defaultValue: 1.2 },
        { key: 'k', label: 'Frequency (k)', min: 0.4, max: 3.0, step: 0.1, defaultValue: 1.4 },
        { key: 'x_max', label: 'Domain Half-Width', min: 2.5, max: 8.0, step: 0.5, defaultValue: 5.0 },
      ],
    },
    {
      id: 'ode_phase',
      label: 'ODE Phase Portrait',
      description: 'Slope vector field and DOP853 phase trajectories with equilibrium & animated state tracer.',
      supportsAnimation: true,
      selects: [
        {
          key: 'ode_system',
          label: 'Dynamical System',
          defaultValue: 'van_der_pol',
          options: [
            { value: 'van_der_pol', label: 'Van der Pol Limit Cycle' },
            { value: 'lotka_volterra', label: 'Lotka-Volterra Predator-Prey' },
            { value: 'damped_pendulum', label: 'Nonlinear Damped Pendulum' },
            { value: 'spiral_node', label: 'Damped Harmonic Spiral' },
          ],
        },
      ],
      sliders: [
        { key: 'mu', label: 'Primary Param (μ / α)', min: 0.1, max: 3.0, step: 0.1, defaultValue: 1.2 },
        { key: 'coupling', label: 'Coupling / Stiffness', min: 0.3, max: 2.5, step: 0.1, defaultValue: 0.8 },
        { key: 'span', label: 'Phase Span', min: 2.5, max: 6.0, step: 0.5, defaultValue: 3.5 },
      ],
    },
    {
      id: 'vector_calculus',
      label: 'Vector Calculus & Integrals',
      description: 'Gradient fields, divergence, curl vorticity, closed line circulation, and 3D surface flux.',
      supportsAnimation: true,
      selects: [
        {
          key: 'vc_mode',
          label: 'Operator / Integral',
          defaultValue: 'gradient',
          options: [
            { value: 'gradient', label: 'Gradient ∇f & Contours' },
            { value: 'divergence', label: 'Divergence ∇·F & Flux' },
            { value: 'curl', label: 'Curl (∇×F) & Circulation' },
            { value: 'surface_integral', label: '3D Surface Integral Flux' },
          ],
        },
      ],
      sliders: [
        { key: 'a', label: 'Field Strength (a)', min: 0.3, max: 2.5, step: 0.1, defaultValue: 1.2 },
        { key: 'k', label: 'Spatial Frequency (k)', min: 0.4, max: 3.0, step: 0.1, defaultValue: 1.2 },
        { key: 'path_radius', label: 'Loop Radius (R)', min: 0.6, max: 3.2, step: 0.1, unit: 'u', defaultValue: 2.0 },
      ],
    },
    {
      id: 'linear_algebra',
      label: 'Linear Algebra & Matrices',
      description: '2D & 3D linear transformations, determinants, eigenvalues, eigenvectors, and SVD.',
      supportsAnimation: true,
      selects: [
        {
          key: 'la_mode',
          label: 'Space Dimension',
          defaultValue: 'transform_2d',
          options: [
            { value: 'transform_2d', label: '2D Matrix & Eigenbasis' },
            { value: 'transform_3d', label: '3D Cube Transformation' },
          ],
        },
      ],
      sliders: [
        { key: 'a11', label: 'Entry a₁₁ (Scale X)', min: -2.0, max: 2.5, step: 0.1, defaultValue: 1.3 },
        { key: 'a12', label: 'Entry a₁₂ (Shear XY)', min: -2.0, max: 2.0, step: 0.1, defaultValue: 0.5 },
        { key: 'a21', label: 'Entry a₂₁ (Shear YX)', min: -2.0, max: 2.0, step: 0.1, defaultValue: -0.2 },
        { key: 'a22', label: 'Entry a₂₂ (Scale Y)', min: -2.0, max: 2.5, step: 0.1, defaultValue: 1.1 },
        { key: 'a33', label: 'Entry a₃₃ (3D Scale Z)', min: 0.3, max: 2.5, step: 0.1, defaultValue: 1.2 },
        { key: 'rot_deg', label: 'Rotation Angle', min: -180, max: 180, step: 5, unit: '°', defaultValue: 0 },
      ],
    },
    {
      id: 'probability_stats',
      label: 'Probability & Statistics',
      description: 'SciPy probability distributions, OLS linear regression, Monte Carlo π, and random walks.',
      supportsAnimation: true,
      selects: [
        {
          key: 'prob_mode',
          label: 'Statistical Model',
          defaultValue: 'distributions',
          options: [
            { value: 'distributions', label: 'PDF / CDF Distributions' },
            { value: 'regression', label: 'OLS Regression & Correlation' },
            { value: 'monte_carlo', label: 'Monte Carlo π Estimation' },
            { value: 'random_walk', label: '2D Random Walk Ensemble' },
          ],
        },
        {
          key: 'dist_name',
          label: 'Distribution Family',
          defaultValue: 'normal',
          options: [
            { value: 'normal', label: 'Normal (Gaussian)' },
            { value: 'exponential', label: 'Exponential' },
            { value: 'gamma', label: 'Gamma' },
            { value: 'student_t', label: 'Student-t' },
            { value: 'poisson', label: 'Poisson PMF' },
          ],
        },
      ],
      sliders: [
        { key: 'mu', label: 'Mean / Slope (μ)', min: -3.0, max: 3.0, step: 0.1, defaultValue: 0.0 },
        { key: 'sigma', label: 'Std Dev / Step (σ)', min: 0.2, max: 3.0, step: 0.1, defaultValue: 1.0 },
        { key: 'noise', label: 'Sample Noise', min: 0.1, max: 2.0, step: 0.05, defaultValue: 0.55 },
        { key: 'n_samples', label: 'Sample Count (N)', min: 50, max: 3000, step: 50, defaultValue: 600 },
      ],
    },
    {
      id: 'complex_math',
      label: 'Complex Plane & Conformal Maps',
      description: 'Phase-colored complex domain visualizations and angle-preserving conformal mappings.',
      supportsAnimation: true,
      selects: [
        {
          key: 'complex_mode',
          label: 'Visualization Mode',
          defaultValue: 'domain_coloring',
          options: [
            { value: 'domain_coloring', label: 'Domain Coloring (Phase + |w|)' },
            { value: 'conformal_map', label: 'Conformal Grid Mapping' },
          ],
        },
        {
          key: 'complex_fn',
          label: 'Complex Function f(z)',
          defaultValue: 'cubic_roots',
          options: [
            { value: 'cubic_roots', label: 'z³ - a' },
            { value: 'pole_dipole', label: '(z² + a) / (z² - a)' },
            { value: 'joukowsky', label: 'Joukowsky ½(z + a²/z)' },
            { value: 'essential_exp', label: 'exp(a / z) Singularity' },
            { value: 'sine_complex', label: 'a · sin(z)' },
            { value: 'mobius', label: 'Möbius (z - 1)/(z + 1)' },
          ],
        },
      ],
      sliders: [
        { key: 'a', label: 'Parameter (a)', min: 0.3, max: 2.5, step: 0.1, defaultValue: 1.0 },
        { key: 'span', label: 'Complex Plane Span', min: 1.2, max: 4.0, step: 0.2, defaultValue: 2.4 },
      ],
    },
    {
      id: 'geometry',
      label: 'Conic Sections & 3D Geometry',
      description: 'Polar conic curves across eccentricity e ∈ [0, 2.4] and interactive 3D Platonic solids.',
      supportsAnimation: true,
      selects: [
        {
          key: 'geo_mode',
          label: 'Geometry Mode',
          defaultValue: 'conic_sections',
          options: [
            { value: 'conic_sections', label: 'Conic Sections (2D)' },
            { value: 'geometry_3d', label: '3D Platonic Solids' },
          ],
        },
        {
          key: 'solid_type',
          label: '3D Polyhedron',
          defaultValue: 'icosahedron',
          options: [
            { value: 'icosahedron', label: 'Icosahedron (20 faces)' },
            { value: 'octahedron', label: 'Octahedron (8 faces)' },
            { value: 'cube', label: 'Hexahedron / Cube' },
            { value: 'tetrahedron', label: 'Tetrahedron (4 faces)' },
          ],
        },
      ],
      sliders: [
        { key: 'eccentricity', label: 'Eccentricity (e)', min: 0.0, max: 2.4, step: 0.05, defaultValue: 0.65 },
        { key: 'a', label: 'Scale / Latus Rectum', min: 0.6, max: 3.0, step: 0.1, defaultValue: 1.6 },
        { key: 'rot_deg', label: 'Orientation', min: -180, max: 180, step: 5, unit: '°', defaultValue: 0 },
      ],
    },
    {
      id: 'number_theory',
      label: 'Number Theory & Primes',
      description: 'Ulam prime spiral, Prime Number Theorem π(x) ~ x/ln(x), and Golden Ratio phyllotaxis.',
      supportsAnimation: true,
      selects: [
        {
          key: 'nt_mode',
          label: 'Pattern / Theorem',
          defaultValue: 'ulam_spiral',
          options: [
            { value: 'ulam_spiral', label: 'Ulam Prime Spiral' },
            { value: 'prime_gaps', label: 'Prime Counting π(x) & Gaps' },
            { value: 'fibonacci_golden', label: 'Fibonacci & Golden Spiral' },
          ],
        },
      ],
      sliders: [
        { key: 'grid_n', label: 'Matrix / Sample Order', min: 15, max: 85, step: 2, defaultValue: 45 },
      ],
    },
  ],
  physics: [
    {
      id: 'double_pendulum',
      label: 'Double Pendulum (Twin Chaos)',
      description: '8th-order DOP853 solver comparing two pendulums offset by 0.01° to reveal the butterfly effect.',
      supportsAnimation: true,
      sliders: [
        { key: 'angle1', label: 'Initial θ₁', min: 20, max: 175, step: 5, unit: '°', defaultValue: 125 },
        { key: 'angle2', label: 'Initial θ₂', min: -175, max: 175, step: 5, unit: '°', defaultValue: -40 },
        { key: 'mass1', label: 'Upper Mass (m₁)', min: 0.5, max: 4.0, step: 0.1, unit: 'kg', defaultValue: 1.5 },
        { key: 'mass2', label: 'Lower Mass (m₂)', min: 0.5, max: 4.0, step: 0.1, unit: 'kg', defaultValue: 1.2 },
        { key: 'length1', label: 'Rod 1 Length', min: 0.6, max: 2.4, step: 0.1, unit: 'm', defaultValue: 1.5 },
        { key: 'length2', label: 'Rod 2 Length', min: 0.6, max: 2.4, step: 0.1, unit: 'm', defaultValue: 1.3 },
        { key: 'gravity', label: 'Gravity (g)', min: 1.6, max: 20.0, step: 0.2, unit: 'm/s²', defaultValue: 9.8 },
        { key: 'damping', label: 'Damping', min: 0.0, max: 0.15, step: 0.005, defaultValue: 0.0 },
      ],
    },
    {
      id: 'gravity',
      label: 'N-Body Orbital Gravity',
      description: '8-substep symplectic Velocity-Verlet orbital solver with virial & energy drift tracking.',
      supportsAnimation: true,
      selects: [
        {
          key: 'orbital_preset',
          label: 'Orbital Configuration',
          defaultValue: 'chaotic_nbody',
          options: [
            { value: 'chaotic_nbody', label: 'Custom N-Body Disk' },
            { value: 'solar_inner', label: 'Inner Solar System (Kepler)' },
            { value: 'binary_star', label: 'Circumbinary Twin Stars' },
          ],
        },
      ],
      sliders: [
        { key: 'bodies', label: 'Orbital Bodies', min: 3, max: 8, step: 1, defaultValue: 5 },
        { key: 'gravity_g', label: 'Gravitational G', min: 0.3, max: 3.0, step: 0.1, defaultValue: 1.2 },
        { key: 'central_mass', label: 'Star Mass', min: 6.0, max: 35.0, step: 1.0, unit: 'M☉', defaultValue: 18.0 },
        { key: 'softening', label: 'Softening Radius', min: 0.05, max: 0.6, step: 0.05, defaultValue: 0.18 },
      ],
    },
    {
      id: 'particles',
      label: 'Elastic Charged Chamber',
      description: 'Coulomb interaction, Lorentz B-field, vortex swirl, and momentum-conserving 2D elastic collisions.',
      supportsAnimation: true,
      sliders: [
        { key: 'particle_count', label: 'Particle Count', min: 30, max: 160, step: 10, defaultValue: 80 },
        { key: 'temperature', label: 'Thermal Speed', min: 0.4, max: 4.0, step: 0.1, defaultValue: 1.8 },
        { key: 'b_field', label: 'Magnetic B-Field', min: -2.0, max: 2.0, step: 0.1, unit: 'T', defaultValue: 0.6 },
        { key: 'vortex', label: 'Vortex Field', min: -2.5, max: 2.5, step: 0.1, defaultValue: 0.8 },
        { key: 'interaction', label: 'Coulomb Coupling', min: 0.0, max: 1.5, step: 0.05, defaultValue: 0.45 },
        { key: 'gravity', label: 'Chamber Gravity', min: 0.0, max: 2.0, step: 0.1, defaultValue: 0.4 },
      ],
    },
    {
      id: 'em_field',
      label: 'Electromagnetism & Lorentz',
      description: 'Electrostatic E(x, y) vector field paired with symplectic Boris-pusher cyclotron probe trajectories.',
      supportsAnimation: true,
      selects: [
        {
          key: 'em_config',
          label: 'Charge Geometry',
          defaultValue: 'dipole',
          options: [
            { value: 'dipole', label: 'Electric Dipole (+q / -q)' },
            { value: 'quadrupole', label: 'Quadrupole Trap' },
            { value: 'capacitor_gap', label: 'Parallel Plate Capacitor' },
            { value: 'cyclotron_trap', label: 'Central Cyclotron Trap' },
          ],
        },
      ],
      sliders: [
        { key: 'charge_strength', label: 'Source Charge |q|', min: 0.5, max: 5.0, step: 0.1, unit: 'μC', defaultValue: 2.2 },
        { key: 'b_field', label: 'Magnetic Field Bz', min: -2.5, max: 2.5, step: 0.1, unit: 'T', defaultValue: 0.8 },
      ],
    },
    {
      id: 'lorenz',
      label: 'Lorenz 3D Attractor',
      description: '3D chaotic atmospheric convection system integrated with 8th-order SciPy DOP853.',
      supportsAnimation: true,
      sliders: [
        { key: 'sigma', label: 'Prandtl (σ)', min: 2.0, max: 20.0, step: 0.5, defaultValue: 10.0 },
        { key: 'rho', label: 'Rayleigh (ρ)', min: 10.0, max: 45.0, step: 0.5, defaultValue: 28.0 },
        { key: 'beta', label: 'Geometric (β)', min: 0.5, max: 6.0, step: 0.1, defaultValue: 2.7 },
      ],
    },
    {
      id: 'optics',
      label: 'Geometrical & Wave Optics',
      description: "Snell's Law refraction & total internal reflection, thin-lens ray tracing, prism dispersion, and slit diffraction.",
      supportsAnimation: false,
      selects: [
        {
          key: 'optics_mode',
          label: 'Optics Experiment',
          defaultValue: 'refraction',
          options: [
            { value: 'refraction', label: "Snell's Law & TIR" },
            { value: 'thin_lens', label: 'Thin Lens Ray Tracing' },
            { value: 'prism', label: 'Prism Spectral Dispersion' },
            { value: 'diffraction', label: 'Double-Slit Diffraction' },
          ],
        },
      ],
      sliders: [
        { key: 'n1', label: 'Index n₁', min: 1.0, max: 2.4, step: 0.05, defaultValue: 1.0 },
        { key: 'n2', label: 'Index n₂ / Prism', min: 1.0, max: 2.5, step: 0.05, defaultValue: 1.52 },
        { key: 'angle_deg', label: 'Incident Angle θ₁', min: 5, max: 85, step: 1, unit: '°', defaultValue: 42 },
        { key: 'prism_angle', label: 'Prism Apex Angle (α)', min: 30, max: 75, step: 1, unit: '°', defaultValue: 60 },
        { key: 'focal_length', label: 'Lens Focal Length (f)', min: -4.0, max: 4.5, step: 0.2, unit: 'm', defaultValue: 2.0 },
        { key: 'object_dist', label: 'Object Distance (d₀)', min: 0.8, max: 7.5, step: 0.2, unit: 'm', defaultValue: 3.4 },
        { key: 'slit_width', label: 'Slit Width (a)', min: 0.1, max: 1.2, step: 0.05, unit: 'mm', defaultValue: 0.35 },
        { key: 'slit_sep', label: 'Slit Separation (d)', min: 0.4, max: 3.0, step: 0.1, unit: 'mm', defaultValue: 1.2 },
        { key: 'wavelength', label: 'Wavelength (λ)', min: 0.38, max: 0.75, step: 0.01, unit: 'μm', defaultValue: 0.55 },
      ],
    },
    {
      id: 'fluid_dynamics',
      label: '2D Fluid Vortex Dynamics',
      description: 'Incompressible Navier-Stokes vorticity-streamfunction solver with FFT Poisson and tracer advection.',
      supportsAnimation: true,
      selects: [
        {
          key: 'fluid_preset',
          label: 'Flow Instability',
          defaultValue: 'kelvin_helmholtz',
          options: [
            { value: 'kelvin_helmholtz', label: 'Kelvin-Helmholtz Shear' },
            { value: 'dipole_vortex', label: 'Co-Rotating Vortex Merger' },
          ],
        },
      ],
      sliders: [
        { key: 'jet_speed', label: 'Flow Shear Speed', min: 0.4, max: 3.2, step: 0.1, unit: 'm/s', defaultValue: 1.8 },
        { key: 'viscosity', label: 'Viscosity (ν)', min: 0.002, max: 0.06, step: 0.002, defaultValue: 0.012 },
      ],
    },
    {
      id: 'thermodynamics',
      label: 'Thermodynamics & Heat Transfer',
      description: '1D analytical Fourier & 2D explicit finite-difference Heat Equation diffusion with cross-sections.',
      supportsAnimation: true,
      selects: [
        {
          key: 'thermo_mode',
          label: 'Heat Geometry',
          defaultValue: 'heat_2d',
          options: [
            { value: 'heat_2d', label: '2D Thermal Plate PDE' },
            { value: 'heat_1d', label: '1D Rod Fourier Diffusion' },
          ],
        },
      ],
      sliders: [
        { key: 'alpha', label: 'Thermal Diffusivity (α)', min: 0.04, max: 0.7, step: 0.02, defaultValue: 0.18 },
        { key: 't_left', label: 'Left Boundary Temp', min: 0, max: 150, step: 5, unit: '°C', defaultValue: 100 },
        { key: 't_right', label: 'Right Boundary Temp', min: 0, max: 150, step: 5, unit: '°C', defaultValue: 20 },
      ],
    },
    {
      id: 'electric_circuits',
      label: 'Electric Circuits (RC & RLC)',
      description: 'SciPy DOP853 RLC transient response, RC exponential charging, and AC resonance sweep.',
      supportsAnimation: false,
      selects: [
        {
          key: 'circuit_mode',
          label: 'Circuit Topology',
          defaultValue: 'rlc_transient',
          options: [
            { value: 'rlc_transient', label: 'Series RLC Step Transient' },
            { value: 'rc_transient', label: 'RC Charging Transient' },
            { value: 'rlc_ac', label: 'AC RLC Resonance Sweep' },
          ],
        },
      ],
      sliders: [
        { key: 'resistance', label: 'Resistance (R)', min: 1, max: 150, step: 1, unit: 'Ω', defaultValue: 18 },
        { key: 'inductance_mh', label: 'Inductance (L)', min: 5, max: 200, step: 5, unit: 'mH', defaultValue: 45 },
        { key: 'capacitance_uf', label: 'Capacitance (C)', min: 5, max: 400, step: 5, unit: 'μF', defaultValue: 60 },
        { key: 'voltage', label: 'Source Voltage (Vs)', min: 1, max: 24, step: 1, unit: 'V', defaultValue: 12 },
      ],
    },
    {
      id: 'relativity',
      label: 'Special Relativity & Spacetime',
      description: 'Minkowski spacetime diagram, Lorentz-boosted axes, light cones, time dilation & length contraction.',
      supportsAnimation: true,
      sliders: [
        { key: 'beta', label: 'Velocity Ratio (β = v/c)', min: -0.92, max: 0.92, step: 0.02, unit: 'c', defaultValue: 0.6 },
        { key: 'proper_time', label: 'Proper Time (τ)', min: 0.5, max: 3.5, step: 0.1, unit: 's', defaultValue: 2.0 },
        { key: 'rest_length', label: 'Rest Length (L₀)', min: 0.5, max: 3.5, step: 0.1, unit: 'm', defaultValue: 2.0 },
      ],
    },
    {
      id: 'sound_waves',
      label: 'Sound Waves, Doppler & Resonance',
      description: 'Moving acoustic wavefronts with supersonic Mach cone and open/closed pipe standing harmonics.',
      supportsAnimation: true,
      selects: [
        {
          key: 'sound_mode',
          label: 'Acoustics Mode',
          defaultValue: 'doppler',
          options: [
            { value: 'doppler', label: 'Doppler Shift & Mach Cone' },
            { value: 'resonance', label: 'Pipe Harmonic Standing Waves' },
          ],
        },
        {
          key: 'pipe_type',
          label: 'Resonator Ends',
          defaultValue: 'open_open',
          options: [
            { value: 'open_open', label: 'Open-Open Pipe' },
            { value: 'open_closed', label: 'Open-Closed Pipe' },
          ],
        },
      ],
      sliders: [
        { key: 'mach', label: 'Source Mach (v/c)', min: 0.0, max: 1.75, step: 0.05, unit: 'M', defaultValue: 0.75 },
        { key: 'emit_freq', label: 'Emitted Frequency', min: 150, max: 900, step: 10, unit: 'Hz', defaultValue: 440 },
        { key: 'harmonic', label: 'Harmonic Mode (n)', min: 1, max: 7, step: 1, defaultValue: 3 },
        { key: 'pipe_length', label: 'Pipe Length (L)', min: 0.3, max: 2.5, step: 0.1, unit: 'm', defaultValue: 1.0 },
      ],
    },
  ],
  waves: [
    {
      id: 'interference_2d',
      label: '2D Interference & Doppler',
      description: 'Coherent two-source wave interference across a 2D spatial lattice with optional Doppler drift.',
      supportsAnimation: true,
      sliders: [
        { key: 'frequency', label: 'Wave Frequency', min: 0.6, max: 5.0, step: 0.1, unit: 'Hz', defaultValue: 2.2 },
        { key: 'amplitude', label: 'Amplitude', min: 0.2, max: 2.5, step: 0.1, defaultValue: 1.0 },
        { key: 'slit_separation', label: 'Source Separation', min: 0.6, max: 6.0, step: 0.1, unit: 'm', defaultValue: 2.6 },
        { key: 'source_speed', label: 'Doppler Drift Speed', min: 0.0, max: 1.5, step: 0.1, defaultValue: 0.0 },
        { key: 'damping', label: 'Attenuation', min: 0.0, max: 0.35, step: 0.01, defaultValue: 0.08 },
      ],
    },
    {
      id: 'quantum_packet',
      label: '2D Schrödinger PDE (SSFM)',
      description: 'True Split-Step Fourier Method integrating i∂ψ/∂t = (-½∇² + V)ψ in a harmonic trap.',
      supportsAnimation: true,
      sliders: [
        { key: 'frequency', label: 'Trap Frequency (ω)', min: 0.6, max: 4.5, step: 0.1, defaultValue: 2.0 },
        { key: 'amplitude', label: 'Render Gain', min: 0.4, max: 2.5, step: 0.1, defaultValue: 1.2 },
      ],
    },
    {
      id: 'quantum_tunneling',
      label: '1D Quantum Tunneling (SSFM)',
      description: 'Real Split-Step Fourier quantum wavepacket scattering & tunneling through a potential barrier.',
      supportsAnimation: true,
      sliders: [
        { key: 'k0', label: 'Momentum (k₀)', min: 1.5, max: 5.5, step: 0.1, defaultValue: 3.2 },
        { key: 'barrier_height', label: 'Barrier Height (V₀)', min: 1.0, max: 12.0, step: 0.5, defaultValue: 5.5 },
        { key: 'barrier_width', label: 'Barrier Width', min: 0.4, max: 2.6, step: 0.1, defaultValue: 1.2 },
      ],
    },
    {
      id: 'fourier_1d',
      label: '1D Fourier & FFT Spectrum',
      description: 'Harmonic wave synthesis paired with live SciPy rfft frequency decomposition.',
      supportsAnimation: true,
      sliders: [
        { key: 'harmonics', label: 'Odd Harmonics (N)', min: 1, max: 15, step: 1, defaultValue: 5 },
        { key: 'frequency', label: 'Phase Speed', min: 0.4, max: 5.0, step: 0.1, unit: 'rad/s', defaultValue: 2.0 },
        { key: 'amplitude', label: 'Fundamental Amp', min: 0.3, max: 2.5, step: 0.1, defaultValue: 1.2 },
      ],
    },
  ],
  fractals: [
    {
      id: 'mandelbrot',
      label: 'Mandelbrot Set',
      description: 'Smooth escape-time complex plane visualization. Click canvas to zoom in, Shift+click to zoom out.',
      supportsAnimation: false,
      sliders: [
        { key: 'zoom', label: 'Zoom Factor', min: 0.5, max: 120.0, step: 0.5, unit: '×', defaultValue: 1.0 },
        { key: 'center_x', label: 'Center Re(c)', min: -2.0, max: 1.0, step: 0.02, defaultValue: -0.5 },
        { key: 'center_y', label: 'Center Im(c)', min: -1.4, max: 1.4, step: 0.02, defaultValue: 0.0 },
        { key: 'max_iter', label: 'Max Iterations', min: 25, max: 220, step: 5, defaultValue: 80 },
      ],
      selects: [
        {
          key: 'colormap',
          label: 'Color Ramp',
          defaultValue: 'inferno',
          options: [
            { value: 'inferno', label: 'Inferno' },
            { value: 'viridis', label: 'Viridis' },
            { value: 'plasma', label: 'Plasma' },
            { value: 'magma', label: 'Magma' },
            { value: 'twilight', label: 'Twilight' },
          ],
        },
      ],
    },
    {
      id: 'julia',
      label: 'Julia Set',
      description: 'Explore connected and Cantor dust Julia sets by tuning complex seed c = Re + i·Im.',
      supportsAnimation: false,
      sliders: [
        { key: 'julia_re', label: 'Seed Re(c)', min: -1.2, max: 0.8, step: 0.01, defaultValue: -0.7269 },
        { key: 'julia_im', label: 'Seed Im(c)', min: -0.9, max: 0.9, step: 0.01, defaultValue: 0.1889 },
        { key: 'zoom', label: 'Zoom Factor', min: 0.5, max: 60.0, step: 0.5, unit: '×', defaultValue: 1.0 },
        { key: 'max_iter', label: 'Max Iterations', min: 25, max: 220, step: 5, defaultValue: 85 },
      ],
      selects: [
        {
          key: 'colormap',
          label: 'Color Ramp',
          defaultValue: 'plasma',
          options: [
            { value: 'plasma', label: 'Plasma' },
            { value: 'inferno', label: 'Inferno' },
            { value: 'viridis', label: 'Viridis' },
            { value: 'magma', label: 'Magma' },
          ],
        },
      ],
    },
    {
      id: 'burning_ship',
      label: 'Burning Ship',
      description: 'Non-analytic absolute-value complex fractal.',
      supportsAnimation: false,
      sliders: [
        { key: 'zoom', label: 'Zoom Factor', min: 0.5, max: 80.0, step: 0.5, unit: '×', defaultValue: 1.0 },
        { key: 'center_x', label: 'Center Re(c)', min: -2.0, max: 1.0, step: 0.02, defaultValue: -0.45 },
        { key: 'center_y', label: 'Center Im(c)', min: -1.4, max: 1.4, step: 0.02, defaultValue: -0.5 },
        { key: 'max_iter', label: 'Max Iterations', min: 25, max: 200, step: 5, defaultValue: 75 },
      ],
      selects: [
        {
          key: 'colormap',
          label: 'Color Ramp',
          defaultValue: 'magma',
          options: [
            { value: 'magma', label: 'Magma' },
            { value: 'inferno', label: 'Inferno' },
            { value: 'viridis', label: 'Viridis' },
          ],
        },
      ],
    },
    {
      id: 'newton',
      label: 'Newton Fractal (z³ - 1)',
      description: 'Complex root convergence basins for f(z) = z³ - 1 under Newton-Raphson iteration.',
      supportsAnimation: false,
      sliders: [
        { key: 'zoom', label: 'Zoom Factor', min: 0.5, max: 40.0, step: 0.5, unit: '×', defaultValue: 1.0 },
        { key: 'center_x', label: 'Center Re(z)', min: -1.5, max: 1.5, step: 0.02, defaultValue: 0.0 },
        { key: 'center_y', label: 'Center Im(z)', min: -1.5, max: 1.5, step: 0.02, defaultValue: 0.0 },
        { key: 'max_iter', label: 'Max Iterations', min: 15, max: 90, step: 5, defaultValue: 40 },
      ],
    },
  ],
  chemistry: [
    {
      id: 'molecule',
      label: '3D Molecular Normal Modes',
      description: '3D covalent structures with spectroscopic normal-mode vibrations & partial charges.',
      supportsAnimation: true,
      selects: [
        {
          key: 'molecule',
          label: 'Molecule Structure',
          defaultValue: 'benzene',
          options: [
            { value: 'benzene', label: 'Benzene (C₆H₆)' },
            { value: 'water', label: 'Water (H₂O)' },
            { value: 'methane', label: 'Methane (CH₄)' },
            { value: 'ethanol', label: 'Ethanol (C₂H₅OH)' },
            { value: 'ammonia', label: 'Ammonia (NH₃)' },
            { value: 'co2', label: 'Carbon Dioxide (CO₂)' },
          ],
        },
        {
          key: 'vib_mode',
          label: 'Vibrational Normal Mode',
          defaultValue: 'symmetric',
          options: [
            { value: 'symmetric', label: 'Symmetric Stretch' },
            { value: 'antisymmetric', label: 'Antisymmetric Stretch' },
            { value: 'bending', label: 'Bending / Out-of-Plane' },
          ],
        },
      ],
      sliders: [
        { key: 'temperature', label: 'Temperature', min: 50, max: 900, step: 25, unit: 'K', defaultValue: 300 },
        { key: 'vib_amplitude', label: 'Vibration Scale', min: 0.0, max: 2.5, step: 0.1, defaultValue: 1.0 },
      ],
    },
    {
      id: 'orbital',
      label: 'Quantum Atomic Orbitals',
      description: 'Hydrogen wavefunction |ψ(n,l,m)|² sampled via SciPy spherical harmonics & Laguerre polynomials.',
      supportsAnimation: true,
      sliders: [
        { key: 'orbital_n', label: 'Principal (n)', min: 1, max: 5, step: 1, defaultValue: 3 },
        { key: 'orbital_l', label: 'Azimuthal (l)', min: 0, max: 4, step: 1, defaultValue: 2 },
        { key: 'orbital_m', label: 'Magnetic (m)', min: -4, max: 4, step: 1, defaultValue: 0 },
        { key: 'samples', label: 'Electron Samples', min: 200, max: 700, step: 50, defaultValue: 480 },
      ],
    },
    {
      id: 'kinetics',
      label: 'Gas Kinetics & Arrhenius',
      description: 'Maxwell-Boltzmann speed distribution paired with SciPy-integrated Arrhenius reactive fraction.',
      supportsAnimation: false,
      sliders: [
        { key: 'temperature', label: 'Temperature (T)', min: 100, max: 1400, step: 20, unit: 'K', defaultValue: 320 },
        { key: 'molar_mass_g', label: 'Molar Mass (M)', min: 2, max: 120, step: 2, unit: 'g/mol', defaultValue: 28 },
        { key: 'activation_ea', label: 'Activation Energy (Ea)', min: 2, max: 45, step: 1, unit: 'kJ/mol', defaultValue: 10 },
      ],
    },
    {
      id: 'periodic_table',
      label: 'Interactive Periodic Table & Aufbau',
      description: 'All 118 IUPAC elements with electron configuration, Bohr shell rings, and Hund orbital filling.',
      supportsAnimation: false,
      sliders: [
        { key: 'atomic_number', label: 'Atomic Number (Z)', min: 1, max: 118, step: 1, defaultValue: 26 },
      ],
    },
    {
      id: 'reaction_stoichiometry',
      label: 'Reaction Balancer & Stoichiometry',
      description: 'SymPy matrix nullspace equation balancing, limiting reagent identification, and ODE rate curves.',
      supportsAnimation: false,
      supportsEquationBalance: true,
      selects: [
        {
          key: 'equation',
          label: 'Reaction Preset',
          defaultValue: 'C3H8 + O2 -> CO2 + H2O',
          options: [
            { value: 'C3H8 + O2 -> CO2 + H2O', label: 'Propane Combustion' },
            { value: 'Fe + O2 -> Fe2O3', label: 'Iron Oxidation' },
            { value: 'N2 + H2 -> NH3', label: 'Haber Ammonia Synthesis' },
            { value: 'CO2 + H2O -> C6H12O6 + O2', label: 'Photosynthesis' },
            { value: 'KMnO4 + HCl -> KCl + MnCl2 + Cl2 + H2O', label: 'Permanganate Redox' },
          ],
        },
      ],
      sliders: [
        { key: 'moles_a', label: 'Initial Reactant A', min: 0.5, max: 10.0, step: 0.5, unit: 'mol', defaultValue: 2.0 },
        { key: 'moles_b', label: 'Initial Reactant B', min: 0.5, max: 15.0, step: 0.5, unit: 'mol', defaultValue: 6.0 },
        { key: 'rate_k', label: 'Rate Constant (k)', min: 0.1, max: 1.5, step: 0.05, unit: '1/s', defaultValue: 0.45 },
      ],
    },
    {
      id: 'acid_base_ph',
      label: 'Acid-Base & pH Titration',
      description: 'Exact charge-balance titration curve pH(V), buffer zone pKa inflection, and dpH/dV derivative.',
      supportsAnimation: false,
      sliders: [
        { key: 'acid_conc', label: 'Acid Molarity [HA]', min: 0.05, max: 0.4, step: 0.01, unit: 'M', defaultValue: 0.1 },
        { key: 'acid_vol', label: 'Acid Volume', min: 10, max: 50, step: 5, unit: 'mL', defaultValue: 25 },
        { key: 'base_conc', label: 'Titrant Molarity [OH⁻]', min: 0.05, max: 0.4, step: 0.01, unit: 'M', defaultValue: 0.1 },
        { key: 'pka', label: 'Acid pKa', min: 0.0, max: 10.0, step: 0.2, defaultValue: 4.76 },
      ],
    },
    {
      id: 'cell_3d',
      label: '3D Biological Cell Structure',
      description: 'Interactive 3D eukaryotic animal, plant, and prokaryotic cells with organelle inspection & SA/V ratio.',
      supportsAnimation: true,
      selects: [
        {
          key: 'cell_type',
          label: 'Cell Classification',
          defaultValue: 'eukaryote_animal',
          options: [
            { value: 'eukaryote_animal', label: 'Eukaryotic Animal Cell' },
            { value: 'eukaryote_plant', label: 'Eukaryotic Plant Cell' },
            { value: 'prokaryote', label: 'Prokaryotic Bacterial Cell' },
          ],
        },
      ],
      sliders: [
        { key: 'cell_scale', label: 'Cell Size Scale', min: 0.7, max: 1.5, step: 0.05, unit: '×', defaultValue: 1.0 },
      ],
    },
    {
      id: 'dna_protein_3d',
      label: '3D DNA & Protein Folding',
      description: 'B-DNA double helix base pairing & α-helix polypeptide backbone with hydrogen-bond geometry.',
      supportsAnimation: true,
      selects: [
        {
          key: 'bio_mode',
          label: 'Macromolecule',
          defaultValue: 'dna_helix',
          options: [
            { value: 'dna_helix', label: 'B-DNA Double Helix' },
            { value: 'protein_helix', label: 'Protein α-Helix Backbone' },
          ],
        },
      ],
      sliders: [
        { key: 'base_pairs', label: 'Units / Base Pairs', min: 8, max: 32, step: 1, defaultValue: 18 },
        { key: 'twist_deg', label: 'Helical Twist / Unit', min: 24.0, max: 46.0, step: 0.5, unit: '°', defaultValue: 34.3 },
      ],
    },
  ],
};

export const ALL_SUBTYPES: { module: NonSandboxModule; subtype: SubtypeConfig }[] = (
  Object.entries(MODULE_SUBTYPES) as [NonSandboxModule, SubtypeConfig[]][]
).flatMap(([module, list]) => list.map((subtype) => ({ module, subtype })));

export const SANDBOX_TEMPLATES: { id: string; label: string; code: string }[] = [
  {
    id: 'scipy_bessel',
    label: 'Bessel & FFT Spectrum',
    code: `import numpy as np
import scipy.special as sp
import matplotlib.pyplot as plt

x = np.linspace(0, 18, 400)
for order in [0, 1, 2]:
    plt.plot(x, sp.jv(order, x), label=f"J_{order}(x)")

plt.title("Bessel Functions of the First Kind (SciPy)")
plt.xlabel("x")
plt.ylabel("J_n(x)")
plt.grid(True, alpha=0.3)
plt.legend()
print("First zero of J0:", round(float(sp.jn_zeros(0, 1)[0]), 6))`,
  },
  {
    id: 'sympy_calculus',
    label: 'SymPy Symbolic Calculus',
    code: `import sympy as sp
import numpy as np
import matplotlib.pyplot as plt

x = sp.Symbol('x')
f = sp.exp(-0.2 * x**2) * sp.sin(3 * x)
df = sp.diff(f, x)
print("f(x)  =", f)
print("f'(x) =", sp.simplify(df))

fn = sp.lambdify(x, f, 'numpy')
dfn = sp.lambdify(x, df, 'numpy')
xs = np.linspace(-5, 5, 300)
plt.plot(xs, fn(xs), label="f(x)", color="#38BDF8")
plt.plot(xs, dfn(xs), label="f'(x)", linestyle="--", color="#F59E0B")
plt.title("SymPy Symbolic Derivative Evaluation")
plt.grid(True, alpha=0.3)
plt.legend()`,
  },
  {
    id: 'lorenz_ode',
    label: 'SciPy Lorenz Phase Portrait',
    code: `import numpy as np
from scipy.integrate import solve_ivp
import matplotlib.pyplot as plt

def lorenz(t, s):
    x, y, z = s
    return [10*(y - x), x*(28 - z) - y, x*y - (8/3)*z]

sol = solve_ivp(lorenz, (0, 22), [1.0, 1.0, 1.0], max_step=0.02)
plt.plot(sol.y[0], sol.y[2], color="#22D3EE", linewidth=0.9)
plt.title("Lorenz Attractor X-Z Phase Projection")
plt.xlabel("X")
plt.ylabel("Z")
plt.grid(True, alpha=0.3)
print("Integrated points:", sol.y.shape[1])`,
  },
  {
    id: 'security_test',
    label: 'Sandbox Security Guard Test',
    code: `# Attempting restricted OS/network access is blocked by AST & runtime limits
import socket
print(socket.gethostname())`,
  },
];

export function buildDefaultParams(config: SubtypeConfig): Record<string, number | string> {
  const out: Record<string, number | string> = {};
  if (config.defaultFormula) {
    out.formula = config.defaultFormula;
  }
  if (config.id === 'math_2d') {
    out.resolution = 240;
  }
  for (const s of config.sliders) {
    out[s.key] = s.defaultValue;
  }
  if (config.selects) {
    for (const sel of config.selects) {
      out[sel.key] = sel.defaultValue;
    }
  }
  return out;
}
