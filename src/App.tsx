import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ControlSidebar } from './components/ControlSidebar';
import { HeaderBar } from './components/HeaderBar';
import { LearnExplorePanel } from './components/LearnExplorePanel';
import { PlaybackExportBar } from './components/PlaybackExportBar';
import { SandboxPanel } from './components/SandboxPanel';
import { SimulationCanvas } from './components/SimulationCanvas';
import { TelemetryPanel } from './components/TelemetryPanel';
import { MODULE_SUBTYPES, buildDefaultParams } from './config/presets';
import {
  computeSimulation,
  exportSimulationFile,
  fetchHealth,
  getWebSocketUrl,
} from './services/labApi';
import type {
  ConnectionState,
  ExportFormat,
  LabModule,
  NonSandboxModule,
  SavedSimulationConfig,
  SimulationPayload,
} from './types/lab';

const MOBILE_MODULES: { id: LabModule; label: string }[] = [
  { id: 'mathematics', label: 'Math' },
  { id: 'physics', label: 'Physics' },
  { id: 'waves', label: 'Waves' },
  { id: 'fractals', label: 'Fractals' },
  { id: 'chemistry', label: 'Chem & Bio' },
  { id: 'sandbox', label: 'Sandbox' },
];

const FAVORITES_KEY = 'msvl_favorites_v1';
const RECENT_KEY = 'msvl_recent_v1';
const SAVED_CONFIGS_KEY = 'msvl_saved_configs_v1';

function readStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStoredJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function clampSubtypeParams(
  mod: NonSandboxModule,
  subId: string,
  nextParams: Record<string, number | string>,
): Record<string, number | string> {
  const updated = { ...nextParams };
  if (mod === 'chemistry' && subId === 'orbital') {
    const nVal = Number(updated.orbital_n ?? 3);
    let lVal = Number(updated.orbital_l ?? 2);
    if (lVal >= nVal) lVal = Math.max(0, nVal - 1);
    let mVal = Number(updated.orbital_m ?? 0);
    if (Math.abs(mVal) > lVal) mVal = Math.sign(mVal) * lVal;
    updated.orbital_l = lVal;
    updated.orbital_m = mVal;
  }
  return updated;
}

export default function App() {
  const [activeModule, setActiveModule] = useState<LabModule>('mathematics');
  const [subtypeByModule, setSubtypeByModule] = useState<Record<NonSandboxModule, string>>({
    mathematics: 'math_2d',
    physics: 'double_pendulum',
    waves: 'interference_2d',
    fractals: 'mandelbrot',
    chemistry: 'molecule',
  });

  const nonSandboxModule: NonSandboxModule =
    activeModule === 'sandbox' ? 'mathematics' : activeModule;
  const subtypes = MODULE_SUBTYPES[nonSandboxModule];
  const activeSubtype = useMemo(
    () => subtypes.find((s) => s.id === subtypeByModule[nonSandboxModule]) ?? subtypes[0],
    [subtypes, subtypeByModule, nonSandboxModule],
  );

  const [params, setParams] = useState<Record<string, number | string>>(() =>
    buildDefaultParams(MODULE_SUBTYPES.mathematics[0]),
  );
  const [paramsB, setParamsB] = useState<Record<string, number | string>>(() =>
    buildDefaultParams(MODULE_SUBTYPES.mathematics[0]),
  );
  const [payload, setPayload] = useState<SimulationPayload | null>(null);
  const [payloadB, setPayloadB] = useState<SimulationPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [connectionState, setConnectionState] = useState<ConnectionState>('connecting');
  const [backendInfo, setBackendInfo] = useState<string>('FastAPI');
  const [playing, setPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1.0);
  const [simTime, setSimTime] = useState<number>(0);
  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // Workspace Upgrade State
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [learnOpen, setLearnOpen] = useState<boolean>(false);
  const [compareMode, setCompareMode] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [favorites, setFavorites] = useState<string[]>(() =>
    readStoredJson<string[]>(FAVORITES_KEY, ['math_2d', 'vector_calculus', 'periodic_table']),
  );
  const [recentIds, setRecentIds] = useState<string[]>(() =>
    readStoredJson<string[]>(RECENT_KEY, ['math_2d']),
  );
  const [savedConfigs, setSavedConfigs] = useState<SavedSimulationConfig[]>(() =>
    readStoredJson<SavedSimulationConfig[]>(SAVED_CONFIGS_KEY, []),
  );

  const wsRef = useRef<WebSocket | null>(null);
  const debounceRef = useRef<number | null>(null);
  const debounceBRef = useRef<number | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const activeConfigRef = useRef({
    module: activeModule,
    subtype: activeSubtype.id,
    params,
  });
  activeConfigRef.current = { module: activeModule, subtype: activeSubtype.id, params };

  const recordRecent = useCallback((subId: string) => {
    setRecentIds((prev) => {
      const next = [subId, ...prev.filter((id) => id !== subId)].slice(0, 8);
      writeStoredJson(RECENT_KEY, next);
      return next;
    });
  }, []);

  const checkBackendHealth = useCallback(async () => {
    try {
      const h = await fetchHealth();
      setBackendInfo(`FastAPI · NumPy ${h.libraries.numpy ?? ''}`.trim());
      return true;
    } catch {
      return false;
    }
  }, []);

  const sendWsMessage = useCallback((msg: Record<string, unknown>): boolean => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
      return true;
    }
    return false;
  }, []);

  const runHttpCompute = useCallback(
    async (mod: NonSandboxModule, subId: string, p: Record<string, number | string>, tVal = 0) => {
      setLoading(true);
      setError(null);
      try {
        const res = await computeSimulation(mod, subId, p, tVal);
        setPayload(res);
        setSimTime(typeof res.t === 'number' ? res.t : tVal);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Backend calculation failed');
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const runHttpComputeB = useCallback(
    async (mod: NonSandboxModule, subId: string, pB: Record<string, number | string>, tVal = 0) => {
      try {
        const res = await computeSimulation(mod, subId, pB, tVal);
        setPayloadB(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Comparison compute failed');
      }
    },
    [],
  );

  const connectWebSocket = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setConnectionState('connecting');
    void checkBackendHealth();

    const ws = new WebSocket(getWebSocketUrl());
    wsRef.current = ws;

    ws.onopen = () => {
      setConnectionState('connected');
      setError(null);
      const cfg = activeConfigRef.current;
      if (cfg.module !== 'sandbox') {
        ws.send(
          JSON.stringify({
            action: 'configure',
            module: cfg.module,
            subtype: cfg.subtype,
            params: cfg.params,
            reset: true,
          }),
        );
      }
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'error') {
          setError(msg.error || 'Simulation error');
          setPlaying(false);
          setLoading(false);
          return;
        }
        if (msg.type === 'frame' && msg.data) {
          setError(null);
          setLoading(false);
          setPlaying(Boolean(msg.playing));
          if (typeof msg.speed === 'number') setSpeed(msg.speed);
          setPayload(msg.data);
          if (typeof msg.data.t === 'number') setSimTime(msg.data.t);
        }
      } catch {
        // Ignore malformed frame
      }
    };

    ws.onerror = () => {
      setConnectionState('disconnected');
    };

    ws.onclose = () => {
      setConnectionState('disconnected');
      setPlaying(false);
    };
  }, [checkBackendHealth]);

  useEffect(() => {
    connectWebSocket();
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (debounceRef.current) {
        window.clearTimeout(debounceRef.current);
      }
      if (debounceBRef.current) {
        window.clearTimeout(debounceBRef.current);
      }
    };
  }, [connectWebSocket]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen]);

  const configureSimulation = useCallback(
    (mod: NonSandboxModule, subId: string, newParams: Record<string, number | string>, reset: boolean) => {
      setError(null);
      setLoading(true);
      if (mod === 'fractals') {
        setPlaying(false);
        sendWsMessage({ action: 'pause' });
        void runHttpCompute(mod, subId, newParams, 0);
        return;
      }
      const sent = sendWsMessage({
        action: 'configure',
        module: mod,
        subtype: subId,
        params: newParams,
        reset,
      });
      if (!sent) {
        void runHttpCompute(mod, subId, newParams, reset ? 0 : simTime);
      }
    },
    [runHttpCompute, sendWsMessage, simTime],
  );

  const activateSubtype = useCallback(
    (mod: NonSandboxModule, subId: string, customParams?: Record<string, number | string>) => {
      setPlaying(false);
      sendWsMessage({ action: 'pause' });
      setActiveModule(mod);
      setSubtypeByModule((prev) => ({ ...prev, [mod]: subId }));
      const subCfg = MODULE_SUBTYPES[mod].find((s) => s.id === subId) ?? MODULE_SUBTYPES[mod][0];
      const nextP = customParams ? { ...buildDefaultParams(subCfg), ...customParams } : buildDefaultParams(subCfg);
      setParams(nextP);
      setParamsB(nextP);
      recordRecent(subCfg.id);
      configureSimulation(mod, subCfg.id, nextP, true);
      if (compareMode) {
        void runHttpComputeB(mod, subCfg.id, nextP, 0);
      } else {
        setPayloadB(null);
      }
    },
    [compareMode, configureSimulation, recordRecent, runHttpComputeB, sendWsMessage],
  );

  const handleSelectModule = (mod: LabModule) => {
    setPlaying(false);
    sendWsMessage({ action: 'pause' });
    setActiveModule(mod);
    if (mod === 'sandbox') return;

    const nextSubId = subtypeByModule[mod];
    activateSubtype(mod, nextSubId);
  };

  const handleSelectSubtype = (subId: string) => {
    if (activeModule === 'sandbox') return;
    activateSubtype(activeModule, subId);
  };

  const handleJumpToSimulation = (mod: NonSandboxModule, subId: string) => {
    activateSubtype(mod, subId);
  };

  const handleChangeParam = (key: string, value: number | string) => {
    if (activeModule === 'sandbox') return;
    const updated = clampSubtypeParams(activeModule, activeSubtype.id, { ...params, [key]: value });
    setParams(updated);

    if (debounceRef.current) {
      window.clearTimeout(debounceRef.current);
    }
    const delay = activeModule === 'fractals' || key === 'formula' || key === 'equation' ? 180 : 60;
    debounceRef.current = window.setTimeout(() => {
      if (activeModule === 'fractals') {
        void runHttpCompute(activeModule, activeSubtype.id, updated, 0);
      } else {
        const sent = sendWsMessage({ action: 'update_params', params: updated });
        if (!sent) {
          void runHttpCompute(activeModule, activeSubtype.id, updated, simTime);
        }
      }
    }, delay);
  };

  const handleChangeParamB = (key: string, value: number | string) => {
    if (activeModule === 'sandbox') return;
    const updatedB = clampSubtypeParams(activeModule, activeSubtype.id, { ...paramsB, [key]: value });
    setParamsB(updatedB);

    if (debounceBRef.current) {
      window.clearTimeout(debounceBRef.current);
    }
    const delay = activeModule === 'fractals' || key === 'formula' || key === 'equation' ? 180 : 75;
    debounceBRef.current = window.setTimeout(() => {
      void runHttpComputeB(activeModule, activeSubtype.id, updatedB, simTime);
    }, delay);
  };

  const handleResetDefaults = () => {
    if (activeModule === 'sandbox') return;
    const defaults = buildDefaultParams(activeSubtype);
    setParams(defaults);
    setParamsB(defaults);
    setPlaying(false);
    configureSimulation(activeModule, activeSubtype.id, defaults, true);
    if (compareMode) {
      void runHttpComputeB(activeModule, activeSubtype.id, defaults, 0);
    }
  };

  const handleForceCompute = () => {
    if (activeModule === 'sandbox') return;
    configureSimulation(activeModule, activeSubtype.id, params, false);
    if (compareMode) {
      void runHttpComputeB(activeModule, activeSubtype.id, paramsB, simTime);
    }
  };

  const handlePlayPause = () => {
    if (!activeSubtype.supportsAnimation) return;
    if (playing) {
      sendWsMessage({ action: 'pause' });
      setPlaying(false);
    } else {
      sendWsMessage({ action: 'play' });
      setPlaying(true);
    }
  };

  const handleStep = () => {
    if (!activeSubtype.supportsAnimation) return;
    sendWsMessage({ action: 'step' });
  };

  const handleResetSim = () => {
    setPlaying(false);
    setSimTime(0);
    if (activeModule === 'fractals') {
      handleResetDefaults();
      return;
    }
    const sent = sendWsMessage({ action: 'reset' });
    if (!sent && activeModule !== 'sandbox') {
      void runHttpCompute(activeModule, activeSubtype.id, params, 0);
    }
  };

  const handleChangeSpeed = (nextSpeed: number) => {
    setSpeed(nextSpeed);
    sendWsMessage({ action: 'set_speed', speed: nextSpeed });
  };

  const handleFractalZoom = (cx: number, cy: number, zoomIn: boolean) => {
    if (activeModule !== 'fractals') return;
    const curZoom = Number(params.zoom ?? 1.0);
    const nextZoom = zoomIn ? Math.min(120, curZoom * 2.0) : Math.max(0.5, curZoom / 2.0);
    const updated = {
      ...params,
      center_x: Number(cx.toFixed(5)),
      center_y: Number(cy.toFixed(5)),
      zoom: Number(nextZoom.toFixed(2)),
    };
    setParams(updated);
    void runHttpCompute('fractals', activeSubtype.id, updated, 0);
  };

  const handleExport = async (format: ExportFormat) => {
    if (activeModule === 'sandbox') return;
    setExportingFormat(format);
    setError(null);
    setExportNotice(null);
    try {
      const { blob, filename } = await exportSimulationFile(
        activeModule,
        activeSubtype.id,
        params,
        format,
        simTime,
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setExportNotice(`Exported ${filename} (${(blob.size / 1024).toFixed(1)} KB)`);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to export ${format.toUpperCase()}`);
    } finally {
      setExportingFormat(null);
    }
  };

  const handleToggleFavorite = (subtypeId: string) => {
    setFavorites((prev) => {
      const exists = prev.includes(subtypeId);
      const next = exists ? prev.filter((id) => id !== subtypeId) : [subtypeId, ...prev];
      writeStoredJson(FAVORITES_KEY, next);
      return next;
    });
  };

  const handleSaveConfig = (name: string) => {
    if (activeModule === 'sandbox') return;
    const entry: SavedSimulationConfig = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      module: activeModule,
      subtype: activeSubtype.id,
      params: { ...params },
      savedAt: new Date().toISOString(),
    };
    setSavedConfigs((prev) => {
      const next = [entry, ...prev].slice(0, 20);
      writeStoredJson(SAVED_CONFIGS_KEY, next);
      return next;
    });
    setExportNotice(`Saved configuration "${name}"`);
  };

  const handleLoadConfig = (cfg: SavedSimulationConfig) => {
    activateSubtype(cfg.module, cfg.subtype, cfg.params);
    setExportNotice(`Loaded configuration "${cfg.name}"`);
  };

  const handleDeleteConfig = (id: string) => {
    setSavedConfigs((prev) => {
      const next = prev.filter((c) => c.id !== id);
      writeStoredJson(SAVED_CONFIGS_KEY, next);
      return next;
    });
  };

  const handleToggleCompare = () => {
    if (activeModule === 'sandbox') return;
    const next = !compareMode;
    setCompareMode(next);
    if (next) {
      // Seed Config B with a slight contrast on the first numeric slider if identical
      let nextB = { ...paramsB };
      if (JSON.stringify(nextB) === JSON.stringify(params) && activeSubtype.sliders.length > 0) {
        const s0 = activeSubtype.sliders[0];
        const curVal = Number(params[s0.key] ?? s0.defaultValue);
        const span = s0.max - s0.min;
        const nudged = curVal + span * 0.2 <= s0.max ? curVal + span * 0.2 : curVal - span * 0.2;
        const snapped = Number((Math.round(nudged / s0.step) * s0.step).toFixed(4));
        nextB = clampSubtypeParams(activeModule, activeSubtype.id, { ...params, [s0.key]: snapped });
        setParamsB(nextB);
      }
      void runHttpComputeB(activeModule, activeSubtype.id, nextB, simTime);
    } else {
      setPayloadB(null);
    }
  };

  const handleToggleFullscreen = () => {
    const next = !isFullscreen;
    setIsFullscreen(next);
    if (next) {
      setSidebarCollapsed(true);
      if (stageRef.current && typeof stageRef.current.requestFullscreen === 'function') {
        stageRef.current.requestFullscreen().catch(() => {
          // Layout fallback remains active cleanly
        });
      }
    } else if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
      document.exitFullscreen().catch(() => {
        // Ignore if not browser-fullscreen
      });
    }
  };

  const handleApplyExperiment = (expParams: Record<string, number | string>) => {
    if (activeModule === 'sandbox') return;
    const merged = clampSubtypeParams(activeModule, activeSubtype.id, { ...params, ...expParams });
    setParams(merged);
    configureSimulation(activeModule, activeSubtype.id, merged, false);
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <HeaderBar
        activeModule={activeModule}
        onSelectModule={handleSelectModule}
        onQuickExport={() => handleExport('png')}
        exporting={exportingFormat !== null}
      />

      {/* Mobile & Tablet Navigation */}
      <nav
        aria-label="Mobile and Tablet Modules"
        className="lg:hidden px-4 sm:px-6 py-2 bg-white border-b border-slate-200 flex flex-wrap items-center gap-1.5"
      >
        {MOBILE_MODULES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => handleSelectModule(m.id)}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
              activeModule === m.id
                ? 'bg-sky-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {m.label}
          </button>
        ))}
      </nav>

      <main className="flex-1 w-full max-w-[1520px] mx-auto px-4 sm:px-6 py-5 flex flex-col gap-4">
        {activeModule === 'sandbox' ? (
          <SandboxPanel />
        ) : (
          <div className="flex flex-col-reverse lg:flex-row gap-5 items-stretch">
            {!isFullscreen && (
              <ControlSidebar
                activeModule={activeModule}
                subtypes={subtypes}
                activeSubtype={activeSubtype}
                params={params}
                compareMode={compareMode}
                paramsB={paramsB}
                collapsed={sidebarCollapsed}
                favorites={favorites}
                recentIds={recentIds}
                savedConfigs={savedConfigs}
                loading={loading}
                onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
                onJumpToSimulation={handleJumpToSimulation}
                onSelectSubtype={handleSelectSubtype}
                onToggleFavorite={handleToggleFavorite}
                onChangeParam={handleChangeParam}
                onChangeParamB={handleChangeParamB}
                onResetDefaults={handleResetDefaults}
                onForceCompute={handleForceCompute}
                onSaveConfig={handleSaveConfig}
                onLoadConfig={handleLoadConfig}
                onDeleteConfig={handleDeleteConfig}
              />
            )}

            <div
              ref={stageRef}
              className={`flex-1 min-w-0 flex flex-col gap-4 ${
                isFullscreen ? 'fixed inset-0 z-50 bg-slate-50 p-4 overflow-y-auto' : ''
              }`}
            >
              <PlaybackExportBar
                connectionState={connectionState}
                backendInfo={backendInfo}
                supportsAnimation={activeSubtype.supportsAnimation}
                playing={playing}
                speed={speed}
                simTime={simTime}
                exportingFormat={exportingFormat}
                learnOpen={learnOpen}
                compareMode={compareMode}
                isFullscreen={isFullscreen}
                onPlayPause={handlePlayPause}
                onStep={handleStep}
                onReset={handleResetSim}
                onChangeSpeed={handleChangeSpeed}
                onReconnect={connectWebSocket}
                onExport={handleExport}
                onToggleLearn={() => setLearnOpen((v) => !v)}
                onToggleCompare={handleToggleCompare}
                onToggleFullscreen={handleToggleFullscreen}
              />

              {exportNotice && (
                <div
                  role="status"
                  className="px-3.5 py-2 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium rounded-lg"
                >
                  {exportNotice}
                </div>
              )}

              <SimulationCanvas
                payload={payload}
                payloadB={payloadB}
                compareMode={compareMode}
                loading={loading}
                error={error}
                isFullscreen={isFullscreen}
                onFractalZoom={handleFractalZoom}
                onSelectAtomicNumber={(z) => handleChangeParam('atomic_number', z)}
              />

              <TelemetryPanel
                payload={payload}
                payloadB={payloadB}
                compareMode={compareMode}
                onExportCsv={() => handleExport('csv')}
              />

              {learnOpen && (
                <LearnExplorePanel
                  subtypeId={activeSubtype.id}
                  onApplyExperiment={handleApplyExperiment}
                />
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
