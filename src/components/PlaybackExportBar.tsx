import {
  BookOpen,
  Columns2,
  Download,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { ConnectionState, ExportFormat } from '../types/lab';

interface PlaybackExportBarProps {
  connectionState: ConnectionState;
  backendInfo: string;
  supportsAnimation: boolean;
  playing: boolean;
  speed: number;
  simTime: number;
  exportingFormat: ExportFormat | null;
  learnOpen: boolean;
  compareMode: boolean;
  isFullscreen: boolean;
  onPlayPause: () => void;
  onStep: () => void;
  onReset: () => void;
  onChangeSpeed: (speed: number) => void;
  onReconnect: () => void;
  onExport: (format: ExportFormat) => void;
  onToggleLearn: () => void;
  onToggleCompare: () => void;
  onToggleFullscreen: () => void;
}

const SPEEDS = [0.25, 0.5, 1, 2, 4];
const EXPORT_FORMATS: ExportFormat[] = ['png', 'jpg', 'svg', 'gif', 'csv', 'mp4'];

export function PlaybackExportBar({
  connectionState,
  backendInfo,
  supportsAnimation,
  playing,
  speed,
  simTime,
  exportingFormat,
  learnOpen,
  compareMode,
  isFullscreen,
  onPlayPause,
  onStep,
  onReset,
  onChangeSpeed,
  onReconnect,
  onExport,
  onToggleLearn,
  onToggleCompare,
  onToggleFullscreen,
}: PlaybackExportBarProps) {
  const isConnected = connectionState === 'connected';

  return (
    <div className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
      {/* Live WebSocket & FastAPI Connection Status (Text-first) */}
      <div className="flex items-center gap-2 shrink-0">
        <div
          data-testid="backend-status"
          className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${
            isConnected
              ? 'text-emerald-700'
              : connectionState === 'connecting'
                ? 'text-amber-700'
                : 'text-rose-700'
          }`}
        >
          {isConnected ? (
            <span className="text-[10px] leading-none" aria-hidden="true">●</span>
          ) : (
            <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>
            {isConnected
              ? backendInfo
              : connectionState === 'connecting'
                ? 'Connecting...'
                : 'Disconnected'}
          </span>
        </div>

        {!isConnected && (
          <button
            type="button"
            onClick={onReconnect}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-sky-700 bg-sky-50 border border-sky-200 rounded-md hover:bg-sky-100 whitespace-nowrap shrink-0"
          >
            <Wifi className="w-3 h-3" aria-hidden="true" />
            <span>Reconnect</span>
          </button>
        )}
      </div>

      {/* Simulation Playback Controls */}
      <div className="flex flex-wrap items-center gap-1.5">
        {supportsAnimation && (
          <>
            <button
              type="button"
              onClick={onPlayPause}
              disabled={!isConnected}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
                playing
                  ? 'bg-amber-600 hover:bg-amber-700 text-white'
                  : 'bg-sky-600 hover:bg-sky-700 text-white'
              }`}
            >
              {playing ? (
                <>
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Play</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onStep}
              disabled={!isConnected || playing}
              aria-label="Step Forward"
              className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg disabled:opacity-45 whitespace-nowrap shrink-0"
            >
              <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Step</span>
            </button>

            <button
              type="button"
              onClick={onReset}
              disabled={!isConnected}
              aria-label="Reset Simulation"
              className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg disabled:opacity-45 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>

            <div className="flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-lg" role="group" aria-label="Simulation Speed">
              {SPEEDS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onChangeSpeed(s)}
                  className={`px-1.5 py-1 text-[11px] font-mono tabular-nums rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    speed === s ? 'bg-white text-slate-900 font-semibold shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>

            <span className="text-xs font-mono tabular-nums text-slate-600 px-1.5 whitespace-nowrap">
              t={simTime.toFixed(2)}s
            </span>
          </>
        )}

        {/* Workspace Tools: Learn Mode, Compare A/B, Fullscreen */}
        <button
          type="button"
          onClick={onToggleLearn}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
            learnOpen
              ? 'bg-sky-600 text-white border-sky-600'
              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Learn</span>
        </button>

        <button
          type="button"
          onClick={onToggleCompare}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
            compareMode
              ? 'bg-amber-600 text-white border-amber-600'
              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
          }`}
        >
          <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Compare</span>
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0"
        >
          {isFullscreen ? (
            <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Multi-Format Backend Exports */}
      <div className="flex flex-wrap items-center gap-1 shrink-0" role="group" aria-label="Export Formats">
        {EXPORT_FORMATS.map((fmt) => {
          const busy = exportingFormat === fmt;
          return (
            <button
              key={fmt}
              type="button"
              onClick={() => onExport(fmt)}
              disabled={exportingFormat !== null}
              className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-mono uppercase font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3 h-3" aria-hidden="true" />
              <span>{busy ? '...' : fmt}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
