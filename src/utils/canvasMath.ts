export interface ProjectedPoint {
  sx: number;
  sy: number;
  depth: number;
}

export function projectPoint3D(
  x: number,
  y: number,
  z: number,
  yaw: number,
  pitch: number,
  scale: number,
  cx: number,
  cy: number,
  cameraDist = 14,
): ProjectedPoint {
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);

  // Rotate around vertical Y axis (yaw)
  const x1 = x * cosY - z * sinY;
  const z1 = x * sinY + z * cosY;

  // Rotate around X axis (pitch)
  const y2 = y * cosP - z1 * sinP;
  const z2 = y * sinP + z1 * cosP;

  const perspective = cameraDist / Math.max(1.5, cameraDist + z2);
  return {
    sx: cx + x1 * scale * perspective,
    sy: cy - y2 * scale * perspective,
    depth: z2,
  };
}

export function heatColor(t: number, coolwarm = false): string {
  const c = Math.max(0, Math.min(1, t));
  if (coolwarm) {
    // Deep blue -> slate neutral -> amber/coral
    if (c < 0.5) {
      const u = c * 2;
      const r = Math.round(30 + u * 190);
      const g = Math.round(120 + u * 110);
      const b = Math.round(235 - u * 10);
      return `rgb(${r}, ${g}, ${b})`;
    }
    const u = (c - 0.5) * 2;
    const r = Math.round(220 + u * 29);
    const g = Math.round(230 - u * 135);
    const b = Math.round(225 - u * 175);
    return `rgb(${r}, ${g}, ${b})`;
  }

  // Scientific Viridis-inspired ramp
  const r = Math.round(68 + 185 * Math.pow(c, 1.45));
  const g = Math.round(24 + 205 * Math.sin(c * Math.PI * 0.72));
  const b = Math.round(135 + 95 * Math.sin(c * Math.PI) - 70 * c);
  return `rgb(${Math.max(0, Math.min(255, r))}, ${Math.max(0, Math.min(255, g))}, ${Math.max(0, Math.min(255, b))})`;
}

export function formatMetricValue(val: number | string | null | undefined): string {
  if (val === null || val === undefined) return '—';
  if (typeof val === 'string') return val;
  if (!Number.isFinite(val)) return '—';
  if (Math.abs(val) >= 1000 || (Math.abs(val) > 0 && Math.abs(val) < 0.001)) {
    return val.toExponential(2);
  }
  return Number.isInteger(val) ? String(val) : val.toFixed(3);
}
