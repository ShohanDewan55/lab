import type { LearningContent } from '../types/lab';

export const LEARNING_LIBRARY: Record<string, LearningContent> = {
  math_2d: {
    title: '2D Calculus, Derivatives & Root Finding',
    summary:
      'Explores smooth single-variable functions f(x), their instantaneous rate of change f\'(x), definite integrals via adaptive quadrature, and root locations using Brent\'s root-finding algorithm.',
    equations: ["f'(x) = \\lim_{h \\to 0} \\frac{f(x+h)-f(x)}{h}", '\\int_a^b f(x)\\,dx'],
    derivationSteps: [
      'Parse the symbolic expression into an abstract syntax tree using SymPy.',
      'Differentiate symbolically to obtain exact f\'(x) and find sign-change brackets.',
      'Refine roots to machine precision using scipy.optimize.brentq and integrate with QUADPACK.',
    ],
    variables: [
      { symbol: 'a', meaning: 'Vertical amplitude scaling factor', unit: 'units' },
      { symbol: 'k', meaning: 'Spatial wavenumber / angular frequency', unit: 'rad/u' },
      { symbol: 'x', meaning: 'Independent spatial coordinate', unit: 'units' },
    ],
    experiments: [
      {
        label: 'High-Frequency Wave Packet',
        description: 'Increase k to 4.5 rad/u to observe denser zero crossings and steeper derivatives.',
        params: { a: 2.0, k: 4.5, b: 0.1 },
      },
      {
        label: 'Inverted Envelope',
        description: 'Set negative amplitude a = -2.2 to flip extrema from maxima to minima.',
        params: { a: -2.2, k: 2.0, b: 0.0 },
      },
    ],
    applications: ['Signal envelope demodulation', 'Beam deflection extrema analysis', 'Control gain tuning'],
    quiz: {
      question: 'At every local maximum or minimum of a smooth differentiable function f(x), what must f\'(x) equal?',
      options: ['Zero (f\'(x) = 0)', 'Infinity', 'f(x) itself', 'One'],
      correctIndex: 0,
      explanation: 'By Fermat\'s theorem on stationary points, the tangent slope vanishes at smooth interior extrema.',
    },
  },
  math_3d: {
    title: 'Multivariable Surfaces & Partial Derivatives',
    summary:
      'Visualizes scalar fields z = f(x, y, t) over a 2D domain as an interactive 3D WebGL surface, revealing saddle points, peaks, and volume integrals.',
    equations: ['\\nabla f = \\left(\\frac{\\partial f}{\\partial x},\\, \\frac{\\partial f}{\\partial y}\\right)', 'V = \\iint_D f(x,y)\\,dA'],
    derivationSteps: [
      'Hold y constant and differentiate with respect to x to compute ∂f/∂x.',
      'Evaluate z(x, y) across a uniform Cartesian meshgrid using vectorized NumPy operations.',
      'Compute surface extrema and approximate the double integral via trapezoidal quadrature.',
    ],
    variables: [
      { symbol: 'z', meaning: 'Surface elevation at (x, y)', unit: 'units' },
      { symbol: 'k', meaning: 'Radial / lattice wave frequency', unit: 'rad/u' },
    ],
    experiments: [
      { label: 'High-Resolution Ripple', description: 'Sharpen mesh to 44 pts with faster frequency.', params: { k: 3.4, grid_size: 44, a: 1.8 } },
    ],
    applications: ['Potential energy landscapes', 'Acoustic membrane modes', 'Terrain topography'],
    quiz: {
      question: 'A point where ∂f/∂x = 0 and ∂f/∂y = 0 that curves upward along x and downward along y is called:',
      options: ['Global minimum', 'Saddle point', 'Inflection line', 'Pole'],
      correctIndex: 1,
      explanation: 'Opposite principal curvatures at a stationary point define a hyperbolic saddle.',
    },
  },
  taylor_series: {
    title: 'Taylor & Maclaurin Polynomial Approximations',
    summary:
      'Approximates smooth functions locally around x₀ using matching derivatives up to order N, illustrating convergence radius and truncation error.',
    equations: ['P_N(x) = \\sum_{n=0}^{N} \\frac{f^{(n)}(x_0)}{n!}(x - x_0)^n'],
    derivationSteps: [
      'Compute successive symbolic derivatives f^(n)(x) evaluated at the expansion center x₀.',
      'Divide each derivative by n! so P_N^(n)(x₀) matches f^(n)(x₀) identically.',
      'Measure the maximum residual |f(x) - P_N(x)| across the domain.',
    ],
    variables: [
      { symbol: 'N', meaning: 'Polynomial truncation order', unit: 'integer' },
      { symbol: 'x₀', meaning: 'Expansion center coordinate', unit: 'units' },
    ],
    experiments: [
      { label: 'Order 9 High Accuracy', description: 'Raise N to 9 to extend accurate overlap across [-3, 3].', params: { order: 9, x0: 0.0 } },
      { label: 'Shifted Center x₀ = 1.6', description: 'Move expansion point right to see local accuracy shift.', params: { order: 5, x0: 1.6 } },
    ],
    applications: ['Numerical ODE solvers', 'Relativistic low-velocity expansions', 'Control linearization'],
    quiz: {
      question: 'Increasing Taylor polynomial order N from 3 to 9 primarily:',
      options: ['Reduces truncation error near x₀', 'Removes the expansion center', 'Changes f(x) itself', 'Makes the curve linear'],
      correctIndex: 0,
      explanation: 'Higher-order derivative matching reduces the Lagrange remainder near x₀.',
    },
  },
  ode_phase: {
    title: 'Autonomous ODE Phase Portraits & Limit Cycles',
    summary:
      'Studies nonlinear 2D dynamical systems dx/dt = f(x, y), dy/dt = g(x, y) through slope vectors, equilibria, and DOP853 trajectories.',
    equations: ['\\ddot{x} - \\mu(1-x^2)\\dot{x} + x = 0\\; (\\text{Van der Pol})'],
    derivationSteps: [
      'Rewrite second-order ODE as a first-order planar vector field (x, y = dx/dt).',
      'Sample slope arrows across the phase plane to visualize flow direction.',
      'Integrate multiple initial states forward with 8th-order Runge-Kutta (DOP853).',
    ],
    variables: [
      { symbol: 'μ', meaning: 'Nonlinear damping / growth coefficient', unit: 'dimless' },
      { symbol: '(x, y)', meaning: 'State position and velocity', unit: 'phase' },
    ],
    experiments: [
      { label: 'Stiff Relaxation Oscillation', description: 'Set μ = 2.6 in Van der Pol for sharp relaxation cycles.', params: { ode_system: 'van_der_pol', mu: 2.6 } },
      { label: 'Predator-Prey Orbit', description: 'Switch to Lotka-Volterra closed population cycles.', params: { ode_system: 'lotka_volterra', mu: 1.4, coupling: 1.0 } },
    ],
    applications: ['Cardiac pacemaker modeling', 'Ecological population cycles', 'Electronic relaxation oscillators'],
    quiz: {
      question: 'In a Van der Pol oscillator with μ > 0, trajectories starting inside or outside converge to:',
      options: ['A stable closed limit cycle', 'Always zero', 'Straight parallel lines', 'Random noise'],
      correctIndex: 0,
      explanation: 'Negative damping at small amplitude and positive damping at large amplitude sustain a unique limit cycle.',
    },
  },
  vector_calculus: {
    title: 'Gradient, Divergence, Curl & Flux Integrals',
    summary:
      'Visualizes multivariable vector operators: ∇f pointing uphill, ∇·F measuring source/sink expansion, and (∇×F)_z measuring local circulation density.',
    equations: ['\\oint_C \\mathbf{F}\\cdot d\\mathbf{r} = \\iint_D (\\nabla\\times\\mathbf{F})_z\\,dA', '\\oint_C \\mathbf{F}\\cdot\\hat{n}\\,ds = \\iint_D (\\nabla\\cdot\\mathbf{F})\\,dA'],
    derivationSteps: [
      'Compute central finite-difference spatial partial derivatives ∂/∂x and ∂/∂y across the field.',
      'Evaluate circulation and outward flux numerically around the closed circle of radius R.',
      'Compare line integral values with Green\'s and Stokes\' theorem area integrals.',
    ],
    variables: [
      { symbol: 'R', meaning: 'Closed integration loop radius', unit: 'u' },
      { symbol: '∇·F', meaning: 'Local flux source/sink density', unit: '1/u' },
    ],
    experiments: [
      { label: 'Vortex Circulation', description: 'Switch to Curl mode and expand loop radius to R = 2.8.', params: { vc_mode: 'curl', path_radius: 2.8, a: 1.6 } },
      { label: '3D Surface Flux', description: 'Switch to Surface Integral mode to inspect 3D normal flux.', params: { vc_mode: 'surface_integral', a: 1.5 } },
    ],
    applications: ['Maxwell\'s equations', 'Fluid vorticity & circulation', 'Electrostatic Gauss\'s Law'],
    quiz: {
      question: 'For a pure gradient vector field F = ∇f on a simply connected domain, what is its closed-loop circulation?',
      options: ['Always zero (conservative field)', 'Equal to 2πR', 'Infinite', 'Equal to f(0)'],
      correctIndex: 0,
      explanation: 'By the Fundamental Theorem for Line Integrals, the curl of a gradient is identically zero.',
    },
  },
  linear_algebra: {
    title: 'Linear Transformations, Determinants & Eigenvectors',
    summary:
      'Demonstrates how matrices A map basis vectors, scale area/volume by |det(A)|, and preserve invariant eigendirections Av = λv.',
    equations: ['A\\mathbf{v} = \\lambda\\mathbf{v},\\quad \\det(A - \\lambda I) = 0'],
    derivationSteps: [
      'Apply matrix A to the unit circle/cube and Cartesian coordinate grid.',
      'Compute eigenvalues λ and eigenvectors via numpy.linalg.eig.',
      'Decompose singular values σ₁, σ₂ to measure principal stretch axes.',
    ],
    variables: [
      { symbol: 'det(A)', meaning: 'Signed area (2D) or volume (3D) scaling factor', unit: 'ratio' },
      { symbol: 'λ', meaning: 'Eigenvalue stretch along invariant axis', unit: 'ratio' },
    ],
    experiments: [
      { label: 'Pure Shear Matrix', description: 'Set a11=1, a22=1, a12=1.4, a21=0 to observe area-preserving shear (det=1).', params: { la_mode: 'transform_2d', a11: 1.0, a12: 1.4, a21: 0.0, a22: 1.0, rot_deg: 0 } },
      { label: '3D Matrix Cube', description: 'Switch to 3D Cube Transformation in Three.js.', params: { la_mode: 'transform_3d', a11: 1.5, a12: 0.6, a22: 0.8, a33: 1.3 } },
    ],
    applications: ['3D computer graphics & robotics', 'Principal Component Analysis (PCA)', 'Quantum state operators'],
    quiz: {
      question: 'If det(A) = 0 for a 2×2 matrix A, what happens to the unit circle under transformation A?',
      options: ['It collapses onto a 1D line or single point', 'It doubles in area', 'It rotates by 90°', 'It stays a circle'],
      correctIndex: 0,
      explanation: 'Zero determinant means linear dependence of columns, collapsing 2D area to zero.',
    },
  },
  probability_stats: {
    title: 'Distributions, Regression & Monte Carlo',
    summary:
      'Connects theoretical SciPy PDFs/CDFs with empirical OLS linear regression, Monte Carlo integration convergence O(1/√N), and diffusive random walks.',
    equations: ['\\hat{\\beta}_1 = \\frac{\\sum (x_i-\\bar{x})(y_i-\\bar{y})}{\\sum (x_i-\\bar{x})^2},\\quad \\sigma_{\\text{MC}} \\propto N^{-1/2}'],
    derivationSteps: [
      'Evaluate exact moments (mean, variance, skewness, kurtosis) via scipy.stats.',
      'Minimize sum of squared residuals for noisy observations in regression mode.',
      'Track cumulative hit fraction inside the unit circle for Monte Carlo π estimation.',
    ],
    variables: [
      { symbol: 'R²', meaning: 'Coefficient of determination (variance explained)', unit: '0–1' },
      { symbol: 'N', meaning: 'Number of statistical trials / walk steps', unit: 'count' },
    ],
    experiments: [
      { label: 'High-N Monte Carlo', description: 'Increase sample count to 2500 to sharpen the π estimate.', params: { prob_mode: 'monte_carlo', n_samples: 2500 } },
      { label: 'Low-Noise Regression', description: 'Compare high R² correlation with tight residuals.', params: { prob_mode: 'regression', mu: 1.8, noise: 0.25 } },
    ],
    applications: ['Financial risk modeling', 'Experimental curve fitting', 'Brownian diffusion physics'],
    quiz: {
      question: 'To cut Monte Carlo estimation standard error in half, you must increase sample size N by a factor of:',
      options: ['4×', '2×', '10×', '√2×'],
      correctIndex: 0,
      explanation: 'Because standard error scales as 1/√N, quadrupling N halves the uncertainty.',
    },
  },
  complex_math: {
    title: 'Complex Domain Coloring & Conformal Mapping',
    summary:
      'Maps every complex output w = f(z) using hue for phase arg(w) and brightness contours for modulus |w|, and visualizes angle-preserving conformal grids.',
    equations: ['w = f(x + iy) = |w|e^{i\\arg(w)},\\quad \\frac{\\partial f}{\\partial \\bar{z}} = 0'],
    derivationSteps: [
      'Evaluate complex expression f(z) on a 2D complex plane lattice.',
      'Map phase arg(f(z)) ∈ (-π, π] to the HSV color wheel and log₂|f(z)| to contour rings.',
      'At zeros, colors cycle counterclockwise; at poles, colors cycle clockwise.',
    ],
    variables: [
      { symbol: 'arg(w)', meaning: 'Complex phase angle mapped to hue', unit: 'rad' },
      { symbol: '|w|', meaning: 'Complex modulus mapped to brightness rings', unit: 'mag' },
    ],
    experiments: [
      { label: 'Joukowsky Airfoil Map', description: 'Switch to Conformal Grid Mapping with Joukowsky function.', params: { complex_mode: 'conformal_map', complex_fn: 'joukowsky', a: 1.1 } },
    ],
    applications: ['2D aerodynamics (Joukowsky airfoils)', 'Electrostatic potential mapping', 'Control theory pole-zero analysis'],
    quiz: {
      question: 'Where f\'(z₀) ≠ 0, a holomorphic complex mapping preserves what geometric property between intersecting curves?',
      options: ['Local angles and orientation', 'Total Euclidean area', 'Straightness of all lines', 'Distance between all points'],
      correctIndex: 0,
      explanation: 'Holomorphic functions with nonzero derivative act locally as pure rotation + uniform scaling (conformal).',
    },
  },
  geometry: {
    title: 'Conic Sections & 3D Platonic Polyhedra',
    summary:
      'Unifies circles, ellipses, parabolas, and hyperbolas under one polar eccentricity equation, and explores regular 3D solids obeying Euler\'s formula.',
    equations: ['r(\\theta) = \\frac{p}{1 + e\\cos\\theta},\\quad V - E + F = 2'],
    derivationSteps: [
      'Sweep eccentricity e from 0 (circle) through (0,1) (ellipse), 1 (parabola), to >1 (hyperbola).',
      'Construct 3D vertex/edge/face meshes for Platonic polyhedra and verify Euler characteristic χ = 2.',
    ],
    variables: [
      { symbol: 'e', meaning: 'Conic eccentricity', unit: 'dimless' },
      { symbol: 'χ', meaning: 'Euler topological invariant V - E + F', unit: 'int' },
    ],
    experiments: [
      { label: 'Hyperbolic Orbit (e = 1.6)', description: 'Set eccentricity > 1 to split into open hyperbolic branches.', params: { geo_mode: 'conic_sections', eccentricity: 1.6, a: 1.6 } },
      { label: '3D Icosahedron', description: 'Explore 20-faced Platonic solid in Three.js.', params: { geo_mode: 'geometry_3d', solid_type: 'icosahedron' } },
    ],
    applications: ['Keplerian orbital mechanics', 'Parabolic telescope mirrors', 'Viral capsid symmetry'],
    quiz: {
      question: 'Which eccentricity value produces an open parabolic trajectory?',
      options: ['e = 1.0', 'e = 0.0', 'e = 0.5', 'e = 2.0'],
      correctIndex: 0,
      explanation: 'Escape trajectories with zero total orbital energy correspond to eccentricity e = 1.',
    },
  },
  number_theory: {
    title: 'Prime Spirals, Prime Counting & Golden Ratio',
    summary:
      'Reveals diagonal prime-rich patterns on the Ulam spiral, verifies Gauss\'s Prime Number Theorem π(x) ~ x/ln(x), and plots Fibonacci phyllotaxis.',
    equations: ['\\lim_{x\\to\\infty}\\frac{\\pi(x)}{x/\\ln x} = 1,\\quad \\varphi = \\frac{1+\\sqrt{5}}{2}'],
    derivationSteps: [
      'Generate primes up to N² using the Sieve of Eratosthenes.',
      'Wind integers along a square spiral and highlight primes and twin primes (p, p+2).',
      'Compare Fibonacci ratios F_{n+1}/F_n against the golden ratio φ ≈ 1.618034.',
    ],
    variables: [
      { symbol: 'π(x)', meaning: 'Number of primes less than or equal to x', unit: 'count' },
      { symbol: 'φ', meaning: 'Golden ratio irrational limit', unit: 'dimless' },
    ],
    experiments: [
      { label: 'Sunflower Phyllotaxis', description: 'Switch to Fibonacci & Golden Spiral to see optimal packing.', params: { nt_mode: 'fibonacci_golden', grid_n: 55 } },
    ],
    applications: ['RSA public-key cryptography', 'Botanical seed packing', 'Quasicrystal tilings'],
    quiz: {
      question: 'What irrational angle (~137.508°) prevents radial overlap in Fibonacci phyllotaxis?',
      options: ['The Golden Angle 360°(1 - 1/φ)', '90° right angle', '60° hexagonal angle', '45°'],
      correctIndex: 0,
      explanation: 'Because φ is the hardest irrational to approximate by fractions, the golden angle maximizes packing efficiency.',
    },
  },
  double_pendulum: {
    title: 'Lagrangian Chaos & Twin Butterfly Effect',
    summary:
      'Simulates two identical double pendulums whose initial angle differs by just 0.01°, demonstrating exponential divergence in deterministic chaos.',
    equations: ['\\mathcal{L} = T - V,\\quad \\frac{d}{dt}\\frac{\\partial\\mathcal{L}}{\\partial\\dot{\\theta}_i} - \\frac{\\partial\\mathcal{L}}{\\partial\\theta_i} = 0'],
    derivationSteps: [
      'Express kinetic T and gravitational potential V in generalized coordinates (θ₁, θ₂).',
      'Solve Euler-Lagrange coupled ODEs to machine precision using 8th-order DOP853.',
      'Track Euclidean separation Δr(t) between twin trajectories over time.',
    ],
    variables: [
      { symbol: 'θ₁, θ₂', meaning: 'Upper and lower rod angles from vertical', unit: 'deg/rad' },
      { symbol: 'g', meaning: 'Gravitational acceleration', unit: 'm/s²' },
    ],
    experiments: [
      { label: 'High-Energy Flipping Chaos', description: 'Drop from near-vertical 165° to trigger rapid chaotic flips.', params: { angle1: 165, angle2: 140, damping: 0.0 } },
    ],
    applications: ['Weather predictability horizons', 'Lyapunov exponent diagnostics', 'Robotic underactuated links'],
    quiz: {
      question: 'Why do the two initially almost-identical pendulums eventually move completely differently?',
      options: ['Positive Lyapunov exponent amplifies tiny 0.01° differences exponentially', 'Random noise is injected each step', 'Energy is not conserved', 'Masses change over time'],
      correctIndex: 0,
      explanation: 'Deterministic chaos exhibits extreme sensitivity to initial conditions even under exact integration.',
    },
  },
  gravity: {
    title: 'N-Body Orbital Mechanics & Symplectic Integration',
    summary:
      'Models mutual Newtonian gravitation using an 8-substep Velocity-Verlet integrator that preserves orbital energy and angular momentum over long timespans.',
    equations: ['\\mathbf{F}_i = -\\sum_{j\\ne i}\\frac{G m_i m_j (\\mathbf{r}_i-\\mathbf{r}_j)}{(|\\mathbf{r}_i-\\mathbf{r}_j|^2 + \\epsilon^2)^{3/2}}'],
    derivationSteps: [
      'Compute pairwise softened gravitational accelerations using Plummer potential ε.',
      'Advance positions and half-step velocities symmetrically with Velocity-Verlet.',
      'Monitor total energy drift and virial ratio 2K / |U|.',
    ],
    variables: [
      { symbol: 'G', meaning: 'Scaled gravitational constant', unit: 'sim' },
      { symbol: 'ε', meaning: 'Plummer softening length avoiding singularities', unit: 'u' },
    ],
    experiments: [
      { label: 'Circumbinary Twin Stars', description: 'Switch to binary star preset to watch P-type orbits.', params: { orbital_preset: 'binary_star' } },
    ],
    applications: ['Exoplanet stability', 'Spacecraft slingshot trajectories', 'Galaxy cluster N-body dynamics'],
    quiz: {
      question: 'For a bound circular Keplerian orbit in equilibrium, the virial theorem states 2K + U equals:',
      options: ['0 (so 2K/|U| = 1)', '1', 'Infinity', 'K'],
      correctIndex: 0,
      explanation: 'For an inverse-square force, time-averaged kinetic energy is half the magnitude of potential energy.',
    },
  },
  particles: {
    title: 'Charged Gas Dynamics & Elastic Collisions',
    summary:
      'Combines 2D elastic hard-sphere momentum exchange with Coulomb repulsion/attraction, Lorentz magnetic force q(v×B), and chamber gravity.',
    equations: ['\\mathbf{F} = q(\\mathbf{E} + \\mathbf{v}\\times\\mathbf{B}) + m\\mathbf{g}'],
    derivationSteps: [
      'Integrate continuous electromagnetic and vortex forces on every particle.',
      'Resolve overlapping particle collisions along the normal vector conserving momentum and kinetic energy.',
    ],
    variables: [
      { symbol: 'Bz', meaning: 'Out-of-plane magnetic field', unit: 'T' },
      { symbol: 'T', meaning: 'Thermal velocity scale', unit: 'u/s' },
    ],
    experiments: [
      { label: 'Strong Cyclotron Confinement', description: 'Increase B-field to 1.8 T to curve particle trajectories tightly.', params: { b_field: 1.8, vortex: 0.0, gravity: 0.0 } },
    ],
    applications: ['Plasma confinement', 'Kinetic theory of gases', 'Mass spectrometry'],
    quiz: {
      question: 'Can a static uniform magnetic field B alone do net mechanical work on a moving charge?',
      options: ['No, because q(v × B) is always perpendicular to velocity v', 'Yes, it accelerates speed linearly', 'Only on negative charges', 'Only at zero velocity'],
      correctIndex: 0,
      explanation: 'Magnetic force bends direction without changing kinetic energy speed.',
    },
  },
  em_field: {
    title: 'Electrostatic Fields & Boris Lorentz Pusher',
    summary:
      'Computes electrostatic E(x, y) fields for dipoles, quadrupoles, and capacitors while integrating test charges with the energy-preserving Boris algorithm.',
    equations: ['\\mathbf{E}(\\mathbf{r}) = \\sum_i \\frac{k q_i (\\mathbf{r}-\\mathbf{r}_i)}{(|\\mathbf{r}-\\mathbf{r}_i|^2 + \\epsilon^2)^{3/2}}'],
    derivationSteps: [
      'Superpose Coulomb field vectors from fixed source charges.',
      'Advance probe particles with half electric kick, exact magnetic rotation, and half electric kick.',
    ],
    variables: [
      { symbol: 'q', meaning: 'Source charge magnitude', unit: 'μC' },
      { symbol: 'Bz', meaning: 'Magnetic flux density', unit: 'T' },
    ],
    experiments: [
      { label: 'Quadrupole Ion Trap', description: 'Switch charge geometry to Quadrupole Trap.', params: { em_config: 'quadrupole', b_field: 1.4 } },
    ],
    applications: ['Particle accelerators', 'Penning & Paul ion traps', 'Cathode-ray deflection'],
    quiz: {
      question: 'In a uniform magnetic field with E = 0, a charged particle injected perpendicular to B traces a:',
      options: ['Circle at the cyclotron frequency ω = qB/m', 'Parabola', 'Straight line', 'Hyperbola'],
      correctIndex: 0,
      explanation: 'Constant perpendicular centripetal magnetic force produces uniform circular motion.',
    },
  },
  lorenz: {
    title: 'Lorenz 3D Strange Attractor',
    summary:
      'Lorenz\'s simplified 3-variable atmospheric convection ODEs producing the iconic butterfly attractor in 3D WebGL phase space.',
    equations: ['\\dot{x}=\\sigma(y-x),\\; \\dot{y}=x(\\rho-z)-y,\\; \\dot{z}=xy-\\beta z'],
    derivationSteps: [
      'Evaluate coupled nonlinear convection rates using σ, ρ, β.',
      'Integrate with SciPy DOP853 to trace trajectories orbiting two unstable convective rolls.',
    ],
    variables: [
      { symbol: 'σ', meaning: 'Prandtl number (viscosity/thermal diffusivity)', unit: 'dimless' },
      { symbol: 'ρ', meaning: 'Rayleigh temperature gradient parameter', unit: 'dimless' },
    ],
    experiments: [
      { label: 'Sub-Critical Spiral Decay', description: 'Lower ρ to 14 to observe trajectories spiraling to a fixed point instead of chaos.', params: { rho: 14.0 } },
    ],
    applications: ['Atmospheric forecasting limits', 'Laser dynamics', 'Chaos encryption'],
    quiz: {
      question: 'At standard parameters σ=10, β=8/3, chaos emerges above approximately what Rayleigh value ρ?',
      options: ['ρ ≈ 24.74', 'ρ = 0.5', 'ρ = 1.0', 'ρ = 1000'],
      correctIndex: 0,
      explanation: 'A subcritical Hopf bifurcation at ρ ≈ 24.74 destabilizes the two convective equilibria.',
    },
  },
  optics: {
    title: 'Geometrical & Wave Optics',
    summary:
      'Covers Snell\'s law refraction & Total Internal Reflection (TIR), thin-lens ray tracing 1/f = 1/d₀ + 1/dᵢ, and Fraunhofer double-slit diffraction.',
    equations: ['n_1\\sin\\theta_1 = n_2\\sin\\theta_2,\\quad \\frac{1}{f} = \\frac{1}{d_o} + \\frac{1}{d_i}'],
    derivationSteps: [
      'Apply Fermat\'s principle of least time across the boundary between refractive indices n₁ and n₂.',
      'Check if (n₁/n₂)sin(θ₁) > 1 for Total Internal Reflection and compute Fresnel unpolarized reflectance.',
    ],
    variables: [
      { symbol: 'n₁, n₂', meaning: 'Refractive indices of incident and transmitted media', unit: 'dimless' },
      { symbol: 'θc', meaning: 'Critical angle arcsin(n₂/n₁) when n₁ > n₂', unit: 'deg' },
    ],
    experiments: [
      { label: 'Total Internal Reflection', description: 'Send light from glass (n₁=1.55) into air (n₂=1.0) at 52°.', params: { optics_mode: 'refraction', n1: 1.55, n2: 1.0, angle_deg: 52 } },
      { label: 'Prism Rainbow Dispersion', description: 'Disperse white light (405–650 nm) through a 60° flint glass prism.', params: { optics_mode: 'prism', n2: 1.62, angle_deg: 48, prism_angle: 60 } },
      { label: 'Thin Lens Magnification', description: 'Trace real inverted image formation.', params: { optics_mode: 'thin_lens', focal_length: 2.0, object_dist: 3.4 } },
    ],
    applications: ['Fiber-optic telecommunications', 'Camera & microscope lenses', 'Diffraction grating spectroscopy'],
    quiz: {
      question: 'Total Internal Reflection (TIR) can ONLY occur when light travels:',
      options: ['From a higher refractive index to a lower refractive index (n₁ > n₂)', 'From air into glass', 'At normal incidence 0°', 'Through vacuum'],
      correctIndex: 0,
      explanation: 'Only when n₁ > n₂ can sin(θ₂) = (n₁/n₂)sin(θ₁) exceed 1.',
    },
  },
  fluid_dynamics: {
    title: '2D Incompressible Fluid & Vortex Dynamics',
    summary:
      'Solves the 2D vorticity-streamfunction Navier-Stokes equations using Fast Fourier Transform Poisson inversion and advects tracer particles.',
    equations: ['\\frac{\\partial\\omega}{\\partial t} + (\\mathbf{u}\\cdot\\nabla)\\omega = \\nu\\nabla^2\\omega,\\quad \\nabla^2\\psi = -\\omega'],
    derivationSteps: [
      'Transform vorticity ω to Fourier space and invert -k²ψ̂ = ω̂ to obtain streamfunction ψ.',
      'Compute divergence-free velocity u = (∂ψ/∂y, -∂ψ/∂x) and advance vorticity & passive tracers.',
    ],
    variables: [
      { symbol: 'ω', meaning: 'Scalar vorticity (∇×u)_z', unit: '1/s' },
      { symbol: 'ν', meaning: 'Kinematic viscosity', unit: 'm²/s' },
    ],
    experiments: [
      { label: 'Co-Rotating Vortex Merger', description: 'Switch to dipole/vortex merger and press Play.', params: { fluid_preset: 'dipole_vortex', jet_speed: 2.2, viscosity: 0.008 } },
    ],
    applications: ['Aerodynamic wake turbulence', 'Oceanic eddies & cyclones', 'Turbine blade mixing'],
    quiz: {
      question: 'Why does expressing 2D flow via streamfunction ψ automatically enforce incompressibility (∇·u = 0)?',
      options: ['Because ∂/∂x(∂ψ/∂y) + ∂/∂y(-∂ψ/∂x) ≡ 0 identically', 'Because pressure becomes infinite', 'Because viscosity vanishes', 'Because density is zero'],
      correctIndex: 0,
      explanation: 'Mixed second partial derivatives cancel identically for smooth streamfunctions.',
    },
  },
  thermodynamics: {
    title: 'Heat Equation PDE & Thermal Diffusion',
    summary:
      'Simulates Fourier heat conduction in 1D rods and 2D plates, displaying temperature contour maps alongside live cross-section profiles.',
    equations: ['\\frac{\\partial T}{\\partial t} = \\alpha\\nabla^2 T,\\quad \\mathbf{q} = -k\\nabla T'],
    derivationSteps: [
      'Combine conservation of thermal energy with Fourier\'s law of conduction.',
      'Integrate the 2D Laplacian forward in time under fixed Dirichlet boundary temperatures.',
    ],
    variables: [
      { symbol: 'α', meaning: 'Thermal diffusivity k/(ρc_p)', unit: 'dimless' },
      { symbol: 'T', meaning: 'Local temperature field', unit: '°C' },
    ],
    experiments: [
      { label: 'Rapid Copper-Like Diffusion', description: 'Raise thermal diffusivity α to 0.55.', params: { thermo_mode: 'heat_2d', alpha: 0.55, t_left: 120, t_right: 20 } },
    ],
    applications: ['Microprocessor heatsink design', 'Planetary core cooling', 'Industrial annealing'],
    quiz: {
      question: 'In steady state (∂T/∂t = 0) with no internal heat sources, a 1D rod with fixed end temperatures has what profile?',
      options: ['A straight linear gradient between T_left and T_right', 'A sharp Gaussian spike', 'A sine wave', 'Uniform zero'],
      correctIndex: 0,
      explanation: 'd²T/dx² = 0 integrates directly to a linear function.',
    },
  },
  electric_circuits: {
    title: 'RC & RLC Transient / AC Resonance Circuits',
    summary:
      'Solves series RC and RLC differential equations via SciPy DOP853 to reveal damping regimes (underdamped, critical, overdamped) and AC frequency resonance.',
    equations: ['L\\frac{d^2 q}{dt^2} + R\\frac{dq}{dt} + \\frac{q}{C} = V_s,\\quad f_0 = \\frac{1}{2\\pi\\sqrt{LC}}'],
    derivationSteps: [
      'Apply Kirchhoff\'s Voltage Law around the series loop.',
      'Compute damping ratio ζ = (R/2)√(C/L) and integrate capacitor voltage V_C(t) and current I(t).',
    ],
    variables: [
      { symbol: 'ζ', meaning: 'Damping ratio governing overshoot', unit: 'dimless' },
      { symbol: 'f₀', meaning: 'Series resonant frequency', unit: 'Hz' },
    ],
    experiments: [
      { label: 'Sharp AC Resonance Peak', description: 'Switch to AC Resonance Sweep with low R = 6 Ω.', params: { circuit_mode: 'rlc_ac', resistance: 6, inductance_mh: 50, capacitance_uf: 50 } },
      { label: 'Underdamped Ringing', description: 'Set low resistance R = 5 Ω in RLC transient.', params: { circuit_mode: 'rlc_transient', resistance: 5 } },
    ],
    applications: ['Radio frequency tuning filters', 'Power supply snubbers', 'Sensor transient response'],
    quiz: {
      question: 'At the series RLC resonant frequency f₀, reactive impedances ωL and 1/(ωC) cancel, making total impedance Z equal to:',
      options: ['R (minimum impedance, maximum current)', 'Zero', 'Infinity', 'ωL + 1/(ωC)'],
      correctIndex: 0,
      explanation: 'At resonance inductive and capacitive reactances are equal and opposite in phase.',
    },
  },
  relativity: {
    title: 'Special Relativity & Minkowski Spacetime',
    summary:
      'Visualizes Lorentz-boosted spacetime coordinates (x\', ct\'), invariant light cones, time dilation, length contraction, and relativistic Doppler shift.',
    equations: ['\\gamma = \\frac{1}{\\sqrt{1-\\beta^2}},\\quad \\Delta t = \\gamma\\Delta\\tau,\\quad L = \\frac{L_0}{\\gamma}'],
    derivationSteps: [
      'Preserve the spacetime interval s² = c²t² - x² under Lorentz boost with velocity β = v/c.',
      'Tilt the moving frame\'s time axis ct\' and simultaneity axis x\' symmetrically toward the 45° light cone.',
    ],
    variables: [
      { symbol: 'β', meaning: 'Dimensionless velocity v/c', unit: 'c' },
      { symbol: 'γ', meaning: 'Lorentz factor', unit: 'dimless' },
    ],
    experiments: [
      { label: 'Ultra-Relativistic Boost (0.9c)', description: 'Push β to 0.90c to see γ > 2.29 and axes hugging the light cone.', params: { beta: 0.9, proper_time: 2.0, rest_length: 2.0 } },
    ],
    applications: ['GPS satellite atomic clock corrections', 'Muon atmospheric lifetime', 'High-energy particle colliders'],
    quiz: {
      question: 'As a spacecraft approaches β → 1, its contracted length L = L₀/γ measured by a stationary observer approaches:',
      options: ['Zero', 'L₀', '2L₀', 'Infinity'],
      correctIndex: 0,
      explanation: 'Because γ → ∞ as β → 1, the Lorentz-contracted length along motion shrinks toward zero.',
    },
  },
  sound_waves: {
    title: 'Acoustic Doppler Effect, Mach Cones & Resonance',
    summary:
      'Models moving acoustic sources compressing wavefronts ahead and forming Mach shock cones for M > 1, alongside standing harmonic modes in pipes.',
    equations: ["f' = f_0 \\frac{c}{c \\mp v_s},\\quad \\sin\\mu = \\frac{1}{M}"],
    derivationSteps: [
      'Emit spherical wavefronts at regular intervals from a source moving at Mach M = v_s / c.',
      'For M > 1, all wavefronts intersect tangentially along the conical Mach shock envelope.',
    ],
    variables: [
      { symbol: 'M', meaning: 'Mach speed ratio v_s / c_sound', unit: 'Mach' },
      { symbol: 'f₀', meaning: 'Source emitted frequency', unit: 'Hz' },
    ],
    experiments: [
      { label: 'Supersonic Sonic Boom (M=1.4)', description: 'Exceed Mach 1 to witness the shockwave Mach cone.', params: { sound_mode: 'doppler', mach: 1.4 } },
      { label: 'Open-Closed 5th Harmonic', description: 'Inspect odd-only standing wave harmonics.', params: { sound_mode: 'resonance', pipe_type: 'open_closed', harmonic: 3 } },
    ],
    applications: ['Supersonic aerodynamics', 'Doppler medical ultrasound', 'Musical wind instruments'],
    quiz: {
      question: 'Which harmonic frequencies exist in an ideal open-closed acoustic pipe of length L?',
      options: ['Only odd harmonics (n = 1, 3, 5...)', 'All integer harmonics', 'Only even harmonics', 'Continuous noise'],
      correctIndex: 0,
      explanation: 'One end is a displacement node and the other an antinode, fitting odd multiples of λ/4.',
    },
  },
  interference_2d: {
    title: '2D Two-Source Wave Interference & Doppler Drift',
    summary: 'Superposes coherent circular waves across a 2D spatial grid, revealing constructive nodal hyperbolas and Doppler frequency asymmetry.',
    equations: ['\\Psi(x,y,t) = A\\sum_{i=1}^2 \\frac{\\sin(k r_i - \\omega t)}{\\sqrt{r_i + 0.5}} e^{-\\alpha r_i}'],
    derivationSteps: [
      'Compute radial distances r₁, r₂ from both wave sources to each lattice point.',
      'Sum amplitudes coherently so path differences Δr = mλ constructively reinforce.',
    ],
    variables: [
      { symbol: 'd', meaning: 'Separation between coherent sources', unit: 'm' },
      { symbol: 'f', meaning: 'Oscillation frequency', unit: 'Hz' },
    ],
    experiments: [
      { label: 'Dense Nodal Pattern', description: 'Increase separation and frequency for finer interference fringes.', params: { frequency: 3.8, slit_separation: 4.2 } },
    ],
    applications: ['Phased-array radar & 5G beamforming', 'Acoustic noise cancellation', 'Optical interferometry'],
    quiz: {
      question: 'Destructive interference (zero amplitude) occurs where the path difference Δr equals:',
      options: ['(m + ½)λ', 'mλ', '0', '2mλ'],
      correctIndex: 0,
      explanation: 'Half-integer wavelength differences put the two waves 180° out of phase.',
    },
  },
  quantum_packet: {
    title: '2D Time-Dependent Schrödinger Equation (SSFM)',
    summary: 'Evolves a 2D Gaussian quantum wavepacket inside a harmonic potential well using the unitary Split-Step Fourier Method.',
    equations: ['i\\hbar\\frac{\\partial\\psi}{\\partial t} = \\left(-\\frac{\\hbar^2}{2m}\\nabla^2 + \\frac{1}{2}m\\omega^2 r^2\\right)\\psi'],
    derivationSteps: [
      'Apply half potential phase step exp(-iVΔt/2) in position space.',
      'FFT to momentum space, apply exact kinetic phase exp(-i k² Δt/2), and inverse FFT.',
    ],
    variables: [
      { symbol: '|ψ|²', meaning: 'Born probability density', unit: '1/u²' },
      { symbol: 'ω', meaning: 'Harmonic trap angular frequency', unit: 'rad/s' },
    ],
    experiments: [{ label: 'Tight Harmonic Trap', description: 'Increase trap ω to 3.4 to watch faster breathing oscillations.', params: { frequency: 3.4 } }],
    applications: ['Optical tweezers & Bose-Einstein condensates', 'Quantum harmonic oscillators'],
    quiz: {
      question: 'Why does the Split-Step Fourier Method preserve total probability ∫|ψ|² dA ≈ 1?',
      options: ['Both kinetic and potential steps are strictly unitary operators', 'It normalizes by dividing each frame', 'Potential is always zero', 'Time steps are infinite'],
      correctIndex: 0,
      explanation: 'Unitary complex exponentials e^{-iθ} have unit modulus, conserving the L² norm.',
    },
  },
  quantum_tunneling: {
    title: '1D Quantum Barrier Tunneling (SSFM)',
    summary: 'Simulates a wavepacket colliding with a rectangular potential barrier V₀, measuring real-time transmission T, reflection R, and evanescent decay.',
    equations: ['T \\approx e^{-2\\kappa w},\\quad \\kappa = \\sqrt{2m(V_0 - E)}/\\hbar'],
    derivationSteps: [
      'Initialize a right-moving Gaussian wavepacket with central momentum k₀ (kinetic energy k₀²/2).',
      'Integrate unitary SSFM across the rectangular barrier of height V₀ and width w.',
    ],
    variables: [
      { symbol: 'k₀', meaning: 'Incident wavepacket momentum', unit: 'ħ/u' },
      { symbol: 'V₀', meaning: 'Barrier potential height', unit: 'E_u' },
    ],
    experiments: [
      { label: 'Near-Resonant Tunneling', description: 'Set k₀=3.6 and thin barrier w=0.7 to boost transmission.', params: { k0: 3.6, barrier_height: 5.5, barrier_width: 0.7 } },
    ],
    applications: ['Scanning Tunneling Microscopes (STM)', 'Flash memory floating gates', 'Nuclear alpha decay'],
    quiz: {
      question: 'Even when particle energy E < V₀, why can a nonzero fraction still cross the barrier?',
      options: ['The wavefunction decays exponentially inside V₀ rather than dropping instantly to zero', 'Gravity pulls it through', 'The barrier disappears', 'Time reverses'],
      correctIndex: 0,
      explanation: 'Continuous boundary matching allows an evanescent tail to emerge on the far side for finite barrier width.',
    },
  },
  fourier_1d: {
    title: 'Fourier Series Synthesis & SciPy FFT Spectrum',
    summary: 'Builds square-like waveforms from odd harmonic sine waves and transforms the signal in real time via scipy.fft.rfft.',
    equations: ['f(x) = \\frac{4A}{\\pi}\\sum_{n=1,3,5}^{2N-1}\\frac{1}{n}\\sin(nx - \\omega t)'],
    derivationSteps: [
      'Sum N odd harmonic sinusoids weighted by 1/n.',
      'Compute discrete real FFT magnitudes to verify discrete spectral peaks.',
    ],
    variables: [{ symbol: 'N', meaning: 'Number of odd harmonic terms', unit: 'count' }],
    experiments: [{ label: 'Gibbs Ringing (13 Harmonics)', description: 'Add 13 odd harmonics to sharpen square edges.', params: { harmonics: 13 } }],
    applications: ['MP3/AAC audio compression', 'MRI k-space reconstruction', 'Spectrum analyzers'],
    quiz: {
      question: 'Adding more harmonics to reconstruct a discontinuous jump leaves a ~9% overshoot known as:',
      options: ['Gibbs phenomenon', 'Doppler shift', 'Rayleigh scattering', 'Stokes drift'],
      correctIndex: 0,
      explanation: 'Fourier partial sums overshoot jump discontinuities by ~8.9% regardless of N.',
    },
  },
  mandelbrot: {
    title: 'Mandelbrot Set Complex Iteration',
    summary: 'Tests boundedness of z_{n+1} = z_n² + c starting from z₀ = 0 across the complex plane.',
    equations: ['z_{n+1} = z_n^2 + c,\\quad z_0 = 0'],
    derivationSteps: [
      'Start with z₀ = 0 at each pixel c = x + iy across the viewport rectangle.',
      'Iterate z_{n+1} = z_n² + c until |z_n| > 2 or max iterations, then apply smooth log-log escape coloring.',
    ],
    variables: [{ symbol: 'c', meaning: 'Complex plane coordinate Re + i·Im', unit: 'C' }],
    experiments: [{ label: 'Seahorse Valley Zoom', description: 'Zoom directly into Seahorse Valley (-0.745, 0.113).', params: { center_x: -0.745, center_y: 0.113, zoom: 18, max_iter: 160 } }],
    applications: ['Complex holomorphic dynamics', 'Fractal dimension scaling'],
    quiz: {
      question: 'If |z_n| ever exceeds what escape radius is divergence to infinity guaranteed for z² + c (|c| ≤ 2)?',
      options: ['2', '0.5', '100', '1'],
      correctIndex: 0,
      explanation: 'By triangle inequality, |z| > max(2, |c|) implies |z² + c| > |z| strictly grows without bound.',
    },
  },
  julia: {
    title: 'Julia Set Dynamics',
    summary: 'Holds complex constant c fixed while varying initial seed z₀ across the complex plane.',
    equations: ['z_{n+1} = z_n^2 + c'],
    derivationSteps: [
      'Fix complex seed c and initialize z₀ = x + iy at each pixel.',
      'Points inside the Mandelbrot set yield connected Julia sets; points outside fracture into Cantor dust.',
    ],
    variables: [{ symbol: 'c', meaning: 'Fixed complex seed parameter', unit: 'C' }],
    experiments: [{ label: 'Douady Rabbit', description: 'Set c = -0.12 + 0.75i.', params: { julia_re: -0.12, julia_im: 0.75, zoom: 1.0 } }],
    applications: ['Iterated function systems', 'Fractal antennas'],
    quiz: {
      question: 'When seed c lies INSIDE the Mandelbrot set, the corresponding Julia set is:',
      options: ['Connected', 'Empty', 'A single straight line', 'A circle always'],
      correctIndex: 0,
      explanation: 'The Mandelbrot set is precisely the connectedness locus of quadratic Julia sets.',
    },
  },
  burning_ship: {
    title: 'Burning Ship Non-Analytic Fractal',
    summary: 'Takes absolute values of real and imaginary parts before squaring: z_{n+1} = (|Re(z_n)| + i|Im(z_n)|)² + c.',
    equations: ['z_{n+1} = (|\\operatorname{Re} z_n| + i|\\operatorname{Im} z_n|)^2 + c'],
    derivationSteps: [
      'Reflect Re(z_n) and Im(z_n) into the first quadrant using |Re(z_n)| and |Im(z_n)|.',
      'Square and add c; absolute value breaks holomorphicity, creating asymmetric spire and ship-hull geometry.',
    ],
    variables: [{ symbol: 'max_iter', meaning: 'Iteration escape cutoff', unit: 'steps' }],
    experiments: [{ label: 'Main Ship Hull', description: 'Zoom into (-1.755, -0.028) for the miniature ship.', params: { center_x: -1.755, center_y: -0.028, zoom: 16, max_iter: 120 } }],
    applications: ['Non-analytic dynamical systems', 'Procedural terrain synthesis'],
    quiz: {
      question: 'What operation makes the Burning Ship fractal non-analytic compared to Mandelbrot?',
      options: ['Taking |Re(z)| and |Im(z)| before squaring', 'Dividing by z', 'Multiplying by π', 'Using integers only'],
      correctIndex: 0,
      explanation: 'Absolute-value reflection violates the Cauchy-Riemann equations.',
    },
  },
  newton: {
    title: 'Newton-Raphson Basins of Attraction',
    summary: 'Applies Newton\'s root-finding method to z³ - 1 = 0 in the complex plane, coloring pixels by which cube root of unity they converge to.',
    equations: ['z_{n+1} = z_n - \\frac{z_n^3 - 1}{3 z_n^2}'],
    derivationSteps: [
      'Apply Newton update z_{n+1} = (2z_n³ + 1)/(3z_n²) starting from each complex grid point z₀.',
      'Color each starting z₀ by the nearest of the 3 roots (1, e^{2πi/3}, e^{4πi/3}) upon convergence.',
    ],
    variables: [{ symbol: 'zoom', meaning: 'Boundary magnification', unit: '×' }],
    experiments: [{ label: 'Basin Boundary Zoom', description: 'Zoom onto the origin where all 3 basins intertwine.', params: { center_x: 0.0, center_y: 0.0, zoom: 6.0, max_iter: 55 } }],
    applications: ['Numerical root solver stability', 'Chaotic basin boundaries'],
    quiz: {
      question: 'At any boundary point between two root basins in Newton\'s method for z³ - 1, what lies arbitrarily close?',
      options: ['All three root basins (the Wada property)', 'Only one root', 'Zero', 'Real numbers only'],
      correctIndex: 0,
      explanation: 'Every boundary point of one basin simultaneously borders all three basins.',
    },
  },
  molecule: {
    title: '3D Molecular Geometry & Vibrational Normal Modes',
    summary: 'Displays 3D covalent bond structures in WebGL while animating symmetric, antisymmetric, and bending normal-mode vibrations.',
    equations: ['\\tilde{\\nu} = \\frac{1}{2\\pi c}\\sqrt{\\frac{k}{\\mu}}'],
    derivationSteps: [
      'Construct 3D Cartesian equilibrium coordinates and covalent bond connectivity.',
      'Displace atoms along spectroscopic normal-mode eigenvectors scaled by temperature √T.',
    ],
    variables: [{ symbol: 'T', meaning: 'Thermal vibrational amplitude temperature', unit: 'K' }],
    experiments: [{ label: 'Benzene Ring Stretch', description: 'Animate C₆H₆ symmetric breathing mode at 500 K.', params: { molecule: 'benzene', vib_mode: 'symmetric', temperature: 500 } }],
    applications: ['Infrared (IR) spectroscopy', 'Greenhouse gas radiative absorption', 'Drug-receptor docking'],
    quiz: {
      question: 'Why does CO₂ absorb infrared light in its antisymmetric & bending modes despite having zero permanent dipole?',
      options: ['Those vibrations induce a changing oscillating dipole moment', 'CO₂ is magnetic', 'Oxygen atoms ionize', 'Light stops completely'],
      correctIndex: 0,
      explanation: 'IR activity requires a nonzero change in electric dipole moment during the vibration.',
    },
  },
  orbital: {
    title: 'Quantum Atomic Orbitals ψ(n, l, m)',
    summary: 'Samples 3D electron probability clouds |ψ_{nlm}(r, θ, φ)|² using exact SciPy associated Laguerre radial functions and spherical harmonics.',
    equations: ['\\psi_{nlm}(r,\\theta,\\phi) = R_{nl}(r) Y_l^m(\\theta,\\phi)'],
    derivationSteps: [
      'Enforce quantum selection rules n ≥ 1, 0 ≤ l < n, and |m| ≤ l.',
      'Evaluate Laguerre radial and spherical harmonic angular parts to sample |ψ|² colored by phase sign.',
    ],
    variables: [
      { symbol: 'n', meaning: 'Principal shell quantum number', unit: 'int' },
      { symbol: 'l', meaning: 'Angular momentum (s=0, p=1, d=2, f=3)', unit: 'int' },
      { symbol: 'm', meaning: 'Magnetic orientation quantum number', unit: 'int' },
    ],
    experiments: [{ label: '3dz² Donut Orbital', description: 'Inspect n=3, l=2, m=0 axial lobes + equatorial torus.', params: { orbital_n: 3, orbital_l: 2, orbital_m: 0, samples: 550 } }],
    applications: ['Chemical bonding hybridization', 'MRI & NMR spin physics', 'Semiconductor band gaps'],
    quiz: {
      question: 'For principal quantum number n = 3, what is the maximum allowed azimuthal quantum number l?',
      options: ['l = 2 (d-orbital)', 'l = 3', 'l = 4', 'l = 0'],
      correctIndex: 0,
      explanation: 'Orbital angular momentum satisfies 0 ≤ l ≤ n - 1.',
    },
  },
  kinetics: {
    title: 'Maxwell-Boltzmann Speeds & Arrhenius Kinetics',
    summary: 'Integrates molecular speed distributions to find most probable, mean, and RMS speeds alongside the reactive Arrhenius fraction E ≥ Eₐ.',
    equations: ['f(v) = 4\\pi\\left(\\frac{M}{2\\pi RT}\\right)^{3/2} v^2 e^{-\\frac{Mv^2}{2RT}}'],
    derivationSteps: [
      'Compute Maxwell-Boltzmann probability density f(v) from molar mass M and temperature T.',
      'Integrate f(v) from activation threshold speed v_act = √(2Eₐ/M) to infinity using SciPy quad.',
    ],
    variables: [
      { symbol: 'T', meaning: 'Absolute temperature', unit: 'K' },
      { symbol: 'Eₐ', meaning: 'Activation energy barrier', unit: 'kJ/mol' },
    ],
    experiments: [{ label: 'High-T Catalysis Shift', description: 'Raise temperature to 800 K to watch the reactive tail expand.', params: { temperature: 800, activation_ea: 12 } }],
    applications: ['Catalytic converter engineering', 'Atmospheric escape velocities', 'Industrial reaction rates'],
    quiz: {
      question: 'How does raising temperature T increase chemical reaction rate according to the Boltzmann distribution?',
      options: ['It exponentially increases the fraction of molecules exceeding activation energy Eₐ', 'It lowers Eₐ', 'It decreases collision speed', 'It reduces molar mass'],
      correctIndex: 0,
      explanation: 'Higher T broadens the high-energy tail past the activation barrier.',
    },
  },
  periodic_table: {
    title: 'Periodic Table, Aufbau & Electron Configurations',
    summary: 'Interactive 118-element periodic table computing ground-state electron subshells (including d-block exceptions like Cr and Cu), Bohr shells, and orbital boxes.',
    equations: ['\\text{Order}: 1s < 2s < 2p < 3s < 3p < 4s < 3d < 4p \\dots'],
    derivationSteps: [
      'Fill subshells by Madelung (n + l) order up to Z electrons, applying d-shell stability exceptions (Cr, Cu, Mo, Ag, Au).',
      'Distribute electrons across degenerate orbital boxes following Pauli exclusion and Hund\'s parallel-spin rule.',
    ],
    variables: [
      { symbol: 'Z', meaning: 'Atomic number (protons = neutral electrons)', unit: 'count' },
    ],
    experiments: [{ label: 'Copper (Z=29) Exception', description: 'Inspect why Cu adopts [Ar] 4s¹ 3d¹⁰ instead of 4s² 3d⁹.', params: { atomic_number: 29 } }],
    applications: ['Valence prediction & oxidation states', 'Materials alloy design', 'Spectroscopic emission lines'],
    quiz: {
      question: 'Which rule states electrons occupy degenerate orbitals singly with parallel spins before pairing?',
      options: ['Hund\'s Rule', 'Boyle\'s Law', 'Snell\'s Law', 'Pascal\'s Principle'],
      correctIndex: 0,
      explanation: 'Parallel-spin single occupancy minimizes electron-electron Coulomb repulsion.',
    },
  },
  reaction_stoichiometry: {
    title: 'SymPy Equation Balancing & Reaction Kinetics',
    summary: 'Solves linear atom-conservation systems via SymPy nullspace to balance chemical equations, finds the limiting reagent, and integrates concentration kinetics.',
    equations: ['\\sum_i \\nu_i \\text{Species}_i = 0,\\quad \\frac{d\\xi}{dt} = k[A][B]'],
    derivationSteps: [
      'Build an element-by-species stoichiometry matrix and extract the positive integer nullspace vector.',
      'Compare initial moles divided by stoichiometric coefficients to identify the limiting reactant.',
    ],
    variables: [{ symbol: 'ξ', meaning: 'Extent of reaction', unit: 'mol' }],
    experiments: [{ label: 'Oxygen-Limited Combustion', description: 'Compare limiting reagent shift when O₂ is reduced.', params: { equation: 'C3H8 + O2 -> CO2 + H2O', moles_a: 2.0, moles_b: 5.0 } }],
    applications: ['Chemical plant reactor sizing', 'Fuel-air stoichiometry', 'Pharmaceutical synthesis yields'],
    quiz: {
      question: 'In 1 C₃H₈ + 5 O₂ → 3 CO₂ + 4 H₂O, mixing 2 mol C₃H₈ with 5 mol O₂ makes which reactant limiting?',
      options: ['O₂ (can only sustain ξ = 1 mol)', 'C₃H₈', 'CO₂', 'Neither'],
      correctIndex: 0,
      explanation: '5 mol O₂ / 5 = 1 mol extent < 2 mol C₃H₈ / 1, so O₂ runs out first.',
    },
  },
  acid_base_ph: {
    title: 'Acid-Base Equilibrium & Exact Titration Curves',
    summary: 'Solves the exact cubic charge-balance polynomial for [H⁺] across strong/weak acid titrations, pinpointing buffer pKa and equivalence points.',
    equations: ['\\text{pH} = \\text{p}K_a + \\log_{10}\\frac{[\\text{A}^-]}{[\\text{HA}]}'],
    derivationSteps: [
      'Enforce electroneutrality [H⁺] + [Na⁺] = [OH⁻] + [A⁻] at every added titrant volume V_b.',
      'Differentiate pH(V_b) numerically to locate the sharp equivalence inflection.',
    ],
    variables: [
      { symbol: 'pKa', meaning: 'Acid dissociation constant (-log₁₀ Ka)', unit: 'pH' },
      { symbol: 'V_eq', meaning: 'Equivalence volume where moles base = moles acid', unit: 'mL' },
    ],
    experiments: [{ label: 'Strong Acid (pKa = -1)', description: 'Lower pKa to 0 to compare a steep strong-acid jump at pH 7.', params: { pka: 0.0, acid_conc: 0.1, base_conc: 0.1 } }],
    applications: ['Blood bicarbonate buffering', 'Analytical titration assays', 'Wastewater neutralization'],
    quiz: {
      question: 'When a weak acid is titrated halfway to equivalence (V = ½ V_eq), what does the solution pH equal?',
      options: ['pKa of the weak acid', '7.00 always', '14.00', '0.00'],
      correctIndex: 0,
      explanation: 'At half-equivalence [A⁻] = [HA], so log₁₀(1) = 0 and pH = pKa.',
    },
  },
  cell_3d: {
    title: '3D Cellular Architecture & Organelles',
    summary: 'Explore eukaryotic animal, plant, and prokaryotic cells in interactive 3D WebGL, inspecting organelle roles and surface-area-to-volume scaling.',
    equations: ['\\frac{\\text{SA}}{V} = \\frac{4\\pi R^2}{\\frac{4}{3}\\pi R^3} = \\frac{3}{R}'],
    derivationSteps: [
      'Compare eukaryotic animal, plant, and prokaryotic organelle compartmentalization in 3D coordinates.',
      'Compute surface-area-to-volume ratio 3/R to quantify diffusion efficiency as cell scale changes.',
    ],
    variables: [{ symbol: 'SA/V', meaning: 'Surface area to volume transport ratio', unit: '1/μm' }],
    experiments: [{ label: 'Plant Cell Chloroplasts', description: 'Switch to Eukaryotic Plant Cell to inspect central vacuole and chloroplasts.', params: { cell_type: 'eukaryote_plant', cell_scale: 1.0 } }],
    applications: ['Microscopy & cell biology', 'Drug membrane transport', 'Bioenergetics'],
    quiz: {
      question: 'Why are individual biological cells typically microscopic (1–50 μm)?',
      options: ['Larger radii lower SA/V, slowing nutrient & waste diffusion relative to volume', 'DNA cannot fit in larger cells', 'Water boils at larger sizes', 'Membranes lose color'],
      correctIndex: 0,
      explanation: 'Surface area scales as R² while metabolic demand (volume) scales as R³.',
    },
  },
  dna_protein_3d: {
    title: '3D B-DNA Double Helix & Protein α-Helix',
    summary: 'Constructs 3D macromolecular coordinates for Watson-Crick A-T/G-C base-paired B-DNA and i → i+4 hydrogen-bonded protein α-helices.',
    equations: ['\\text{Pitch} = \\frac{360^\\circ}{\\Delta\\theta} \\times \\text{rise}'],
    derivationSteps: [
      'Generate helical sugar-phosphate backbone coordinates with major/minor groove phase asymmetry.',
      'Pair complementary A-T / G-C bases (or i → i+4 backbone hydrogen bonds for protein α-helices).',
    ],
    variables: [{ symbol: 'Δθ', meaning: 'Helical twist angle per base pair', unit: 'deg' }],
    experiments: [{ label: 'Protein α-Helix', description: 'Switch to Protein α-Helix to view backbone hydrogen bonds.', params: { bio_mode: 'protein_helix', base_pairs: 20 } }],
    applications: ['Genomics & CRISPR target design', 'Protein folding & AlphaFold structural biology'],
    quiz: {
      question: 'In a protein α-helix, each backbone carbonyl C=O forms a stabilizing hydrogen bond with the N-H group located:',
      options: ['4 residues ahead (i → i + 4)', '1 residue ahead', 'On a different chromosome', '100 residues away'],
      correctIndex: 0,
      explanation: 'The i → i+4 hydrogen bond pattern creates the classic 3.6-residue-per-turn α-helix.',
    },
  },
};
