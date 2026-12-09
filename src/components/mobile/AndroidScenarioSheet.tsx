import React, { useState, useEffect } from 'react';
import {
  X,
  Layers,
  Check,
  Plus,
  Sparkles,
  FolderOpen,
  ArrowRight,
} from 'lucide-react';
import { ProjectScenario } from '../../types';
import { loadAllScenarios } from '../../utils/scenarioStorage';

export interface AndroidScenarioSheetProps {
  isOpen: boolean;
  onClose: () => void;
  isFa: boolean;
  activeScenario: ProjectScenario | null;
  onSelectScenario: (scenario: ProjectScenario) => void;
  onNewScenario: () => void;
  onOpenManageScenarios: () => void;
}

export const AndroidScenarioSheet: React.FC<AndroidScenarioSheetProps> = ({
  isOpen,
  onClose,
  isFa,
  activeScenario,
  onSelectScenario,
  onNewScenario,
  onOpenManageScenarios,
}) => {
  const [scenarios, setScenarios] = useState<ProjectScenario[]>([]);

  useEffect(() => {
    if (isOpen) {
      setScenarios(loadAllScenarios());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSelect = (sc: ProjectScenario) => {
    if (typeof window !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(10);
      } catch {}
    }
    onSelectScenario(sc);
    onClose();
  };

  return (
    <div
      dir={isFa ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 flex flex-col justify-end bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg mx-auto bg-slate-900 border-t border-slate-700/80 rounded-t-3xl shadow-2xl max-h-[85vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Grab Handle */}
        <div className="pt-3 pb-1 flex justify-center shrink-0">
          <div className="w-12 h-1.5 rounded-full bg-slate-600" />
        </div>

        {/* Header */}
        <div className="px-5 py-3 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-xl bg-amber-500/20 text-amber-300">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">
                {isFa ? 'انتخاب سناریوی ژئوتکنیکی' : 'Select Project Scenario'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {isFa ? 'سوئیچ سریع بین پروژه‌ها و مقاطع حفاری (*.STEMD)' : 'Quick-switch tunnel profiles'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scenarios List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2 text-xs pb-6">
          {scenarios.map((sc) => {
            const isSelected = activeScenario?.id === sc.id;
            const name = isFa ? sc.name : sc.nameEn || sc.name;
            const desc = isFa ? sc.description : sc.descriptionEn || sc.description;
            const d = sc.data;

            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => handleSelect(sc)}
                className={`w-full p-3.5 rounded-2xl border text-start transition-all cursor-pointer flex items-center justify-between gap-3 active:scale-[0.99] ${
                  isSelected
                    ? 'bg-amber-500/15 border-amber-500/60 shadow-lg shadow-amber-500/10 ring-1 ring-amber-500/40'
                    : 'bg-slate-900/90 border-slate-800 hover:border-slate-700 active:bg-slate-850'
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-sm text-slate-100 truncate">
                      {name}
                    </span>
                    {isSelected && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/25 border border-amber-500/50 text-amber-300 font-bold text-[10px] shrink-0">
                        {isFa ? 'فعال' : 'Active'}
                      </span>
                    )}
                  </div>
                  {desc && (
                    <p className="text-[11px] text-slate-400 line-clamp-1 mb-2">
                      {desc}
                    </p>
                  )}

                  {/* Geotechnical Quick Badges */}
                  <div className="flex items-center gap-1.5 text-[10px] font-mono flex-wrap">
                    <span className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-blue-300">
                      B: <strong>{d.span}m</strong>
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-amber-300">
                      RMR: <strong>{d.rmr}</strong>
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-teal-300">
                      Q: <strong>{d.qValue}</strong>
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-purple-300">
                      GSI: <strong>{d.gsi}</strong>
                    </span>
                    {d.depth && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-800 text-cyan-300">
                        H: <strong>{d.depth}m</strong>
                      </span>
                    )}
                  </div>
                </div>

                <div className="shrink-0 flex items-center justify-center">
                  {isSelected ? (
                    <div className="w-7 h-7 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center font-bold">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </div>
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 text-slate-400 flex items-center justify-center">
                      <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                    </div>
                  )}
                </div>
              </button>
            );
          })}

          {/* Action Row */}
          <div className="pt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onNewScenario();
              }}
              className="p-3 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isFa ? 'سناریوی جدید' : 'New Scenario'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenManageScenarios();
              }}
              className="p-3 rounded-xl bg-slate-800 hover:bg-slate-750 border border-slate-700 text-slate-200 font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>{isFa ? 'مدیریت سناریوها' : 'Manage All'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
