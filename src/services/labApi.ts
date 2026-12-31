import type {
  ExportFormat,
  HealthResponse,
  PeriodicElement,
  SandboxResult,
  SimulationPayload,
} from '../types/lab';

export async function fetchHealth(): Promise<HealthResponse> {
  const res = await fetch('/api/health');
  if (!res.ok) {
    throw new Error(`Health check failed (${res.status})`);
  }
  return res.json();
}

export async function fetchPeriodicTable(): Promise<PeriodicElement[]> {
  const res = await fetch('/api/periodic-table');
  if (!res.ok) {
    throw new Error(`Periodic table fetch failed (${res.status})`);
  }
  const data = await res.json();
  return data.elements || [];
}

export async function balanceChemicalEquation(
  equation: string,
): Promise<{ balanced_equation: string }> {
  const res = await fetch('/api/balance-equation', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ equation }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Balance failed (${res.status})`);
  }
  return res.json();
}

export async function computeSimulation(
  module: string,
  subtype: string,
  params: Record<string, unknown>,
  t = 0,
): Promise<SimulationPayload> {
  const res = await fetch('/api/compute', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ module, subtype, params, t }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Backend compute failed (${res.status})`);
  }
  return res.json();
}

export async function compareSimulation(
  module: string,
  subtype: string,
  paramsA: Record<string, unknown>,
  paramsB: Record<string, unknown>,
  t = 0,
): Promise<{ a: SimulationPayload; b: SimulationPayload }> {
  const res = await fetch('/api/compare', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ module, subtype, params_a: paramsA, params_b: paramsB, t }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Comparison compute failed (${res.status})`);
  }
  return res.json();
}

export async function exportSimulationFile(
  module: string,
  subtype: string,
  params: Record<string, unknown>,
  format: ExportFormat,
  t = 0,
): Promise<{ blob: Blob; filename: string }> {
  const res = await fetch('/api/export', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ module, subtype, params, format, t }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Export failed (${res.status})`);
  }
  const disposition = res.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="([^"]+)"/);
  const filename = match ? match[1] : `lab_${module}_${subtype}.${format}`;
  const blob = await res.blob();
  return { blob, filename };
}

export async function executeSandbox(code: string): Promise<SandboxResult> {
  const res = await fetch('/api/sandbox/execute', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Sandbox request failed (${res.status})`);
  }
  return res.json();
}

export function getWebSocketUrl(): string {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws/sim`;
}
