import React from 'react';
import {
  Menu,
  Layers,
  Save,
  MoreVertical,
  SlidersHorizontal,
  ChevronDown,
  Check,
} from 'lucide-react';
import { ProjectScenario } from '../../types';

export interface AndroidTopBarProps {
  isFa: boolean;
  activeScreenTitle?: string;
  activeScenario: ProjectScenario | null;
  hasConflict?: boolean;
  onOpenNavDrawer?: () => void;
  onOpenQuickSheet: () => void;
  onOpenScenarioSheet: () => void;
  onOpenMenuDrawer: () => void;
  onQuickSave: () => void;
}

export const AndroidTopBar: React.FC<AndroidTopBarProps> = ({
  isFa,
  activeScreenTitle,
  activeScenario,
  hasConflict = false,
  onOpenNavDrawer,
  onOpenQuickSheet,
  onOpenScenarioSheet,
  onOpenMenuDrawer,
  onQuickSave,
}) => {
  const scenarioTitle = activeScenario
    ? isFa
      ? activeScenario.name
      : activeScenario.nameEn || activeScenario.name
    : isFa
    ? 'سناریوی پیش‌فرض'
    : 'Default Scenario';

  const screenTitle =
    activeScreenTitle || (isFa ? 'میز کار تونل' : 'Tunnel Workbench');

  const [savedSuccess, setSavedSuccess] = React.useState(false);

  const handleTouch = (action: () => void) => {
    if (typeof window !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(10);
      } catch {}
    }
    action();
  };

  const handleSaveWithFeedback = () => {
    handleTouch(onQuickSave);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 1800);
  };

  return (
    <header
      dir={isFa ? 'rtl' : 'ltr'}
      className="shrink-0 z-30 bg-[#0b1120] border-b border-slate-800/90 text-slate-100 select-none pt-safe w-full max-w-full min-w-0"
    >
      {/* Material Design 3 Single-Row TopAppBar (56px) */}
      <div className="max-w-3xl mx-auto px-1.5 sm:px-3 h-14 flex items-center justify-between gap-1">
        {/* Start: Navigation Drawer Trigger (☰) */}
        <button
          type="button"
          onClick={() => handleTouch(onOpenNavDrawer || onOpenMenuDrawer)}
          className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full hover:bg-slate-800/80 active:bg-slate-800 text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0 active:scale-95"
          aria-label={isFa ? 'منوی ناوبری برنامه' : 'Open Navigation Drawer'}
          title={isFa ? 'منوی برنامه و ماژول‌ها' : 'Navigation Drawer'}
        >
          <Menu className="w-5 h-5 text-slate-100" />
        </button>

        {/* Center/Start Title & Tappable Scenario Subtitle */}
        <div className="flex-1 min-w-0 flex flex-col justify-center px-1">
          <h1 className="text-[15px] font-bold text-slate-100 truncate leading-tight">
            {screenTitle}
          </h1>
          <button
            type="button"
            onClick={() => handleTouch(onOpenScenarioSheet)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-300/90 hover:text-amber-200 active:opacity-75 truncate text-start cursor-pointer py-0.5 max-w-full"
            title={isFa ? 'تغییر سناریوی پروژه' : 'Switch Project Scenario'}
          >
            <Layers className="w-3 h-3 text-amber-400 shrink-0" />
            <span className="truncate">{scenarioTitle}</span>
            <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
          </button>
        </div>

        {/* End: Max 3 Material Icon Actions (Quick Tune, Quick Save, Overflow) */}
        <div className="flex items-center gap-0.5 shrink-0">
          {/* Quick Parameter Tune */}
          <button
            type="button"
            onClick={() => handleTouch(onOpenQuickSheet)}
            className="relative w-11 h-11 min-w-[44px] min-h-[44px] rounded-full hover:bg-slate-800/80 active:bg-slate-800 text-slate-200 flex items-center justify-center transition-colors cursor-pointer active:scale-95"
            aria-label={isFa ? 'تنظیم سریع پارامترها' : 'Quick Tune Parameters'}
            title={isFa ? 'تنظیم سریع پارامترها' : 'Quick Tune Parameters'}
          >
            <SlidersHorizontal className="w-[18px] h-[18px] text-amber-400" />
            {hasConflict && (
              <span
                className="absolute top-2.5 end-2.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-[#0b1120]"
                aria-hidden="true"
              />
            )}
          </button>

          {/* Quick Save */}
          <button
            type="button"
            onClick={handleSaveWithFeedback}
            className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center transition-colors cursor-pointer active:scale-95 ${
              savedSuccess
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'hover:bg-slate-800/80 active:bg-slate-800 text-emerald-400'
            }`}
            aria-label={isFa ? 'ذخیره سریع تغییرات' : 'Quick Save'}
            title={isFa ? 'ذخیره سریع تغییرات' : 'Quick Save'}
          >
            {savedSuccess ? (
              <Check className="w-5 h-5 text-emerald-400" />
            ) : (
              <Save className="w-[18px] h-[18px] text-emerald-400" />
            )}
          </button>

          {/* Overflow Options (⋮) */}
          <button
            type="button"
            onClick={() => handleTouch(onOpenMenuDrawer)}
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full hover:bg-slate-800/80 active:bg-slate-800 text-slate-200 flex items-center justify-center transition-colors cursor-pointer active:scale-95"
            aria-label={isFa ? 'امکانات و فایل‌ها' : 'More Options'}
            title={isFa ? 'امکانات و تنظیمات' : 'More Options'}
          >
            <MoreVertical className="w-5 h-5 text-slate-300" />
          </button>
        </div>
      </div>
    </header>
  );
};
