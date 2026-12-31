export type LabModule =
  | 'mathematics'
  | 'physics'
  | 'waves'
  | 'fractals'
  | 'chemistry'
  | 'sandbox';

export type NonSandboxModule = Exclude<LabModule, 'sandbox'>;

export type ExportFormat = 'png' | 'jpg' | 'svg' | 'gif' | 'csv' | 'mp4';

export type ConnectionState = 'connecting' | 'connected' | 'disconnected' | 'error';

export type ColormapName = 'viridis' | 'coolwarm' | 'plasma';

export interface SliderControl {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  unit?: string;
  defaultValue: number;
}

export interface SelectOption {
  value: string;
  label: string;
}

export interface SubtypeConfig {
  id: string;
  label: string;
  description: string;
  supportsAnimation: boolean;
  supportsFormula?: boolean;
  defaultFormula?: string;
  formulaPresets?: { label: string; formula: string }[];
  sliders: SliderControl[];
  selects?: {
    key: string;
    label: string;
    defaultValue: string;
    options: SelectOption[];
  }[];
  supportsEquationBalance?: boolean;
}

export interface PeriodicElement {
  z: number;
  symbol: string;
  name: string;
  mass: number;
  category: string;
  period: number;
  group: number;
  electronegativity: number | null;
  electron_config: string;
  shells: number[];
  block: string;
}

export interface SimulationPayload {
  mode: string;
  subtype?: string;
  ode_system?: string;
  t?: number;
  formula?: string;
  latex?: string;
  derivative_latex?: string;
  partial_x_latex?: string;
  partial_y_latex?: string;
  x?: number[];
  y?: Array<number | null> | number[];
  dy?: Array<number | null>;
  z?: number[][];
  cross_section?: number[];
  roots?: number[];
  extrema?: { x: number; y: number; kind: string }[];
  x0?: number;
  fx0?: number | null;
  order?: number;
  vectors?: number[][];
  path?: [number, number][];
  trajectories?: [number, number][][];
  equilibrium?: [number, number];
  tracer?: [number, number];
  fft_freqs?: number[];
  fft_mag?: number[];
  prob?: number[];
  re_psi?: number[];
  barrier?: number[];
  barrier_height?: number;
  joints?: [number, number][];
  twin_joints?: [number, number][];
  masses?: number[];
  trail?: number[][];
  twin_trail?: number[][];
  bodies?: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    mass: number;
    trail: [number, number][];
  }[];
  particles?: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    charge: number;
  }[];
  sources?: { x: number; y: number; q: number }[];
  probes?: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    q: number;
    m: number;
    trail: [number, number][];
  }[];
  current?: [number, number, number];
  image_base64?: string;
  width?: number;
  height?: number;
  molecule?: string;
  name?: string;
  geometry?: string;
  atoms?: {
    id: number;
    element: string;
    x: number;
    y: number;
    z: number;
    radius: number;
    color: string;
    mass?: number;
    partial_q?: number;
  }[];
  bonds?: [number, number, number][];
  quantum_numbers?: { n: number; l: number; m: number };
  points?: [number, number, number][];
  twin_points?: [number, number, number][];
  phases?: number[];
  v_mp?: number;
  v_avg?: number;
  v_rms?: number;
  v_act?: number;
  reactive_pct?: number;
  // Advanced Math fields
  vc_mode?: string;
  matrix?: number[][];
  unit_circle?: [number, number][];
  transformed_ellipse?: [number, number][];
  parallelogram?: [number, number][];
  grid_lines?: [number, number][][];
  basis_i?: [number, number];
  basis_j?: [number, number];
  eigenvectors?: { lambda: number; vec: number[] }[];
  base_vertices?: [number, number, number][];
  transformed_vertices?: [number, number, number][];
  edges?: [number, number][];
  faces?: number[][];
  vertices?: [number, number, number][];
  basis_vectors?: { label: string; vec: [number, number, number]; color: string }[];
  scatter?: number[][];
  fn_name?: string;
  grid_z?: [number, number][][];
  grid_w?: (number[] | null)[][];
  conic_kind?: string;
  curve_points?: ([number, number] | null)[];
  focus?: [number, number];
  directrix?: [number, number][];
  fib_ratios?: number[];
  gap_x?: number[];
  gap_y?: number[];
  solid_type?: string;
  // Advanced Physics fields
  optics_mode?: string;
  incident_ray?: [number, number][];
  reflected_ray?: [number, number][];
  refracted_ray?: [number, number][] | null;
  tir?: boolean;
  n1?: number;
  n2?: number;
  focal_length?: number;
  object?: { x: number; h: number };
  image?: { x: number; h: number };
  rays?: [number, number][][];
  prism_vertices?: [number, number][];
  prism_rays?: { wavelength_nm: number; color: string; n: number; points: [number, number][]; tir?: boolean }[];
  tracers?: [number, number][];
  circuit_mode?: string;
  beta?: number;
  gamma?: number;
  ct_prime_axis?: [number, number][];
  x_prime_axis?: [number, number][];
  hyperbola?: [number, number][];
  worldlines?: [number, number][][];
  event?: [number, number];
  pulse_ct?: number;
  source?: [number, number];
  mach?: number;
  wavefronts?: { cx: number; cy: number; r: number }[];
  nt_mode?: string;
  // Advanced Chem & Bio fields
  atomic_number?: number;
  symbol?: string;
  mass?: number;
  category?: string;
  period?: number;
  group?: number;
  electronegativity?: number | null;
  electron_config?: string;
  subshells?: { orbital: string; n: number; cap: number; block: string; electrons: number }[];
  shells?: number[];
  balanced_equation?: string;
  limiting_reagent?: string;
  conc_b?: number[];
  reactants?: string[];
  products?: string[];
  v_eq?: number;
  ph_eq?: number;
  cell_type?: string;
  membrane_radius?: number;
  membrane_color?: string;
  organelles?: { name: string; x: number; y: number; z: number; r: number; color: string; role: string }[];
  bio_mode?: string;
  bounds?: Record<string, number>;
  metrics?: Record<string, number | string | null>;
}

export interface SandboxResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  image_base64: string | null;
  error: string | null;
  elapsed_ms: number;
}

export interface HealthResponse {
  status: string;
  backend: string;
  libraries: Record<string, string>;
}

export interface SavedSimulationConfig {
  id: string;
  name: string;
  module: NonSandboxModule;
  subtype: string;
  params: Record<string, number | string>;
  savedAt: string;
}

export interface LearningContent {
  title: string;
  summary: string;
  equations: string[];
  derivationSteps: string[];
  variables: { symbol: string; meaning: string; unit: string }[];
  experiments: { label: string; description: string; params: Record<string, number | string> }[];
  applications: string[];
  quiz: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}
