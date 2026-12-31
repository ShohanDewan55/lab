import { useEffect, useMemo, useState } from 'react';
import { fetchPeriodicTable } from '../services/labApi';
import type { PeriodicElement, SimulationPayload } from '../types/lab';

interface PeriodicTableInteractiveProps {
  payload: SimulationPayload | null;
  onSelectAtomicNumber: (z: number) => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  nonmetal: 'bg-sky-900/60 border-sky-500/60 text-sky-100',
  noble_gas: 'bg-purple-900/60 border-purple-500/60 text-purple-100',
  alkali_metal: 'bg-rose-900/60 border-rose-500/60 text-rose-100',
  alkaline_earth: 'bg-amber-900/60 border-amber-500/60 text-amber-100',
  metalloid: 'bg-teal-900/60 border-teal-500/60 text-teal-100',
  halogen: 'bg-cyan-900/60 border-cyan-500/60 text-cyan-100',
  transition_metal: 'bg-indigo-900/60 border-indigo-500/60 text-indigo-100',
  post_transition: 'bg-emerald-900/60 border-emerald-500/60 text-emerald-100',
  lanthanide: 'bg-fuchsia-900/60 border-fuchsia-500/60 text-fuchsia-100',
  actinide: 'bg-orange-900/60 border-orange-500/60 text-orange-100',
};

function renderOrbitalBoxes(orbital: string, cap: number, electrons: number) {
  const boxes = cap / 2;
  const upCount = Math.min(boxes, electrons);
  const downCount = Math.max(0, electrons - boxes);
  return (
    <div key={orbital} className="flex flex-col items-center gap-1">
      <div className="flex gap-0.5">
        {Array.from({ length: boxes }).map((_, i) => {
          const hasUp = i < upCount;
          const hasDown = i < downCount;
          return (
            <div
              key={i}
              className="w-6 h-6 border border-slate-600 bg-slate-900 rounded-xs flex items-center justify-center text-[11px] font-mono text-sky-300"
            >
              <span>{hasUp ? '↑' : ''}</span>
              <span className="text-amber-300">{hasDown ? '↓' : ''}</span>
            </div>
          );
        })}
      </div>
      <span className="text-[10px] font-mono text-slate-400">{orbital}</span>
    </div>
  );
}

export function PeriodicTableInteractive({
  payload,
  onSelectAtomicNumber,
}: PeriodicTableInteractiveProps) {
  const [elements, setElements] = useState<PeriodicElement[]>([]);
  const [filterText, setFilterText] = useState('');

  useEffect(() => {
    let alive = true;
    fetchPeriodicTable()
      .then((list) => {
        if (alive) setElements(list);
      })
      .catch(() => {
        // Fallback handled gracefully
      });
    return () => {
      alive = false;
    };
  }, []);

  const selectedZ = payload?.atomic_number ?? 26;
  const filteredSet = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return null;
    return new Set(
      elements
        .filter(
          (el) =>
            el.name.toLowerCase().includes(q) ||
            el.symbol.toLowerCase().includes(q) ||
            String(el.z) === q ||
            el.category.replace(/_/g, ' ').includes(q),
        )
        .map((el) => el.z),
    );
  }, [elements, filterText]);

  const shells = payload?.shells ?? [2, 8, 14, 2];

  return (
    <div
      data-testid="periodic-table-view"
      className="bg-slate-950 border border-slate-800 rounded-xl p-4 text-slate-100 flex flex-col gap-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-white">
            Interactive Periodic Table (118 Elements) &amp; Aufbau Configuration
          </h3>
          <p className="text-xs text-slate-400">
            Click any element tile to inspect its ground-state electron configuration, orbital boxes, and Bohr shells.
          </p>
        </div>
        <input
          type="search"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          placeholder="Filter element, symbol, or Z..."
          className="px-3 py-1.5 text-xs bg-slate-900 border border-slate-700 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500 w-56"
        />
      </div>

      {/* 18-Column Periodic Table Grid */}
      <div className="overflow-x-auto pb-1">
        <div
          className="grid gap-1 min-w-[780px]"
          style={{ gridTemplateColumns: 'repeat(18, minmax(0, 1fr))' }}
        >
          {elements.map((el) => {
            const isSelected = el.z === selectedZ;
            const dimmed = filteredSet !== null && !filteredSet.has(el.z);
            const catClass = CATEGORY_COLORS[el.category] ?? 'bg-slate-800 border-slate-600 text-slate-100';
            return (
              <button
                key={el.z}
                type="button"
                onClick={() => onSelectAtomicNumber(el.z)}
                style={{ gridColumn: el.group, gridRow: el.period }}
                title={`${el.name} (${el.symbol}) · Z=${el.z} · ${el.mass} u`}
                className={`p-1 rounded border text-left transition-all flex flex-col justify-between min-h-[42px] ${catClass} ${
                  isSelected ? 'ring-2 ring-white scale-105 z-10' : 'hover:brightness-125'
                } ${dimmed ? 'opacity-20' : 'opacity-100'}`}
              >
                <span className="text-[9px] font-mono leading-none opacity-80">{el.z}</span>
                <span className="text-xs font-bold leading-tight text-center">{el.symbol}</span>
                <span className="text-[8px] truncate opacity-75 text-center">{el.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Element Bohr Shell + Orbital Box Diagram */}
      {payload && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-3 border-t border-slate-800 items-center">
          <div className="md:col-span-5 flex items-center gap-4">
            <svg viewBox="-110 -110 220 220" className="w-36 h-36 shrink-0 bg-slate-900 rounded-xl border border-slate-800">
              <circle cx="0" cy="0" r="11" fill="#f59e0b" />
              <text x="0" y="4" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#0f172a">
                {payload.symbol}
              </text>
              {shells.map((count, sIdx) => {
                const r = 22 + sIdx * 12;
                return (
                  <g key={sIdx}>
                    <circle cx="0" cy="0" r={r} fill="none" stroke="#334155" strokeWidth="1" strokeDasharray="3 2" />
                    {Array.from({ length: count }).map((_, eIdx) => {
                      const ang = (2 * Math.PI * eIdx) / count - Math.PI / 2;
                      return (
                        <circle
                          key={eIdx}
                          cx={r * Math.cos(ang)}
                          cy={r * Math.sin(ang)}
                          r="2.4"
                          fill="#38bdf8"
                        />
                      );
                    })}
                  </g>
                );
              })}
            </svg>

            <div className="min-w-0 flex flex-col gap-1">
              <div className="text-xs uppercase tracking-wider text-sky-400 font-semibold">
                {(payload.category || '').replace(/_/g, ' ')}
              </div>
              <div className="text-lg font-bold text-white">
                {payload.name} ({payload.symbol})
              </div>
              <div className="text-xs font-mono text-slate-300">
                Z = {payload.atomic_number} · Mass = {payload.mass} u
              </div>
              <div className="text-xs font-mono text-amber-300 break-words mt-1">
                {payload.electron_config}
              </div>
            </div>
          </div>

          <div className="md:col-span-7 flex flex-col gap-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Aufbau &amp; Hund Orbital Box Occupancy
            </div>
            <div className="flex flex-wrap gap-3 bg-slate-900/90 border border-slate-800 rounded-xl p-3">
              {(payload.subshells || []).map((s) => renderOrbitalBoxes(s.orbital, s.cap, s.electrons))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
