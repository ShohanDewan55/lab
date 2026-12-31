import { useState } from 'react';
import { AlertTriangle, Play, ShieldCheck, Terminal } from 'lucide-react';
import { SANDBOX_TEMPLATES } from '../config/presets';
import { executeSandbox } from '../services/labApi';
import type { SandboxResult } from '../types/lab';

export function SandboxPanel() {
  const [code, setCode] = useState<string>(SANDBOX_TEMPLATES[0].code);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SandboxResult | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);

  const handleRun = async () => {
    setRunning(true);
    setRequestError(null);
    try {
      const res = await executeSandbox(code);
      setResult(res);
    } catch (err) {
      setRequestError(err instanceof Error ? err.message : 'Failed to run sandbox');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Left Editor Pane */}
      <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Python Scientific Sandbox</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Isolated subprocess with AST validation, 4s CPU / 5s wall timeout, and whitelisted NumPy, SciPy, SymPy, and Matplotlib.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Sandboxed</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SANDBOX_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => setCode(tpl.code)}
              className="px-2.5 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {tpl.label}
            </button>
          ))}
        </div>

        <div>
          <label htmlFor="sandbox-editor" className="sr-only">
            Python Code Editor
          </label>
          <textarea
            id="sandbox-editor"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            rows={15}
            spellCheck={false}
            className="w-full p-3.5 text-xs leading-relaxed font-mono bg-slate-950 text-slate-100 border border-slate-800 rounded-lg focus:outline-none focus:border-sky-500 resize-y"
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500">
            Pre-loaded: <code className="font-mono text-slate-700">np, sp, scipy, plt, math</code>
          </span>
          <button
            type="button"
            onClick={handleRun}
            disabled={running}
            className="inline-flex items-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold rounded-lg disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            <span>{running ? 'Executing...' : 'Run Python'}</span>
          </button>
        </div>
      </div>

      {/* Right Output & Plot Pane */}
      <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Terminal className="w-4 h-4 text-slate-600" aria-hidden="true" />
            <span>Execution Output</span>
          </div>
          {result && (
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {result.ok ? 'Completed' : 'Blocked / Error'} · {result.elapsed_ms.toFixed(1)} ms
            </span>
          )}
        </div>

        {requestError && (
          <div role="alert" className="p-3 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-lg">
            {requestError}
          </div>
        )}

        {result?.error && (
          <div
            role="alert"
            data-testid="sandbox-error"
            className="p-3.5 bg-rose-50 border border-rose-200 text-rose-900 text-xs font-mono rounded-lg flex items-start gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
            <pre className="whitespace-pre-wrap break-words">{result.error}</pre>
          </div>
        )}

        {result?.image_base64 && (
          <div className="bg-slate-950 border border-slate-800 rounded-lg overflow-hidden">
            <img
              src={result.image_base64}
              alt="Matplotlib output plot from Python sandbox"
              className="w-full h-auto object-contain"
            />
          </div>
        )}

        <div className="flex-1 min-h-[160px] bg-slate-950 border border-slate-800 rounded-lg p-3.5 font-mono text-xs text-slate-200 overflow-auto">
          {!result && !running && (
            <span className="text-slate-500">Run a script to view stdout and Matplotlib plots.</span>
          )}
          {running && <span className="text-sky-400">Executing in isolated Python sandbox...</span>}
          {result && result.stdout && <pre className="whitespace-pre-wrap">{result.stdout}</pre>}
          {result && !result.stdout && !result.error && !result.image_base64 && (
            <span className="text-slate-400">Script finished with no output.</span>
          )}
          {result && result.stderr && (
            <pre className="whitespace-pre-wrap text-amber-300 mt-2">{result.stderr}</pre>
          )}
        </div>
      </div>
    </div>
  );
}
