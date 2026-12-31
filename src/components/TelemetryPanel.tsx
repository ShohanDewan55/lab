import { Download, Table2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { SimulationPayload } from '../types/lab';
import { formatMetricValue } from '../utils/canvasMath';
import { MathText } from './MathText';

interface TelemetryPanelProps {
  payload: SimulationPayload | null;
  payloadB?: SimulationPayload | null;
  compareMode?: boolean;
  onExportCsv: () => void;
}

export function TelemetryPanel({
  payload,
  payloadB,
  compareMode = false,
  onExportCsv,
}: TelemetryPanelProps) {
  const [showTable, setShowTable] = useState(false);

  const tableRows = useMemo(() => {
    if (!payload) return { headers: [] as string[], rows: [] as (string | number)[][] };

    if (Array.isArray(payload.x) && Array.isArray(payload.y) && !Array.isArray(payload.z)) {
      const headers = ['Index', 'x', 'y', ...(Array.isArray(payload.dy) ? ['secondary'] : [])];
      const rows = payload.x.slice(0, 60).map((xv, i) => {
        const yv = payload.y![i];
        const row: (string | number)[] = [
          i,
          Number(xv).toFixed(4),
          yv === null || yv === undefined ? '—' : Number(yv).toFixed(4),
        ];
        if (Array.isArray(payload.dy)) {
          const dv = payload.dy[i];
          row.push(dv === null || dv === undefined ? '—' : Number(dv).toFixed(4));
        }
        return row;
      });
      return { headers, rows };
    }
    if (Array.isArray(payload.atoms)) {
      return {
        headers: ['ID', 'Element', 'X', 'Y', 'Z', 'Radius'],
        rows: payload.atoms.slice(0, 48).map((a) => [
          a.id,
          a.element,
          a.x.toFixed(3),
          a.y.toFixed(3),
          a.z.toFixed(3),
          a.radius.toFixed(2),
        ]),
      };
    }
    if (Array.isArray(payload.organelles)) {
      return {
        headers: ['Organelle', 'X', 'Y', 'Z', 'Radius', 'Biological Role'],
        rows: payload.organelles.map((o) => [
          o.name,
          o.x.toFixed(2),
          o.y.toFixed(2),
          o.z.toFixed(2),
          o.r.toFixed(2),
          o.role,
        ]),
      };
    }
    if (Array.isArray(payload.bodies)) {
      return {
        headers: ['Body', 'X', 'Y', 'Vx', 'Vy', 'Mass'],
        rows: payload.bodies.map((b, i) => [
          `Body ${i}`,
          b.x.toFixed(3),
          b.y.toFixed(3),
          b.vx.toFixed(3),
          b.vy.toFixed(3),
          b.mass.toFixed(2),
        ]),
      };
    }
    if (payload.metrics) {
      return {
        headers: ['Measurement', 'Value'],
        rows: Object.entries(payload.metrics).map(([k, v]) => [k.replace(/_/g, ' '), formatMetricValue(v)]),
      };
    }
    return { headers: [], rows: [] };
  }, [payload]);

  if (!payload) return null;

  const metrics = payload.metrics ? Object.entries(payload.metrics) : [];
  const metricsB = compareMode && payloadB?.metrics ? payloadB.metrics : null;
  const isTaylor = payload.mode === 'math_taylor';
  const isOde = payload.mode === 'math_ode';
  const fidelityLabel =
    payload.mode === 'bio_cell_3d' || payload.mode === 'bio_dna_protein_3d'
      ? 'Educational 3D Schematic'
      : payload.mode === 'math_2d' ||
          payload.mode === 'math_taylor' ||
          payload.mode === 'chemistry_reaction_balance' ||
          payload.mode === 'chemistry_stoichiometry' ||
          payload.mode === 'chemistry_periodic'
        ? 'Exact Symbolic / Analytical'
        : 'Numerical Solver (SciPy / NumPy)';

  return (
    <section
      aria-label="Simulation Telemetry"
      className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Backend Telemetry &amp; Symbolic Analysis
          </h3>
          <span className="text-[11px] font-mono text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
            {fidelityLabel}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {payload.name && (
            <span className="text-xs font-medium text-slate-700">
              {[
                payload.formula
                  ? `${payload.name} (${payload.formula})`
                  : payload.symbol
                    ? `${payload.name} (${payload.symbol})`
                    : payload.name,
                payload.geometry,
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowTable((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors ${
              showTable
                ? 'bg-sky-600 text-white border-sky-600'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showTable ? 'Hide Data Table' : 'Data Table'}</span>
          </button>
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md transition-colors"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      {(payload.latex || payload.derivative_latex || payload.partial_x_latex) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 bg-slate-50 border border-slate-200 rounded-lg">
          {payload.latex && (
            <div className="min-w-0 overflow-x-auto">
              <div className="text-[11px] uppercase tracking-wider text-slate-500 mb-1">
                {isOde ? 'Differential System' : 'Governing Equation'}
              </div>
              <div className="text-sm text-slate-900">
                <MathText latex={payload.latex} />
              </div>
            </div>
          )}
          {payload.derivative_latex && (
            <div className="min-w-0 overflow-x-auto">
              <div className="text-[11px] uppercase tracking-wider text-slate-500 mb-1">
                {isTaylor ? `Taylor Polynomial P_${payload.order ?? 5}(x)` : 'Derived / Operator Form'}
              </div>
              <div className="text-sm text-amber-800">
                <MathText latex={payload.derivative_latex} />
              </div>
            </div>
          )}
          {payload.partial_x_latex && (
            <div className="min-w-0 md:col-span-2 overflow-x-auto">
              <div className="text-[11px] uppercase tracking-wider text-slate-500 mb-1">
                Partial Derivatives ∂z/∂x, ∂z/∂y
              </div>
              <div className="text-xs font-mono text-slate-800">
                ∂x: {payload.partial_x_latex} · ∂y: {payload.partial_y_latex}
              </div>
            </div>
          )}
        </div>
      )}

      {metrics.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {metrics.map(([key, val]) => (
            <div key={key} className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="text-[11px] uppercase tracking-wider text-slate-500 truncate">
                {key.replace(/_/g, ' ')}
              </div>
              <div className="text-base font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                {formatMetricValue(val)}
              </div>
              {metricsB && key in metricsB && (
                <div className="text-[11px] font-mono tabular-nums text-amber-700 mt-0.5">
                  B: {formatMetricValue(metricsB[key])}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {payload.roots && payload.roots.length > 0 && (
        <div className="text-xs font-mono tabular-nums text-slate-600">
          Detected Zero Crossings (Brentq x): {payload.roots.slice(0, 8).join(', ')}
        </div>
      )}
      {payload.extrema && payload.extrema.length > 0 && (
        <div className="text-xs font-mono tabular-nums text-slate-600">
          Critical Extrema:{' '}
          {payload.extrema
            .slice(0, 5)
            .map((e) => `${e.kind}(${e.x.toFixed(2)}, ${e.y.toFixed(2)})`)
            .join(' · ')}
        </div>
      )}

      {showTable && tableRows.rows.length > 0 && (
        <div
          data-testid="telemetry-data-table"
          className="border border-slate-200 rounded-lg overflow-auto max-h-60"
        >
          <table className="w-full text-left border-collapse text-xs font-mono tabular-nums">
            <thead className="bg-slate-100 text-slate-600 sticky top-0">
              <tr>
                {tableRows.headers.map((h) => (
                  <th key={h} className="px-3 py-2 border-b border-slate-200 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableRows.rows.map((row, idx) => (
                <tr key={idx} className="odd:bg-white even:bg-slate-50/70">
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-3 py-1.5 border-b border-slate-100 text-slate-800">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
