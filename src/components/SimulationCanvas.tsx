import {
  AlertCircle,
  Grid,
  Layers,
  Loader2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ColormapName, SimulationPayload } from '../types/lab';
import { heatColor, projectPoint3D } from '../utils/canvasMath';
import { PeriodicTableInteractive } from './PeriodicTableInteractive';
import { ThreeViewport } from './ThreeViewport';

interface SimulationCanvasProps {
  payload: SimulationPayload | null;
  payloadB?: SimulationPayload | null;
  compareMode?: boolean;
  loading: boolean;
  error: string | null;
  isFullscreen?: boolean;
  onFractalZoom?: (cx: number, cy: number, zoomIn: boolean) => void;
  onSelectAtomicNumber?: (z: number) => void;
}

const THREE_MODES = new Set([
  'math_3d',
  'wave_2d',
  'physics_lorenz',
  'chemistry_molecule',
  'chemistry_orbital',
  'math_linear_3d',
  'math_geometry_3d',
  'bio_cell_3d',
  'bio_dna_protein_3d',
]);

const OVERLAYABLE_1D_MODES = new Set([
  'math_2d',
  'math_taylor',
  'math_prob_dist',
  'math_prime_gaps',
  'physics_heat_1d',
  'physics_circuit',
  'physics_sound_resonance',
  'chemistry_stoichiometry',
  'chemistry_ph',
  'chemistry_kinetics',
  'wave_1d',
  'wave_tunneling',
]);

function mapColor(t: number, cmap: ColormapName): string {
  const c = Math.max(0, Math.min(1, t));
  if (cmap === 'coolwarm') return heatColor(c, true);
  if (cmap === 'plasma') {
    const r = Math.round(13 + 240 * Math.pow(c, 0.78));
    const g = Math.round(Math.max(0, Math.min(255, 220 * Math.pow(c, 2.05))));
    const b = Math.round(Math.max(0, Math.min(255, 135 + 115 * Math.sin(c * Math.PI) - 155 * c)));
    return `rgb(${r}, ${g}, ${b})`;
  }
  return heatColor(c, false);
}

interface StageCanvas2DProps {
  payload: SimulationPayload;
  overlayPayload?: SimulationPayload | null;
  colormap: ColormapName;
  showCrossSection: boolean;
  zoom: number;
  pan: { x: number; y: number };
  heightPx: number;
  onPanChange: (next: { x: number; y: number }) => void;
  onFractalZoom?: (cx: number, cy: number, zoomIn: boolean) => void;
}

function StageCanvas2D({
  payload,
  overlayPayload,
  colormap,
  showCrossSection,
  zoom,
  pan,
  heightPx,
  onPanChange,
  onFractalZoom,
}: StageCanvas2DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [probe, setProbe] = useState<{ x: number; y: number } | null>(null);
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });
  const boundsRef = useRef<{ xMin: number; xMax: number; yMin: number; yMax: number; pw: number; ph: number; padL: number; padT: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !payload || payload.mode === 'fractal' || payload.mode === 'math_complex_domain') return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width));
    const h = Math.max(240, Math.round(rect.height));

    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#090E17';
    ctx.fillRect(0, 0, w, h);

    const drawGrid = (rawXMin: number, rawXMax: number, rawYMin: number, rawYMax: number, xLabel = '', yLabel = '') => {
      const cxMid = (rawXMin + rawXMax) * 0.5 + pan.x;
      const cyMid = (rawYMin + rawYMax) * 0.5 + pan.y;
      const hx = ((rawXMax - rawXMin) * 0.5) / Math.max(0.25, zoom);
      const hy = ((rawYMax - rawYMin) * 0.5) / Math.max(0.25, zoom);
      const xMin = cxMid - hx;
      const xMax = cxMid + hx;
      const yMin = cyMid - hy;
      const yMax = cyMid + hy;

      const padL = 54;
      const padR = 24;
      const padT = 24;
      const padB = 36;
      const pw = w - padL - padR;
      const ph = h - padT - padB;
      const toX = (xv: number) => padL + ((xv - xMin) / (xMax - xMin)) * pw;
      const toY = (yv: number) => padT + ph - ((yv - yMin) / (yMax - yMin)) * ph;
      boundsRef.current = { xMin, xMax, yMin, yMax, pw, ph, padL, padT };

      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 8; i++) {
        const gx = padL + (pw * i) / 8;
        ctx.beginPath();
        ctx.moveTo(gx, padT);
        ctx.lineTo(gx, padT + ph);
        ctx.stroke();

        const gy = padT + (ph * i) / 8;
        ctx.beginPath();
        ctx.moveTo(padL, gy);
        ctx.lineTo(padL + pw, gy);
        ctx.stroke();
      }

      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.4;
      if (yMin <= 0 && yMax >= 0) {
        const y0 = toY(0);
        ctx.beginPath();
        ctx.moveTo(padL, y0);
        ctx.lineTo(padL + pw, y0);
        ctx.stroke();
      }
      if (xMin <= 0 && xMax >= 0) {
        const x0 = toX(0);
        ctx.beginPath();
        ctx.moveTo(x0, padT);
        ctx.lineTo(x0, padT + ph);
        ctx.stroke();
      }

      ctx.fillStyle = '#94A3B8';
      ctx.font = '11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      for (let i = 0; i <= 4; i++) {
        const xv = xMin + ((xMax - xMin) * i) / 4;
        ctx.fillText(Math.abs(xv) >= 100 ? xv.toFixed(0) : xv.toFixed(1), toX(xv), padT + ph + 18);
      }
      ctx.textAlign = 'right';
      for (let i = 0; i <= 4; i++) {
        const yv = yMin + ((yMax - yMin) * i) / 4;
        ctx.fillText(Math.abs(yv) >= 100 ? yv.toFixed(0) : yv.toFixed(1), padL - 8, toY(yv) + 4);
      }
      if (xLabel) {
        ctx.textAlign = 'right';
        ctx.fillStyle = '#64748B';
        ctx.fillText(xLabel, padL + pw, padT + ph + 30);
      }
      if (yLabel) {
        ctx.textAlign = 'left';
        ctx.fillStyle = '#64748B';
        ctx.fillText(yLabel, padL + 6, padT + 12);
      }

      return { padL, padT, pw, ph, toX, toY, xMin, xMax, yMin, yMax };
    };

    const drawProbeCrosshair = (
      g: { padL: number; padT: number; pw: number; ph: number; xMin: number; xMax: number; yMin: number; yMax: number },
    ) => {
      if (!probe || probe.x < g.padL || probe.x > g.padL + g.pw || probe.y < g.padT || probe.y > g.padT + g.ph) {
        return;
      }
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(probe.x, g.padT);
      ctx.lineTo(probe.x, g.padT + g.ph);
      ctx.moveTo(g.padL, probe.y);
      ctx.lineTo(g.padL + g.pw, probe.y);
      ctx.stroke();

      const xVal = g.xMin + ((probe.x - g.padL) / g.pw) * (g.xMax - g.xMin);
      const yVal = g.yMax - ((probe.y - g.padT) / g.ph) * (g.yMax - g.yMin);
      const label = `(${xVal.toFixed(2)}, ${yVal.toFixed(2)})`;
      const tx = Math.min(w - 140, probe.x + 10);
      const ty = Math.max(28, probe.y - 10);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.fillRect(tx - 4, ty - 16, 134, 21);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(label, tx + 2, ty - 1);
    };

    const drawArrow = (x1: number, y1: number, dx: number, dy: number, color: string) => {
      const len = Math.hypot(dx, dy);
      if (len < 1) return;
      const ux = dx / len;
      const uy = dy / len;
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + dx, y1 + dy);
      ctx.stroke();
      const head = 4.8;
      ctx.beginPath();
      ctx.moveTo(x1 + dx, y1 + dy);
      ctx.lineTo(x1 + dx - ux * head - uy * head * 0.55, y1 + dy - uy * head + ux * head * 0.55);
      ctx.lineTo(x1 + dx - ux * head + uy * head * 0.55, y1 + dy - uy * head - ux * head * 0.55);
      ctx.closePath();
      ctx.fill();
    };

    const plotSeries = (
      xs: number[],
      ys: Array<number | null>,
      toX: (x: number) => number,
      toY: (y: number) => number,
      color: string,
      width = 2.4,
      dashed = false,
      yMinClamp = -1e9,
      yMaxClamp = 1e9,
    ) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dashed ? [5, 4] : []);
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < xs.length; i++) {
        const val = ys[i];
        if (val === null || !Number.isFinite(val) || val < yMinClamp || val > yMaxClamp) {
          started = false;
          continue;
        }
        const px = toX(xs[i]);
        const py = toY(val);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
      ctx.setLineDash([]);
    };

    // 1. Existing 2D Math & Taylor
    if ((payload.mode === 'math_2d' || payload.mode === 'math_taylor') && payload.x && payload.y) {
      const isTaylor = payload.mode === 'math_taylor';
      const xs = payload.x;
      const ys = payload.y as Array<number | null>;
      const dys = (payload.dy ?? []) as Array<number | null>;
      const xMin = payload.bounds?.x_min ?? xs[0] ?? -8;
      const xMax = payload.bounds?.x_max ?? xs[xs.length - 1] ?? 8;
      const yCandidates = isTaylor ? ys : [...ys, ...dys];
      if (overlayPayload?.y) {
        yCandidates.push(...(overlayPayload.y as Array<number | null>));
      }
      const allVals = yCandidates.filter((v): v is number => v !== null && Number.isFinite(v));
      let yMin = allVals.length ? Math.min(...allVals) : -2;
      let yMax = allVals.length ? Math.max(...allVals) : 2;
      const span = Math.max(0.5, yMax - yMin);
      yMin -= span * (isTaylor ? 0.35 : 0.14);
      yMax += span * (isTaylor ? 0.35 : 0.14);

      const g = drawGrid(xMin, xMax, yMin, yMax);
      if (dys.length === xs.length) {
        plotSeries(xs, dys, g.toX, g.toY, '#F59E0B', isTaylor ? 2.0 : 1.6, true, yMin - span, yMax + span);
      }
      plotSeries(xs, ys, g.toX, g.toY, '#38BDF8', 2.6, false);

      if (overlayPayload?.x && overlayPayload?.y) {
        plotSeries(overlayPayload.x, overlayPayload.y as Array<number | null>, g.toX, g.toY, '#F43F5E', 2.0, true);
      }

      if (!isTaylor && payload.roots && g.yMin <= 0 && g.yMax >= 0) {
        const y0 = g.toY(0);
        ctx.fillStyle = '#10B981';
        for (const r of payload.roots) {
          ctx.beginPath();
          ctx.arc(g.toX(r), y0, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (!isTaylor && payload.extrema) {
        ctx.fillStyle = '#F43F5E';
        for (const ex of payload.extrema) {
          const exX = g.toX(ex.x);
          const exY = g.toY(ex.y);
          ctx.beginPath();
          if (ex.kind === 'max') {
            ctx.moveTo(exX, exY - 6);
            ctx.lineTo(exX - 5, exY + 4);
            ctx.lineTo(exX + 5, exY + 4);
          } else {
            ctx.moveTo(exX, exY + 6);
            ctx.lineTo(exX - 5, exY - 4);
            ctx.lineTo(exX + 5, exY - 4);
          }
          ctx.closePath();
          ctx.fill();
        }
      }
      if (isTaylor && typeof payload.x0 === 'number' && typeof payload.fx0 === 'number') {
        ctx.fillStyle = '#10B981';
        ctx.beginPath();
        ctx.arc(g.toX(payload.x0), g.toY(payload.fx0), 5.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.font = '11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#38BDF8';
      ctx.fillText('f(x) [A]', g.padL + 10, g.padT + 13);
      if (dys.length > 0) {
        ctx.fillStyle = '#F59E0B';
        ctx.fillText(isTaylor ? `P_${payload.order ?? 5}(x)` : "f'(x)", g.padL + 82, g.padT + 13);
      }
      if (overlayPayload) {
        ctx.fillStyle = '#F43F5E';
        ctx.fillText('Config B', g.padL + 160, g.padT + 13);
      }
      drawProbeCrosshair(g);
      return;
    }

    // 2. Generic Dual-Curve 1D Plots (Probability, Prime Gaps, Heat 1D, Circuits, Sound Resonance, Stoichiometry, Acid-Base pH)
    if (
      (payload.mode === 'math_prob_dist' ||
        payload.mode === 'math_prime_gaps' ||
        payload.mode === 'physics_heat_1d' ||
        payload.mode === 'physics_circuit' ||
        payload.mode === 'physics_sound_resonance' ||
        payload.mode === 'chemistry_stoichiometry' ||
        payload.mode === 'chemistry_ph' ||
        (payload.mode === 'physics_optics' && payload.optics_mode === 'diffraction')) &&
      payload.x &&
      payload.y
    ) {
      const xs = payload.x;
      const ys = payload.y as number[];
      const dys = (payload.dy ?? []) as number[];
      const xMin = xs[0] ?? 0;
      const xMax = xs[xs.length - 1] ?? 10;
      const allY = [...ys];
      if (payload.mode === 'physics_sound_resonance' || payload.mode === 'physics_heat_1d' || payload.mode === 'chemistry_stoichiometry' || payload.mode === 'physics_optics') {
        allY.push(...dys);
      }
      if (overlayPayload?.y) {
        allY.push(...(overlayPayload.y as number[]));
      }
      let yMin = Math.min(...allY);
      let yMax = Math.max(...allY);
      const span = Math.max(0.25, yMax - yMin);
      yMin -= span * 0.12;
      yMax += span * 0.14;

      const g = drawGrid(xMin, xMax, yMin, yMax);
      plotSeries(xs, ys, g.toX, g.toY, '#38BDF8', 2.5, false);

      if (dys.length === xs.length) {
        // Scale secondary curve if its range differs hugely (e.g. CDF vs PDF or current mA vs Voltage)
        const max1 = Math.max(...ys.map((v) => Math.abs(v)), 1e-6);
        const max2 = Math.max(...dys.map((v) => Math.abs(v)), 1e-6);
        const scale2 = payload.mode === 'math_prob_dist' || payload.mode === 'physics_circuit' || payload.mode === 'chemistry_ph' ? max1 / max2 : 1;
        const scaledDy = dys.map((v) => v * scale2);
        plotSeries(xs, scaledDy, g.toX, g.toY, '#F59E0B', 1.8, true);
      }

      if (payload.conc_b && payload.conc_b.length === xs.length) {
        plotSeries(xs, payload.conc_b, g.toX, g.toY, '#10B981', 1.8, false);
      }
      if (overlayPayload?.x && overlayPayload?.y) {
        plotSeries(overlayPayload.x, overlayPayload.y as number[], g.toX, g.toY, '#F43F5E', 2.0, true);
      }

      if (payload.mode === 'chemistry_ph' && typeof payload.v_eq === 'number') {
        const vx = g.toX(payload.v_eq);
        ctx.strokeStyle = '#10B981';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(vx, g.padT);
        ctx.lineTo(vx, g.padT + g.ph);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#10B981';
        ctx.font = '11px "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`V_eq=${payload.v_eq} mL`, vx + 6, g.padT + 26);
      }

      ctx.font = '11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#38BDF8';
      const label1 =
        payload.mode === 'chemistry_ph'
          ? 'pH(V)'
          : payload.mode === 'physics_circuit'
            ? 'V_C / |I|'
            : payload.mode === 'chemistry_stoichiometry'
              ? `[${payload.reactants?.[0] ?? 'A'}]`
              : 'Primary';
      ctx.fillText(label1, g.padL + 10, g.padT + 14);
      if (dys.length > 0) {
        ctx.fillStyle = '#F59E0B';
        const label2 =
          payload.mode === 'chemistry_ph'
            ? 'dpH/dV'
            : payload.mode === 'physics_circuit'
              ? 'I(t) / Phase'
              : payload.mode === 'chemistry_stoichiometry'
                ? `[${payload.products?.[0] ?? 'P'}]`
                : 'Secondary';
        ctx.fillText(label2, g.padL + 95, g.padT + 14);
      }
      if (overlayPayload) {
        ctx.fillStyle = '#F43F5E';
        ctx.fillText('Config B', g.padL + 195, g.padT + 14);
      }
      drawProbeCrosshair(g);
      return;
    }

    // 3. Scalar 2D Grids (Vector Calculus, Fluid Vorticity, 2D Heat Diffusion, 2D Contour Slices)
    if (
      (payload.mode === 'math_vector_calculus' ||
        payload.mode === 'physics_fluid' ||
        payload.mode === 'physics_heat_2d' ||
        payload.mode === 'math_3d' ||
        payload.mode === 'wave_2d') &&
      payload.x &&
      payload.y &&
      payload.z
    ) {
      const xs = payload.x;
      const ys = payload.y as number[];
      const Z = payload.z;
      const nx = xs.length;
      const ny = ys.length;
      const xMin = payload.bounds?.x_min ?? xs[0];
      const xMax = payload.bounds?.x_max ?? xs[nx - 1];
      const yMin = payload.bounds?.y_min ?? ys[0];
      const yMax = payload.bounds?.y_max ?? ys[ny - 1];

      const flat = Z.flat();
      const zMin = Math.min(...flat);
      const zMax = Math.max(...flat);
      const zSpan = Math.max(1e-4, zMax - zMin);

      const g = drawGrid(xMin, xMax, yMin, yMax);
      const cellW = g.pw / Math.max(1, nx - 1);
      const cellH = g.ph / Math.max(1, ny - 1);

      for (let j = 0; j < ny - 1; j++) {
        for (let i = 0; i < nx - 1; i++) {
          const val = Z[j]?.[i] ?? 0;
          const tNorm = (val - zMin) / zSpan;
          ctx.fillStyle = mapColor(tNorm, colormap);
          const sx = g.padL + (i / (nx - 1)) * g.pw;
          const sy = g.padT + g.ph - ((j + 1) / (ny - 1)) * g.ph;
          ctx.fillRect(sx, sy, cellW + 0.8, cellH + 0.8);
        }
      }

      if (payload.vectors) {
        for (const [vx, vy, u, v] of payload.vectors) {
          const mag = Math.hypot(u, v) || 1;
          const scale = Math.min(18, mag * 8);
          drawArrow(g.toX(vx), g.toY(vy), (u / mag) * scale, -(v / mag) * scale, 'rgba(248, 250, 252, 0.78)');
        }
      }

      if (payload.path && payload.path.length > 1) {
        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        payload.path.forEach((pt, idx) => {
          const px = g.toX(pt[0]);
          const py = g.toY(pt[1]);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.stroke();
      }

      if (payload.tracers) {
        ctx.fillStyle = '#F8FAFC';
        for (const tr of payload.tracers) {
          ctx.beginPath();
          ctx.arc(g.toX(tr[0]), g.toY(tr[1]), 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (showCrossSection) {
        const midRow = Z[Math.floor(ny / 2)] || [];
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.5)';
        ctx.setLineDash([4, 4]);
        const midY = g.padT + g.ph * 0.5;
        ctx.beginPath();
        ctx.moveTo(g.padL, midY);
        ctx.lineTo(g.padL + g.pw, midY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = '#22D3EE';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        midRow.forEach((zv, i) => {
          const px = g.padL + (i / Math.max(1, midRow.length - 1)) * g.pw;
          const py = g.padT + g.ph - ((zv - zMin) / zSpan) * (g.ph * 0.35) - 12;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      }

      drawProbeCrosshair(g);
      return;
    }

    // 4. 2D Linear Algebra Matrix Transformation
    if (payload.mode === 'math_linear_2d' && payload.unit_circle && payload.transformed_ellipse) {
      const b = payload.bounds ?? { x_min: -4, x_max: 4, y_min: -4, y_max: 4 };
      const g = drawGrid(b.x_min, b.x_max, b.y_min, b.y_max);

      for (const ln of payload.grid_lines ?? []) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(g.toX(ln[0][0]), g.toY(ln[0][1]));
        ctx.lineTo(g.toX(ln[1][0]), g.toY(ln[1][1]));
        ctx.stroke();
      }

      if (payload.parallelogram) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        payload.parallelogram.forEach((pt, i) => {
          if (i === 0) ctx.moveTo(g.toX(pt[0]), g.toY(pt[1]));
          else ctx.lineTo(g.toX(pt[0]), g.toY(pt[1]));
        });
        ctx.fill();
        ctx.stroke();
      }

      ctx.strokeStyle = '#64748B';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      payload.unit_circle.forEach((pt, i) => {
        if (i === 0) ctx.moveTo(g.toX(pt[0]), g.toY(pt[1]));
        else ctx.lineTo(g.toX(pt[0]), g.toY(pt[1]));
      });
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      payload.transformed_ellipse.forEach((pt, i) => {
        if (i === 0) ctx.moveTo(g.toX(pt[0]), g.toY(pt[1]));
        else ctx.lineTo(g.toX(pt[0]), g.toY(pt[1]));
      });
      ctx.stroke();

      const ox = g.toX(0);
      const oy = g.toY(0);
      if (payload.basis_i) {
        drawArrow(ox, oy, g.toX(payload.basis_i[0]) - ox, g.toY(payload.basis_i[1]) - oy, '#F43F5E');
      }
      if (payload.basis_j) {
        drawArrow(ox, oy, g.toX(payload.basis_j[0]) - ox, g.toY(payload.basis_j[1]) - oy, '#10B981');
      }
      for (const eig of payload.eigenvectors ?? []) {
        const vx = eig.vec[0] * eig.lambda;
        const vy = eig.vec[1] * eig.lambda;
        drawArrow(ox, oy, g.toX(vx) - ox, g.toY(vy) - oy, '#F59E0B');
      }
      drawProbeCrosshair(g);
      return;
    }

    // 5. Regression & Correlation
    if (payload.mode === 'math_regression' && payload.scatter && payload.x && payload.y) {
      const sc = payload.scatter;
      const xs = sc.map((p) => p[0]);
      const ys = sc.map((p) => p[1]);
      const xMin = Math.min(...xs) - 0.4;
      const xMax = Math.max(...xs) + 0.4;
      const yMin = Math.min(...ys) - 0.8;
      const yMax = Math.max(...ys) + 0.8;
      const g = drawGrid(xMin, xMax, yMin, yMax);

      // Residual vertical error lines
      const x0 = payload.x[0];
      const x1 = payload.x[payload.x.length - 1];
      const y0 = (payload.y as number[])[0];
      const y1 = (payload.y as number[])[payload.y.length - 1];
      const slope = (y1 - y0) / (x1 - x0 || 1);
      const intercept = y0 - slope * x0;

      ctx.strokeStyle = 'rgba(244, 63, 94, 0.35)';
      ctx.lineWidth = 1;
      for (const [px, py] of sc) {
        const yhat = slope * px + intercept;
        ctx.beginPath();
        ctx.moveTo(g.toX(px), g.toY(py));
        ctx.lineTo(g.toX(px), g.toY(yhat));
        ctx.stroke();
      }

      ctx.fillStyle = '#38BDF8';
      for (const [px, py] of sc) {
        ctx.beginPath();
        ctx.arc(g.toX(px), g.toY(py), 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      plotSeries(payload.x, payload.y as number[], g.toX, g.toY, '#F59E0B', 2.5, false);
      drawProbeCrosshair(g);
      return;
    }

    // 6. Monte Carlo Pi
    if (payload.mode === 'math_monte_carlo' && payload.scatter) {
      const g = drawGrid(-1.15, 1.15, -1.15, 1.15);
      for (const [px, py, inside] of payload.scatter) {
        ctx.fillStyle = inside ? 'rgba(16, 185, 129, 0.85)' : 'rgba(244, 63, 94, 0.78)';
        ctx.beginPath();
        ctx.arc(g.toX(px), g.toY(py), 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 1.6;
      const rx = Math.abs(g.toX(1) - g.toX(0));
      const ry = Math.abs(g.toY(0) - g.toY(1));
      ctx.beginPath();
      ctx.ellipse(g.toX(0), g.toY(0), rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      drawProbeCrosshair(g);
      return;
    }

    // 7. Random Walk & Conformal Grid Mapping & Conic Sections & Number Theory
    if (payload.mode === 'math_random_walk' && payload.trajectories) {
      const b = payload.bounds ?? { x_min: -12, x_max: 12, y_min: -12, y_max: 12 };
      const g = drawGrid(b.x_min, b.x_max, b.y_min, b.y_max);
      const cols = ['#38BDF8', '#F59E0B', '#10B981', '#EC4899', '#A855F7', '#22D3EE'];
      payload.trajectories.forEach((tr, idx) => {
        ctx.strokeStyle = cols[idx % cols.length];
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        tr.forEach((pt, j) => {
          if (j === 0) ctx.moveTo(g.toX(pt[0]), g.toY(pt[1]));
          else ctx.lineTo(g.toX(pt[0]), g.toY(pt[1]));
        });
        ctx.stroke();
      });
      drawProbeCrosshair(g);
      return;
    }

    if (payload.mode === 'math_conformal' && payload.grid_w) {
      const b = 4.2;
      const g = drawGrid(-b, b, -b, b);
      payload.grid_w.forEach((line, idx) => {
        ctx.strokeStyle = idx % 2 === 0 ? '#38BDF8' : '#F59E0B';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        let started = false;
        for (const pt of line) {
          if (!pt) {
            started = false;
            continue;
          }
          const px = g.toX(pt[0]);
          const py = g.toY(pt[1]);
          if (!started) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
        }
        ctx.stroke();
      });
      drawProbeCrosshair(g);
      return;
    }

    if (payload.mode === 'math_conic' && payload.curve_points) {
      const b = payload.bounds ?? { x_min: -6, x_max: 6, y_min: -6, y_max: 6 };
      const g = drawGrid(b.x_min, b.x_max, b.y_min, b.y_max);
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      let started = false;
      for (const pt of payload.curve_points) {
        if (!pt) {
          started = false;
          continue;
        }
        const px = g.toX(pt[0]);
        const py = g.toY(pt[1]);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
      if (payload.directrix && payload.directrix.length === 2) {
        ctx.strokeStyle = '#10B981';
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(g.toX(payload.directrix[0][0]), g.toY(payload.directrix[0][1]));
        ctx.lineTo(g.toX(payload.directrix[1][0]), g.toY(payload.directrix[1][1]));
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(g.toX(0), g.toY(0), 5.5, 0, Math.PI * 2);
      ctx.fill();
      drawProbeCrosshair(g);
      return;
    }

    if (payload.mode === 'math_number_theory' && payload.points) {
      const b = payload.bounds ?? { x_min: -20, x_max: 20, y_min: -20, y_max: 20 };
      const g = drawGrid(b.x_min, b.x_max, b.y_min, b.y_max);
      ctx.fillStyle = '#38BDF8';
      for (const pt of payload.points) {
        ctx.beginPath();
        ctx.arc(g.toX(pt[0]), g.toY(pt[1]), payload.nt_mode === 'fibonacci_golden' ? 3.2 : 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#F59E0B';
      for (const pt of payload.twin_points ?? []) {
        ctx.beginPath();
        ctx.arc(g.toX(pt[0]), g.toY(pt[1]), 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      drawProbeCrosshair(g);
      return;
    }

    // 8. Optics (Refraction & Thin Lens)
    if (payload.mode === 'physics_optics') {
      const b = payload.bounds ?? { x_min: -5, x_max: 5, y_min: -4, y_max: 4 };
      const g = drawGrid(b.x_min, b.x_max, b.y_min, b.y_max);

      if (payload.optics_mode === 'refraction') {
        // Medium 2 shaded region (y < 0)
        const yZero = g.toY(0);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.fillRect(g.padL, yZero, g.pw, g.padT + g.ph - yZero);
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(g.padL, yZero);
        ctx.lineTo(g.padL + g.pw, yZero);
        ctx.stroke();

        // Normal line
        ctx.strokeStyle = '#64748B';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(g.toX(0), g.padT);
        ctx.lineTo(g.toX(0), g.padT + g.ph);
        ctx.stroke();
        ctx.setLineDash([]);

        if (payload.incident_ray) {
          const [p1, p2] = payload.incident_ray;
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(g.toX(p1[0]), g.toY(p1[1]));
          ctx.lineTo(g.toX(p2[0]), g.toY(p2[1]));
          ctx.stroke();
        }
        if (payload.reflected_ray) {
          const [p1, p2] = payload.reflected_ray;
          ctx.strokeStyle = '#F59E0B';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(g.toX(p1[0]), g.toY(p1[1]));
          ctx.lineTo(g.toX(p2[0]), g.toY(p2[1]));
          ctx.stroke();
        }
        if (payload.refracted_ray) {
          const [p1, p2] = payload.refracted_ray;
          ctx.strokeStyle = '#10B981';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(g.toX(p1[0]), g.toY(p1[1]));
          ctx.lineTo(g.toX(p2[0]), g.toY(p2[1]));
          ctx.stroke();
        }
        ctx.font = '12px "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#CBD5E1';
        ctx.fillText(`n₁ = ${payload.n1 ?? 1.0}`, g.padL + 12, g.padT + 20);
        ctx.fillText(`n₂ = ${payload.n2 ?? 1.52}${payload.tir ? ' (TOTAL INTERNAL REFLECTION)' : ''}`, g.padL + 12, yZero + 22);
      } else if (payload.optics_mode === 'thin_lens') {
        // Lens at x = 0
        ctx.strokeStyle = '#22D3EE';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(g.toX(0), g.padT + 14);
        ctx.lineTo(g.toX(0), g.padT + g.ph - 14);
        ctx.stroke();

        // Focal points
        const f = payload.focal_length ?? 2.0;
        ctx.fillStyle = '#F59E0B';
        for (const fx of [-f, f]) {
          ctx.beginPath();
          ctx.arc(g.toX(fx), g.toY(0), 4.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Principal rays
        for (const ray of payload.rays ?? []) {
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.8)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ray.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(g.toX(pt[0]), g.toY(pt[1]));
            else ctx.lineTo(g.toX(pt[0]), g.toY(pt[1]));
          });
          ctx.stroke();
        }

        if (payload.object) {
          drawArrow(g.toX(payload.object.x), g.toY(0), 0, g.toY(payload.object.h) - g.toY(0), '#38BDF8');
        }
        if (payload.image && Math.abs(payload.image.x) < 20) {
          drawArrow(g.toX(payload.image.x), g.toY(0), 0, g.toY(payload.image.h) - g.toY(0), '#10B981');
        }
      } else if (payload.optics_mode === 'prism') {
        const verts = payload.prism_vertices ?? [];
        if (verts.length === 3) {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          verts.forEach((pt, i) => {
            if (i === 0) ctx.moveTo(g.toX(pt[0]), g.toY(pt[1]));
            else ctx.lineTo(g.toX(pt[0]), g.toY(pt[1]));
          });
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        const rays = payload.prism_rays ?? [];
        if (rays.length > 0 && rays[0].points.length >= 2) {
          const [s, p1] = rays[0].points;
          ctx.strokeStyle = '#F8FAFC';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(g.toX(s[0]), g.toY(s[1]));
          ctx.lineTo(g.toX(p1[0]), g.toY(p1[1]));
          ctx.stroke();
        }
        for (const r of rays) {
          if (r.points.length < 4) continue;
          ctx.strokeStyle = r.color;
          ctx.lineWidth = 2.1;
          ctx.beginPath();
          ctx.moveTo(g.toX(r.points[1][0]), g.toY(r.points[1][1]));
          ctx.lineTo(g.toX(r.points[2][0]), g.toY(r.points[2][1]));
          ctx.lineTo(g.toX(r.points[3][0]), g.toY(r.points[3][1]));
          ctx.stroke();
        }
      }
      drawProbeCrosshair(g);
      return;
    }

    // 9. Special Relativity Minkowski Spacetime
    if (payload.mode === 'physics_relativity') {
      const b = payload.bounds ?? { x_min: -5, x_max: 5, y_min: -5, y_max: 5 };
      const g = drawGrid(b.x_min, b.x_max, b.y_min, b.y_max, 'x (light-sec)', 'ct');

      // 45-degree light cone
      ctx.strokeStyle = '#F59E0B';
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(g.toX(-5), g.toY(-5));
      ctx.lineTo(g.toX(5), g.toY(5));
      ctx.moveTo(g.toX(-5), g.toY(5));
      ctx.lineTo(g.toX(5), g.toY(-5));
      ctx.stroke();
      ctx.setLineDash([]);

      if (payload.ct_prime_axis) {
        const a = payload.ct_prime_axis;
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(g.toX(a[0][0]), g.toY(a[0][1]));
        ctx.lineTo(g.toX(a[1][0]), g.toY(a[1][1]));
        ctx.stroke();
      }
      if (payload.x_prime_axis) {
        const a = payload.x_prime_axis;
        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(g.toX(a[0][0]), g.toY(a[0][1]));
        ctx.lineTo(g.toX(a[1][0]), g.toY(a[1][1]));
        ctx.stroke();
      }
      if (payload.hyperbola) {
        ctx.strokeStyle = '#A855F7';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        payload.hyperbola.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(g.toX(pt[0]), g.toY(pt[1]));
          else ctx.lineTo(g.toX(pt[0]), g.toY(pt[1]));
        });
        ctx.stroke();
      }
      if (payload.event) {
        ctx.fillStyle = '#F43F5E';
        ctx.beginPath();
        ctx.arc(g.toX(payload.event[0]), g.toY(payload.event[1]), 6, 0, Math.PI * 2);
        ctx.fill();
      }
      drawProbeCrosshair(g);
      return;
    }

    // 10. Acoustic Doppler Wavefronts
    if (payload.mode === 'physics_doppler' && payload.wavefronts) {
      const b = payload.bounds ?? { x_min: -6, x_max: 6, y_min: -4.5, y_max: 4.5 };
      const g = drawGrid(b.x_min, b.x_max, b.y_min, b.y_max);
      const pxPerUnitX = g.pw / (g.xMax - g.xMin);
      const pxPerUnitY = g.ph / (g.yMax - g.yMin);

      payload.wavefronts.forEach((wf, idx) => {
        ctx.strokeStyle = `rgba(56, 189, 248, ${Math.max(0.15, 0.9 - idx * 0.05)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(g.toX(wf.cx), g.toY(wf.cy), wf.r * pxPerUnitX, wf.r * pxPerUnitY, 0, 0, Math.PI * 2);
        ctx.stroke();
      });

      if (payload.source) {
        const sx = g.toX(payload.source[0]);
        const sy = g.toY(payload.source[1]);
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(sx, sy, 6.5, 0, Math.PI * 2);
        ctx.fill();

        if ((payload.mach ?? 0) > 1.0) {
          const mu = Math.asin(1.0 / (payload.mach ?? 1.0));
          const len = 5.5;
          ctx.strokeStyle = '#F43F5E';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(g.toX(payload.source[0] - len * Math.cos(mu)), g.toY(len * Math.sin(mu)));
          ctx.moveTo(sx, sy);
          ctx.lineTo(g.toX(payload.source[0] - len * Math.cos(mu)), g.toY(-len * Math.sin(mu)));
          ctx.stroke();
        }
      }
      drawProbeCrosshair(g);
      return;
    }

    // 11. Existing ODE Phase Portrait
    if (payload.mode === 'math_ode' && payload.vectors) {
      const b = payload.bounds ?? { x_min: -3.5, x_max: 3.5, y_min: -3.5, y_max: 3.5 };
      const g = drawGrid(b.x_min, b.x_max, b.y_min, b.y_max);
      for (const [vx, vy, dx, dy] of payload.vectors) {
        const px = g.toX(vx);
        const py = g.toY(vy);
        drawArrow(px - dx * 7, py + dy * 7, dx * 15, -dy * 15, 'rgba(148, 163, 184, 0.42)');
      }
      const trColors = ['#38BDF8', '#22D3EE', '#818CF8', '#10B981', '#A855F7'];
      (payload.trajectories ?? []).forEach((tr, idx) => {
        if (tr.length < 2) return;
        ctx.strokeStyle = trColors[idx % trColors.length];
        ctx.lineWidth = idx === 0 ? 2.2 : 1.5;
        ctx.beginPath();
        tr.forEach((pt, j) => {
          const sx = g.toX(pt[0]);
          const sy = g.toY(pt[1]);
          if (j === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        });
        ctx.stroke();
      });
      if (payload.equilibrium) {
        const ex = g.toX(payload.equilibrium[0]);
        const ey = g.toY(payload.equilibrium[1]);
        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ex - 6, ey - 6);
        ctx.lineTo(ex + 6, ey + 6);
        ctx.moveTo(ex + 6, ey - 6);
        ctx.lineTo(ex - 6, ey + 6);
        ctx.stroke();
      }
      if (payload.tracer) {
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(g.toX(payload.tracer[0]), g.toY(payload.tracer[1]), 6, 0, Math.PI * 2);
        ctx.fill();
      }
      drawProbeCrosshair(g);
      return;
    }

    // 12. Existing Wave Tunneling & Wave 1D
    if (payload.mode === 'wave_tunneling' && payload.x && payload.prob && payload.barrier) {
      const xs = payload.x;
      const prob = payload.prob;
      const rePsi = payload.re_psi ?? [];
      const bar = payload.barrier;
      const xMin = payload.bounds?.x_min ?? -12;
      const xMax = payload.bounds?.x_max ?? 12;
      const maxProb = Math.max(0.45, ...prob);
      const g = drawGrid(xMin, xMax, -0.35 * maxProb, maxProb * 1.15);

      const maxBar = Math.max(1e-3, ...bar);
      const barScale = (maxProb * 0.92) / maxBar;
      ctx.fillStyle = 'rgba(244, 63, 94, 0.24)';
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.78)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(g.toX(xs[0]), g.toY(0));
      xs.forEach((xv, i) => ctx.lineTo(g.toX(xv), g.toY(bar[i] * barScale)));
      ctx.lineTo(g.toX(xs[xs.length - 1]), g.toY(0));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (rePsi.length === xs.length) {
        plotSeries(xs, rePsi.map((v) => v * 0.42 * maxProb), g.toX, g.toY, 'rgba(245, 158, 11, 0.65)', 1.2);
      }

      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.beginPath();
      ctx.moveTo(g.toX(xs[0]), g.toY(0));
      xs.forEach((xv, i) => ctx.lineTo(g.toX(xv), g.toY(prob[i])));
      ctx.lineTo(g.toX(xs[xs.length - 1]), g.toY(0));
      ctx.closePath();
      ctx.fill();
      plotSeries(xs, prob, g.toX, g.toY, '#38BDF8', 2.4);

      if (overlayPayload?.x && overlayPayload?.prob) {
        plotSeries(overlayPayload.x, overlayPayload.prob, g.toX, g.toY, '#F43F5E', 2.0, true);
      }
      drawProbeCrosshair(g);
      return;
    }

    if (payload.mode === 'wave_1d' && payload.x && payload.y) {
      const xs = payload.x;
      const ys = payload.y as number[];
      const splitY = Math.round(h * 0.62);
      const padL = 52;
      const padR = 24;
      const pw = w - padL - padR;
      const yMax = Math.max(1.8, ...ys.map((v) => Math.abs(v)));
      const toX = (xv: number) => padL + (xv / (Math.PI * 2)) * pw;
      const toY = (yv: number) => 28 + (splitY - 48) * 0.5 - (yv / yMax) * ((splitY - 64) * 0.48);

      ctx.strokeStyle = '#1E293B';
      ctx.beginPath();
      ctx.moveTo(padL, toY(0));
      ctx.lineTo(padL + pw, toY(0));
      ctx.stroke();

      plotSeries(xs, ys, toX, toY, '#22D3EE', 2.4);
      if (overlayPayload?.x && overlayPayload?.y) {
        plotSeries(overlayPayload.x, overlayPayload.y as number[], toX, toY, '#F43F5E', 1.8, true);
      }

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '11px "IBM Plex Mono", monospace';
      ctx.fillText('y(x, t) Superposition', padL, 18);

      const freqs = payload.fft_freqs ?? [];
      const mags = payload.fft_mag ?? [];
      const barBaseY = h - 28;
      const barMaxH = h - splitY - 44;
      const maxMag = Math.max(0.5, ...mags);
      ctx.fillStyle = '#94A3B8';
      ctx.fillText('SciPy FFT Power Spectrum |Y(k)|', padL, splitY + 14);
      const barW = Math.max(6, pw / Math.max(1, mags.length) - 4);
      mags.forEach((m, idx) => {
        const bh = (m / maxMag) * barMaxH;
        const bx = padL + idx * (pw / Math.max(1, mags.length));
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(bx, barBaseY - bh, barW, bh);
        if (idx % 3 === 0 && freqs[idx] !== undefined) {
          ctx.fillStyle = '#94A3B8';
          ctx.fillText(freqs[idx].toFixed(0), bx + 2, h - 10);
        }
      });
      return;
    }

    // 13. Existing Double Pendulum, Gravity, Particles, EM Field, Kinetics
    if (payload.mode === 'physics_double_pendulum' && payload.joints) {
      const r = payload.bounds?.range ?? 3.4;
      const g = drawGrid(-r, r, -r, r);
      const trail = payload.trail ?? [];
      if (trail.length > 1) {
        for (let i = 1; i < trail.length; i++) {
          ctx.strokeStyle = `rgba(56, 189, 248, ${(i / trail.length) * 0.78})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(g.toX(trail[i - 1][0]), g.toY(trail[i - 1][1]));
          ctx.lineTo(g.toX(trail[i][0]), g.toY(trail[i][1]));
          ctx.stroke();
        }
      }
      const twinTrail = payload.twin_trail ?? [];
      if (twinTrail.length > 1) {
        for (let i = 1; i < twinTrail.length; i++) {
          ctx.strokeStyle = `rgba(244, 63, 94, ${(i / twinTrail.length) * 0.55})`;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(g.toX(twinTrail[i - 1][0]), g.toY(twinTrail[i - 1][1]));
          ctx.lineTo(g.toX(twinTrail[i][0]), g.toY(twinTrail[i][1]));
          ctx.stroke();
        }
      }
      if (payload.twin_joints) {
        const tj = payload.twin_joints;
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(g.toX(tj[0][0]), g.toY(tj[0][1]));
        ctx.lineTo(g.toX(tj[1][0]), g.toY(tj[1][1]));
        ctx.lineTo(g.toX(tj[2][0]), g.toY(tj[2][1]));
        ctx.stroke();
      }
      const j = payload.joints;
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(g.toX(j[0][0]), g.toY(j[0][1]));
      ctx.lineTo(g.toX(j[1][0]), g.toY(j[1][1]));
      ctx.lineTo(g.toX(j[2][0]), g.toY(j[2][1]));
      ctx.stroke();
      const masses = payload.masses ?? [1.5, 1.2];
      [1, 2].forEach((idx) => {
        ctx.fillStyle = idx === 1 ? '#38BDF8' : '#F59E0B';
        ctx.beginPath();
        ctx.arc(g.toX(j[idx][0]), g.toY(j[idx][1]), 7 + masses[idx - 1] * 2.5, 0, Math.PI * 2);
        ctx.fill();
      });
      return;
    }

    if (payload.mode === 'physics_gravity' && payload.bodies) {
      const r = payload.bounds?.range ?? 6.5;
      const g = drawGrid(-r, r, -r, r);
      const colors = ['#F59E0B', '#38BDF8', '#10B981', '#EC4899', '#A855F7', '#F97316', '#22D3EE', '#84CC16'];
      payload.bodies.forEach((b, idx) => {
        const col = colors[idx % colors.length];
        if (b.trail.length > 1) {
          ctx.strokeStyle = col;
          ctx.globalAlpha = 0.5;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          b.trail.forEach((pt, i) => {
            if (i === 0) ctx.moveTo(g.toX(pt[0]), g.toY(pt[1]));
            else ctx.lineTo(g.toX(pt[0]), g.toY(pt[1]));
          });
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        const rad = idx === 0 ? 11 : Math.max(4.5, Math.min(8.5, 4 + b.mass * 4));
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(g.toX(b.x), g.toY(b.y), rad, 0, Math.PI * 2);
        ctx.fill();
      });
      return;
    }

    if (payload.mode === 'physics_particles' && payload.particles) {
      const r = payload.bounds?.range ?? 4.8;
      const g = drawGrid(-r, r, -r, r);
      for (const p of payload.particles) {
        const px = g.toX(p.x);
        const py = g.toY(p.y);
        ctx.fillStyle = p.charge > 0 ? '#38BDF8' : '#F97316';
        ctx.beginPath();
        ctx.arc(px, py, 4.8, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    if (payload.mode === 'physics_em_field' && payload.vectors) {
      const r = payload.bounds?.range ?? 4.8;
      const g = drawGrid(-r, r, -r, r);
      for (const [vx, vy, ex, ey, pot] of payload.vectors) {
        const normPot = Math.max(0, Math.min(1, (pot + 3.0) / 6.0));
        const col = normPot > 0.52 ? 'rgba(56, 189, 248, 0.42)' : 'rgba(244, 63, 94, 0.42)';
        drawArrow(g.toX(vx) - ex * 7, g.toY(vy) + ey * 7, ex * 16, -ey * 16, col);
      }
      for (const src of payload.sources ?? []) {
        const sx = g.toX(src.x);
        const sy = g.toY(src.y);
        ctx.fillStyle = src.q > 0 ? '#0284C7' : '#E11D48';
        ctx.beginPath();
        ctx.arc(sx, sy, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F8FAFC';
        ctx.font = 'bold 13px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(src.q > 0 ? '+' : '−', sx, sy + 0.5);
      }
      for (const pr of payload.probes ?? []) {
        const col = pr.q > 0 ? '#22D3EE' : '#F59E0B';
        if (pr.trail.length > 1) {
          ctx.strokeStyle = col;
          ctx.lineWidth = 2;
          ctx.beginPath();
          pr.trail.forEach((pt, idx) => {
            if (idx === 0) ctx.moveTo(g.toX(pt[0]), g.toY(pt[1]));
            else ctx.lineTo(g.toX(pt[0]), g.toY(pt[1]));
          });
          ctx.stroke();
        }
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(g.toX(pr.x), g.toY(pr.y), 6, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    if (payload.mode === 'chemistry_kinetics' && payload.x && payload.y) {
      const xs = payload.x;
      const ys = payload.y as number[];
      const xMax = payload.bounds?.x_max ?? xs[xs.length - 1] ?? 2400;
      const yMax = Math.max(0.2, ...ys) * 1.18;
      const g = drawGrid(0, xMax, 0, yMax);
      const vAct = payload.v_act ?? xMax;
      ctx.fillStyle = 'rgba(16, 185, 129, 0.28)';
      ctx.beginPath();
      let startedFill = false;
      for (let i = 0; i < xs.length; i++) {
        if (xs[i] < vAct) continue;
        const px = g.toX(xs[i]);
        const py = g.toY(ys[i]);
        if (!startedFill) {
          ctx.moveTo(px, g.toY(0));
          ctx.lineTo(px, py);
          startedFill = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      if (startedFill) {
        ctx.lineTo(g.toX(xs[xs.length - 1]), g.toY(0));
        ctx.closePath();
        ctx.fill();
      }
      plotSeries(xs, ys, g.toX, g.toY, '#38BDF8', 2.5);
      if (overlayPayload?.x && overlayPayload?.y) {
        plotSeries(overlayPayload.x, overlayPayload.y as number[], g.toX, g.toY, '#F43F5E', 2.0, true);
      }
      drawProbeCrosshair(g);
    }

    // Fallback software 3D projection if WebGL view toggled off for any 3D mode
    if (THREE_MODES.has(payload.mode) && payload.trail) {
      const scale = Math.min(w, h) * 0.011;
      const pts = payload.trail;
      ctx.lineWidth = 1.6;
      for (let i = 1; i < pts.length; i++) {
        const pa = projectPoint3D(pts[i - 1][0], pts[i - 1][2] - 25, pts[i - 1][1], 0.65, 0.45, scale, w / 2, h / 2, 80);
        const pb = projectPoint3D(pts[i][0], pts[i][2] - 25, pts[i][1], 0.65, 0.45, scale, w / 2, h / 2, 80);
        ctx.strokeStyle = mapColor(i / pts.length, colormap);
        ctx.beginPath();
        ctx.moveTo(pa.sx, pa.sy);
        ctx.lineTo(pb.sx, pb.sy);
        ctx.stroke();
      }
    }
  }, [payload, overlayPayload, colormap, showCrossSection, zoom, pan, probe]);

  if ((payload.mode === 'fractal' || payload.mode === 'math_complex_domain') && payload.image_base64) {
    return (
      <img
        src={payload.image_base64}
        alt={`${payload.subtype ?? payload.fn_name ?? 'Complex'} plane render`}
        style={{ height: `${heightPx}px` }}
        onClick={(e) => {
          if (!payload.bounds || !onFractalZoom || payload.mode !== 'fractal') return;
          const rect = e.currentTarget.getBoundingClientRect();
          const fx = (e.clientX - rect.left) / rect.width;
          const fy = (e.clientY - rect.top) / rect.height;
          const { x_min, x_max, y_min, y_max } = payload.bounds;
          onFractalZoom(x_min + fx * (x_max - x_min), y_min + fy * (y_max - y_min), !e.shiftKey);
        }}
        className="w-full object-contain cursor-crosshair select-none bg-[#090E17]"
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      data-testid="simulation-canvas"
      style={{ height: `${heightPx}px` }}
      onPointerDown={(e) => {
        dragRef.current = { active: true, x: e.clientX, y: e.clientY };
      }}
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setProbe({ x: e.clientX - rect.left, y: e.clientY - rect.top });
        if (dragRef.current.active && boundsRef.current) {
          const dx = e.clientX - dragRef.current.x;
          const dy = e.clientY - dragRef.current.y;
          dragRef.current = { active: true, x: e.clientX, y: e.clientY };
          const b = boundsRef.current;
          const worldDx = -(dx / Math.max(1, b.pw)) * (b.xMax - b.xMin);
          const worldDy = (dy / Math.max(1, b.ph)) * (b.yMax - b.yMin);
          onPanChange({ x: pan.x + worldDx, y: pan.y + worldDy });
        }
      }}
      onPointerUp={() => {
        dragRef.current.active = false;
      }}
      onPointerLeave={() => {
        dragRef.current.active = false;
        setProbe(null);
      }}
      className="w-full block cursor-crosshair"
    />
  );
}

export function SimulationCanvas({
  payload,
  payloadB,
  compareMode = false,
  loading,
  error,
  isFullscreen = false,
  onFractalZoom,
  onSelectAtomicNumber,
}: SimulationCanvasProps) {
  const [colormap, setColormap] = useState<ColormapName>('viridis');
  const [wireframe, setWireframe] = useState(false);
  const [forceContour2D, setForceContour2D] = useState(false);
  const [showCrossSection, setShowCrossSection] = useState(false);
  const [zoom, setZoom] = useState(1.0);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  useEffect(() => {
    setZoom(1.0);
    setPan({ x: 0, y: 0 });
    setForceContour2D(false);
  }, [payload?.mode]);

  if (payload?.mode === 'chemistry_periodic') {
    return (
      <PeriodicTableInteractive
        payload={payload}
        onSelectAtomicNumber={(z) => onSelectAtomicNumber?.(z)}
      />
    );
  }

  const heightPx = isFullscreen ? 620 : 470;
  const is3D = Boolean(payload && THREE_MODES.has(payload.mode));
  const supportsContourSwitch = payload?.mode === 'math_3d' || payload?.mode === 'wave_2d';
  const supportsCrossSection =
    payload?.mode === 'math_vector_calculus' ||
    payload?.mode === 'physics_fluid' ||
    payload?.mode === 'physics_heat_2d' ||
    (supportsContourSwitch && forceContour2D);

  const canOverlay1D = Boolean(compareMode && payload && payloadB && OVERLAYABLE_1D_MODES.has(payload.mode));
  const showSideBySide = Boolean(compareMode && payload && payloadB && !canOverlay1D);

  return (
    <div className="relative bg-slate-950 border border-slate-200 rounded-xl overflow-hidden flex flex-col">
      {/* Visualization Stage Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-slate-900/95 border-b border-slate-800 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {supportsContourSwitch && (
            <button
              type="button"
              onClick={() => setForceContour2D((v) => !v)}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-medium ${
                forceContour2D
                  ? 'bg-sky-600 text-white border-sky-500'
                  : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
              }`}
            >
              <Layers className="w-3 h-3" aria-hidden="true" />
              <span>{forceContour2D ? '3D WebGL View' : '2D Contour View'}</span>
            </button>
          )}

          {is3D && !forceContour2D && (
            <button
              type="button"
              onClick={() => setWireframe((v) => !v)}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-medium ${
                wireframe
                  ? 'bg-sky-600 text-white border-sky-500'
                  : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
              }`}
            >
              <Grid className="w-3 h-3" aria-hidden="true" />
              <span>Wireframe</span>
            </button>
          )}

          {supportsCrossSection && (
            <button
              type="button"
              onClick={() => setShowCrossSection((v) => !v)}
              className={`px-2 py-1 rounded border text-[11px] font-medium ${
                showCrossSection
                  ? 'bg-cyan-600 text-white border-cyan-500'
                  : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
              }`}
            >
              Cross-Section Slice
            </button>
          )}

          {(is3D || supportsCrossSection || payload?.mode === 'physics_fluid') && (
            <select
              aria-label="Colormap"
              value={colormap}
              onChange={(e) => setColormap(e.target.value as ColormapName)}
              className="px-2 py-1 text-[11px] bg-slate-800 border border-slate-700 text-slate-200 rounded"
            >
              <option value="viridis">Colormap: Viridis</option>
              <option value="coolwarm">Colormap: Coolwarm</option>
              <option value="plasma">Colormap: Plasma</option>
            </select>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {(!is3D || forceContour2D) && payload?.mode !== 'fractal' && (
            <>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(6, Number((z * 1.25).toFixed(2))))}
                aria-label="Zoom In"
                className="p-1 text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded"
              >
                <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.4, Number((z / 1.25).toFixed(2))))}
                aria-label="Zoom Out"
                className="p-1 text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded"
              >
                <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1.0);
                  setPan({ x: 0, y: 0 });
                }}
                aria-label="Reset Pan and Zoom"
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Reset View</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Viewport Stage */}
      <div className={`grid ${showSideBySide ? 'grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-800' : 'grid-cols-1'}`}>
        {payload && (
          <div className="relative">
            {showSideBySide && (
              <div className="absolute top-2 right-3 z-10 text-[10px] font-mono uppercase bg-sky-600/90 text-white px-2 py-0.5 rounded">
                Config A
              </div>
            )}
            {is3D && !forceContour2D ? (
              <ThreeViewport
                payload={payload}
                colormap={colormap}
                wireframe={wireframe}
                heightPx={heightPx}
              />
            ) : (
              <StageCanvas2D
                payload={payload}
                overlayPayload={canOverlay1D ? payloadB : null}
                colormap={colormap}
                showCrossSection={showCrossSection}
                zoom={zoom}
                pan={pan}
                heightPx={heightPx}
                onPanChange={setPan}
                onFractalZoom={onFractalZoom}
              />
            )}
          </div>
        )}

        {showSideBySide && payloadB && (
          <div className="relative">
            <div className="absolute top-2 right-3 z-10 text-[10px] font-mono uppercase bg-amber-600/90 text-white px-2 py-0.5 rounded">
              Config B
            </div>
            {is3D && !forceContour2D ? (
              <ThreeViewport
                payload={payloadB}
                colormap={colormap}
                wireframe={wireframe}
                heightPx={heightPx}
              />
            ) : (
              <StageCanvas2D
                payload={payloadB}
                colormap={colormap}
                showCrossSection={showCrossSection}
                zoom={zoom}
                pan={pan}
                heightPx={heightPx}
                onPanChange={setPan}
                onFractalZoom={onFractalZoom}
              />
            )}
          </div>
        )}
      </div>

      {loading && (
        <div className="absolute top-12 left-3 inline-flex items-center gap-2 px-3 py-1.5 bg-slate-900/90 border border-slate-700 text-sky-300 text-xs font-medium rounded-lg pointer-events-none">
          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          <span>Computing...</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="absolute bottom-3 left-3 right-3 flex items-start gap-2.5 px-3.5 py-2.5 bg-rose-950/95 border border-rose-700 text-rose-100 text-xs rounded-lg"
        >
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="font-mono break-words">{error}</div>
        </div>
      )}
    </div>
  );
}
