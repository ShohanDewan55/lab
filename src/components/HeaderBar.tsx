import { Download } from 'lucide-react';
import type { LabModule } from '../types/lab';

interface HeaderBarProps {
  activeModule: LabModule;
  onSelectModule: (mod: LabModule) => void;
  onQuickExport: () => void;
  exporting: boolean;
}

const NAV_ITEMS: { id: LabModule; label: string }[] = [
  { id: 'mathematics', label: 'Mathematics' },
  { id: 'physics', label: 'Physics' },
  { id: 'waves', label: 'Waves' },
  { id: 'fractals', label: 'Fractals' },
  { id: 'chemistry', label: 'Chem & Bio' },
  { id: 'sandbox', label: 'Python Sandbox' },
];

export function HeaderBar({
  activeModule,
  onSelectModule,
  onQuickExport,
  exporting,
}: HeaderBarProps) {
  return (
    <header className="flex items-center justify-between gap-4 px-4 sm:px-6 py-3.5 bg-white border-b border-slate-200">
      <a
        href="#top"
        onClick={(e) => {
          e.preventDefault();
          onSelectModule('mathematics');
        }}
        className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-600 rounded-sm"
      >
        Math &amp; Science Visual Lab
      </a>

      <nav aria-label="Laboratory Modules" className="hidden lg:flex items-center gap-5 xl:gap-6">
        {NAV_ITEMS.map((item) => {
          const isActive = activeModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectModule(item.id)}
              className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 focus-visible:outline-2 focus-visible:outline-sky-600 ${
                isActive
                  ? 'text-sky-700 border-sky-600'
                  : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onQuickExport}
          disabled={exporting || activeModule === 'sandbox'}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{exporting ? 'Exporting...' : 'Export PNG'}</span>
        </button>
      </div>
    </header>
  );
}
