import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Clock,
  FolderOpen,
  Play,
  RefreshCw,
  Save,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ALL_SUBTYPES } from '../config/presets';
import type { NonSandboxModule, SavedSimulationConfig, SubtypeConfig } from '../types/lab';

interface ControlSidebarProps {
  activeModule: NonSandboxModule;
  subtypes: SubtypeConfig[];
  activeSubtype: SubtypeConfig;
  params: Record<string, number | string>;
  compareMode: boolean;
  paramsB: Record<string, number | string>;
  collapsed: boolean;
  favorites: string[];
  recentIds: string[];
  savedConfigs: SavedSimulationConfig[];
  loading: boolean;
  onToggleCollapse: () => void;
  onJumpToSimulation: (mod: NonSandboxModule, subtypeId: string) => void;
  onSelectSubtype: (subtypeId: string) => void;
  onToggleFavorite: (subtypeId: string) => void;
  onChangeParam: (key: string, value: number | string) => void;
  onChangeParamB: (key: string, value: number | string) => void;
  onResetDefaults: () => void;
  onForceCompute: () => void;
  onSaveConfig: (name: string) => void;
  onLoadConfig: (cfg: SavedSimulationConfig) => void;
  onDeleteConfig: (id: string) => void;
}

export function ControlSidebar({
  activeModule,
  subtypes,
  activeSubtype,
  params,
  compareMode,
  paramsB,
  collapsed,
  favorites,
  recentIds,
  savedConfigs,
  loading,
  onToggleCollapse,
  onJumpToSimulation,
  onSelectSubtype,
  onToggleFavorite,
  onChangeParam,
  onChangeParamB,
  onResetDefaults,
  onForceCompute,
  onSaveConfig,
  onLoadConfig,
  onDeleteConfig,
}: ControlSidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [editingTarget, setEditingTarget] = useState<'A' | 'B'>('A');
  const [saveName, setSaveName] = useState('');
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);
  const selectedBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    selectedBtnRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [activeSubtype.id]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return ALL_SUBTYPES.filter(
      ({ module, subtype }) =>
        subtype.label.toLowerCase().includes(q) ||
        subtype.description.toLowerCase().includes(q) ||
        module.toLowerCase().includes(q),
    ).slice(0, 10);
  }, [searchQuery]);

  const quickChips = useMemo(() => {
    const favItems = favorites
      .map((id) => ALL_SUBTYPES.find((item) => item.subtype.id === id))
      .filter((x): x is { module: NonSandboxModule; subtype: SubtypeConfig } => Boolean(x));
    const recItems = recentIds
      .filter((id) => !favorites.includes(id))
      .map((id) => ALL_SUBTYPES.find((item) => item.subtype.id === id))
      .filter((x): x is { module: NonSandboxModule; subtype: SubtypeConfig } => Boolean(x));
    return { favItems, recItems: recItems.slice(0, 4) };
  }, [favorites, recentIds]);

  if (collapsed) {
    return (
      <aside className="w-full lg:w-12 shrink-0 bg-white border border-slate-200 rounded-xl p-2 flex lg:flex-col items-center justify-between gap-2">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="Expand Control Sidebar"
          className="p-2 text-slate-700 hover:bg-slate-100 rounded-lg"
          title="Expand Controls"
        >
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
        <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 lg:[writing-mode:vertical-rl] lg:rotate-180">
          {activeSubtype.label}
        </span>
      </aside>
    );
  }

  const activeParams = compareMode && editingTarget === 'B' ? paramsB : params;
  const handleActiveParamChange = (key: string, val: number | string) => {
    if (compareMode && editingTarget === 'B') {
      onChangeParamB(key, val);
    } else {
      onChangeParam(key, val);
    }
  };

  return (
    <aside className="w-full lg:w-[350px] shrink-0 bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-3.5">
      {/* Search across all modules + Collapse button */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search all 37 simulations..."
            aria-label="Search simulations"
            className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-sky-600"
          />
        </div>
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="Collapse Control Sidebar"
          title="Collapse Sidebar"
          className="p-1.5 text-slate-600 hover:bg-slate-100 border border-slate-200 rounded-lg shrink-0"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {/* Live Search Dropdown Results */}
      {searchResults.length > 0 && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-2 flex flex-col gap-1 max-h-56 overflow-y-auto">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 px-1">
            Search Matches
          </div>
          {searchResults.map(({ module, subtype }) => (
            <button
              key={subtype.id}
              type="button"
              onClick={() => {
                onJumpToSimulation(module, subtype.id);
                setSearchQuery('');
              }}
              className="w-full text-left px-2.5 py-1.5 text-xs bg-white hover:bg-sky-50 border border-slate-200 rounded-md flex items-center justify-between gap-2"
            >
              <span className="font-medium text-slate-900 truncate">{subtype.label}</span>
              <span className="text-[10px] font-mono uppercase text-slate-500 shrink-0">{module}</span>
            </button>
          ))}
        </div>
      )}

      {/* Favorites & Recently Used Quick Strip */}
      {(quickChips.favItems.length > 0 || quickChips.recItems.length > 0) && (
        <div className="flex flex-col gap-1.5 pb-2 border-b border-slate-200">
          {quickChips.favItems.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              <Star className="w-3 h-3 text-amber-500 shrink-0" aria-hidden="true" />
              {quickChips.favItems.map(({ module, subtype }) => (
                <button
                  key={subtype.id}
                  type="button"
                  title={subtype.label}
                  onClick={() => onJumpToSimulation(module, subtype.id)}
                  className="px-2 py-0.5 text-[11px] bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded truncate max-w-[200px]"
                >
                  {subtype.label}
                </button>
              ))}
            </div>
          )}
          {quickChips.recItems.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              <Clock className="w-3 h-3 text-slate-400 shrink-0" aria-hidden="true" />
              {quickChips.recItems.map(({ module, subtype }) => (
                <button
                  key={subtype.id}
                  type="button"
                  title={subtype.label}
                  onClick={() => onJumpToSimulation(module, subtype.id)}
                  className="px-2 py-0.5 text-[11px] bg-slate-100 hover:bg-slate-200 text-slate-700 rounded truncate max-w-[200px]"
                >
                  {subtype.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Category Model List */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {activeModule} Models ({subtypes.length})
          </h2>
          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3 h-3" aria-hidden="true" />
            <span>Defaults</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-1.5 max-h-56 overflow-y-auto py-0.5 pr-0.5">
          {subtypes.map((sub) => {
            const selected = sub.id === activeSubtype.id;
            const isFav = favorites.includes(sub.id);
            return (
              <div key={sub.id} className="flex items-center gap-1">
                <button
                  ref={selected ? selectedBtnRef : undefined}
                  type="button"
                  onClick={() => onSelectSubtype(sub.id)}
                  className={`flex-1 min-w-0 text-left px-3 py-2 rounded-lg border text-xs sm:text-sm transition-colors ${
                    selected
                      ? 'bg-sky-50 border-sky-300 text-sky-900 font-semibold'
                      : 'bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="truncate">{sub.label}</div>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(sub.id)}
                  aria-label={isFav ? `Remove ${sub.label} from favorites` : `Favorite ${sub.label}`}
                  className={`p-2 rounded-lg border transition-colors shrink-0 ${
                    isFav
                      ? 'bg-amber-50 border-amber-300 text-amber-600'
                      : 'bg-white border-slate-200 text-slate-400 hover:text-amber-500'
                  }`}
                >
                  <Star className="w-3.5 h-3.5" fill={isFav ? 'currentColor' : 'none'} aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-600">{activeSubtype.description}</p>
      </div>

      {/* Comparison Target A / B Switcher */}
      {compareMode && (
        <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-amber-900">Editing Config:</span>
          <div className="flex gap-1 bg-white p-0.5 rounded-md border border-amber-200">
            <button
              type="button"
              onClick={() => setEditingTarget('A')}
              className={`px-2.5 py-1 text-xs font-semibold rounded ${
                editingTarget === 'A' ? 'bg-sky-600 text-white' : 'text-slate-700'
              }`}
            >
              Config A
            </button>
            <button
              type="button"
              onClick={() => setEditingTarget('B')}
              className={`px-2.5 py-1 text-xs font-semibold rounded ${
                editingTarget === 'B' ? 'bg-amber-600 text-white' : 'text-slate-700'
              }`}
            >
              Config B
            </button>
          </div>
        </div>
      )}

      {activeSubtype.supportsFormula && (
        <div className="pt-3.5 border-t border-slate-200">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label
              htmlFor="formula-input"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
            >
              Symbolic Expression (SymPy)
            </label>
            <span className="text-[10px] font-mono text-slate-400">x, y, t, a, b, k</span>
          </div>
          <div className="flex gap-2">
            <input
              id="formula-input"
              type="text"
              value={String(activeParams.formula ?? '')}
              onChange={(e) => handleActiveParamChange('formula', e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onForceCompute();
              }}
              placeholder="e.g. a * sin(k * x - t)"
              className="flex-1 min-w-0 px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-sky-600"
            />
            <button
              type="button"
              onClick={onForceCompute}
              disabled={loading}
              aria-label="Evaluate Formula"
              className="px-3 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              Eval
            </button>
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1" aria-label="Insert mathematical symbol">
            {[
              { label: 'sin', insert: 'sin(x)' },
              { label: 'cos', insert: 'cos(x)' },
              { label: 'exp', insert: 'exp(-0.1*x^2)' },
              { label: '√', insert: 'sqrt(x^2 + 1)' },
              { label: 'π', insert: 'pi' },
              { label: 'x²', insert: 'x^2' },
            ].map((tok) => (
              <button
                key={tok.label}
                type="button"
                onClick={() => {
                  const cur = String(activeParams.formula ?? '').trim();
                  const next = cur ? `${cur} + ${tok.insert}` : tok.insert;
                  handleActiveParamChange('formula', next);
                }}
                className="px-1.5 py-0.5 text-[11px] font-mono bg-white hover:bg-sky-50 border border-slate-200 text-slate-700 rounded"
              >
                +{tok.label}
              </button>
            ))}
          </div>
          {activeSubtype.formulaPresets && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {activeSubtype.formulaPresets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handleActiveParamChange('formula', preset.formula)}
                  className="px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {activeSubtype.supportsEquationBalance && (
        <div className="pt-3.5 border-t border-slate-200">
          <label
            htmlFor="equation-input"
            className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
          >
            Custom Reaction Equation
          </label>
          <input
            id="equation-input"
            type="text"
            value={String(activeParams.equation ?? '')}
            onChange={(e) => handleActiveParamChange('equation', e.target.value)}
            placeholder="e.g. Fe + O2 -> Fe2O3"
            className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-sky-600"
          />
        </div>
      )}

      {activeSubtype.selects && activeSubtype.selects.length > 0 && (
        <div className="pt-3.5 border-t border-slate-200 flex flex-col gap-3">
          {activeSubtype.selects.map((sel) => (
            <div key={sel.key}>
              <label
                htmlFor={`select-${sel.key}`}
                className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5"
              >
                {sel.label}
              </label>
              <select
                id={`select-${sel.key}`}
                value={String(activeParams[sel.key] ?? sel.defaultValue)}
                onChange={(e) => handleActiveParamChange(sel.key, e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-sky-600"
              >
                {sel.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}

      <div className="pt-3.5 border-t border-slate-200 flex flex-col gap-3.5">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Parameters {compareMode ? `(Config ${editingTarget})` : ''}
        </div>
        {activeSubtype.sliders.map((slider) => {
          const rawVal = Number(activeParams[slider.key] ?? slider.defaultValue);
          const displayVal = Number.isInteger(slider.step) ? rawVal.toFixed(0) : rawVal.toFixed(2);
          return (
            <div key={slider.key} className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor={`slider-${slider.key}`} className="text-xs font-medium text-slate-700">
                  {slider.label}
                </label>
                <span className="text-xs font-mono tabular-nums font-semibold text-slate-900 bg-slate-100 px-2 py-0.5 rounded">
                  {displayVal}
                  {slider.unit ? <span className="text-slate-500 ml-1">{slider.unit}</span> : null}
                </span>
              </div>
              <input
                id={`slider-${slider.key}`}
                type="range"
                min={slider.min}
                max={slider.max}
                step={slider.step}
                value={rawVal}
                onChange={(e) => handleActiveParamChange(slider.key, parseFloat(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg cursor-pointer"
              />
            </div>
          );
        })}
      </div>

      {/* Save / Load Workspace Configurations */}
      <div className="pt-3.5 border-t border-slate-200 flex flex-col gap-2">
        <button
          type="button"
          onClick={() => setShowSavedDrawer((v) => !v)}
          className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-600 hover:text-slate-900"
        >
          <span className="inline-flex items-center gap-1.5">
            <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Saved Configurations ({savedConfigs.length})</span>
          </span>
          <span className="text-[11px] font-normal text-sky-700">{showSavedDrawer ? 'Hide' : 'Manage'}</span>
        </button>

        {showSavedDrawer && (
          <div className="flex flex-col gap-2 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
            <div className="flex gap-1.5">
              <input
                type="text"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                placeholder="Config name..."
                className="flex-1 min-w-0 px-2.5 py-1 text-xs bg-white border border-slate-300 rounded-md"
              />
              <button
                type="button"
                onClick={() => {
                  onSaveConfig(saveName.trim() || `${activeSubtype.label}`);
                  setSaveName('');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-slate-900 text-white rounded-md hover:bg-slate-800 shrink-0"
              >
                <Save className="w-3 h-3" aria-hidden="true" />
                <span>Save</span>
              </button>
            </div>
            {savedConfigs.length > 0 && (
              <div className="flex flex-col gap-1 max-h-32 overflow-y-auto">
                {savedConfigs.map((cfg) => (
                  <div key={cfg.id} className="flex items-center justify-between gap-1 bg-white border border-slate-200 rounded px-2 py-1">
                    <button
                      type="button"
                      onClick={() => onLoadConfig(cfg)}
                      className="flex items-center gap-1.5 text-left text-xs text-slate-800 hover:text-sky-700 truncate flex-1"
                    >
                      <FolderOpen className="w-3 h-3 shrink-0 text-slate-400" aria-hidden="true" />
                      <span className="truncate">{cfg.name}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteConfig(cfg.id)}
                      aria-label={`Delete ${cfg.name}`}
                      className="p-1 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-slate-200">
        <button
          type="button"
          onClick={onForceCompute}
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold rounded-lg disabled:opacity-60 transition-colors whitespace-nowrap"
        >
          <Play className="w-4 h-4" aria-hidden="true" />
          <span>{loading ? 'Computing in Python...' : 'Recompute Backend'}</span>
        </button>
      </div>
    </aside>
  );
}
