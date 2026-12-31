import { BookOpen, CheckCircle2, FlaskConical, HelpCircle, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { LEARNING_LIBRARY } from '../data/learningContent';
import { MathText } from './MathText';

interface LearnExplorePanelProps {
  subtypeId: string;
  onApplyExperiment: (params: Record<string, number | string>) => void;
}

const COMPLETED_QUIZZES_KEY = 'msvl_completed_quizzes_v1';

export function LearnExplorePanel({ subtypeId, onApplyExperiment }: LearnExplorePanelProps) {
  const content = LEARNING_LIBRARY[subtypeId];
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [completedMap, setCompletedMap] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(COMPLETED_QUIZZES_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    setSelectedOption(null);
  }, [subtypeId]);

  if (!content) return null;

  const isMastered = Boolean(completedMap[subtypeId]);
  const masteredCount = Object.values(completedMap).filter(Boolean).length;

  const handleSelectQuiz = (idx: number) => {
    setSelectedOption(idx);
    if (idx === content.quiz.correctIndex) {
      const next = { ...completedMap, [subtypeId]: true };
      setCompletedMap(next);
      try {
        localStorage.setItem(COMPLETED_QUIZZES_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
    }
  };

  return (
    <section
      aria-label="Learn and Explore"
      data-testid="learn-explore-panel"
      className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3.5">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-700">
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            <span>Learn &amp; Explore Guide</span>
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mt-0.5">{content.title}</h3>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono text-slate-600 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg">
          <CheckCircle2
            className={`w-4 h-4 ${isMastered ? 'text-emerald-600' : 'text-slate-400'}`}
            aria-hidden="true"
          />
          <span>
            {isMastered ? 'Checkpoint Passed' : 'Checkpoint Pending'} · {masteredCount} Topics Mastered
          </span>
        </div>
      </div>

      <p className="text-sm leading-relaxed text-slate-700">{content.summary}</p>

      {/* Governing Equations (KaTeX) */}
      <div className="bg-slate-950 text-slate-100 rounded-xl p-4 border border-slate-800 flex flex-col gap-2.5">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-400">
          Governing Mathematical Equations
        </div>
        <div className="flex flex-wrap items-center gap-6 overflow-x-auto py-1">
          {content.equations.map((eq, i) => (
            <div key={i} className="text-base text-slate-100">
              <MathText latex={eq} />
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Step-by-Step Derivation & Variables */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col gap-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            Step-by-Step Derivation &amp; Solver Method
          </h4>
          <ol className="list-decimal list-inside space-y-1.5 text-xs leading-relaxed text-slate-700">
            {content.derivationSteps.map((step, idx) => (
              <li key={idx}>{step}</li>
            ))}
          </ol>

          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600 pt-2 border-t border-slate-200">
            Variables &amp; Units
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {content.variables.map((v) => (
              <div key={v.symbol} className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-sky-800">{v.symbol}</span>
                  <span className="font-mono text-[11px] text-slate-500">{v.unit}</span>
                </div>
                <div className="text-slate-600 mt-0.5">{v.meaning}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Experiments & Real-World Applications */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col gap-3">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
            <FlaskConical className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
            <span>Guided Interactive Experiments</span>
          </h4>
          <div className="flex flex-col gap-2">
            {content.experiments.map((exp) => (
              <div
                key={exp.label}
                className="bg-white border border-slate-200 rounded-lg p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900">{exp.label}</div>
                  <div className="text-xs text-slate-600 mt-0.5">{exp.description}</div>
                </div>
                <button
                  type="button"
                  onClick={() => onApplyExperiment(exp.params)}
                  className="px-3 py-1.5 text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white rounded-md whitespace-nowrap shrink-0 transition-colors"
                >
                  Run Experiment
                </button>
              </div>
            ))}
          </div>

          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600 pt-2 border-t border-slate-200">
            Real-World Scientific Applications
          </h4>
          <ul className="list-disc list-inside space-y-1 text-xs text-slate-700">
            {content.applications.map((app) => (
              <li key={app}>{app}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Checkpoint Quiz */}
      <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-4 flex flex-col gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-800">
          <HelpCircle className="w-4 h-4" aria-hidden="true" />
          <span>Learning Checkpoint Quiz</span>
        </div>
        <div className="text-sm font-medium text-slate-900">{content.quiz.question}</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {content.quiz.options.map((opt, idx) => {
            const isPicked = selectedOption === idx;
            const isRight = idx === content.quiz.correctIndex;
            let btnStyle = 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50';
            if (selectedOption !== null) {
              if (isRight) {
                btnStyle = 'bg-emerald-50 border-emerald-400 text-emerald-900 font-semibold';
              } else if (isPicked) {
                btnStyle = 'bg-rose-50 border-rose-400 text-rose-900';
              }
            }
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelectQuiz(idx)}
                className={`text-left px-3 py-2 text-xs border rounded-lg transition-colors flex items-center justify-between gap-2 ${btnStyle}`}
              >
                <span>{opt}</span>
                {selectedOption !== null && isRight && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                )}
                {selectedOption !== null && isPicked && !isRight && (
                  <XCircle className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
        {selectedOption !== null && (
          <div className="text-xs leading-relaxed text-slate-700 bg-white border border-slate-200 rounded-lg px-3 py-2">
            <span className="font-semibold text-slate-900">Explanation: </span>
            {content.quiz.explanation}
          </div>
        )}
      </div>
    </section>
  );
}
