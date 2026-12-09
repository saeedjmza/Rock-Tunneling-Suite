import React from 'react';
import {
  X,
  SlidersHorizontal,
  Plus,
  Minus,
  Layers,
  Cpu,
  Grid,
  Ruler,
  Clock,
  Weight,
  Sparkles,
  Shield,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { calculateStandUpTime } from '../../utils/rmrCalculation';
import { calculateQStandUpTime } from '../../utils/qCalculation';
import { checkGeotechnicalConsistency } from '../../utils/consistencyValidation';

export interface AndroidQuickSheetProps {
  isOpen: boolean;
  onClose: () => void;
  isFa: boolean;
  span: number;
  rmr: number;
  qValue: number;
  gsi: number;
  depth: number;
  ucs: number;
  esr: number;
  onUpdateSpan: (val: number) => void;
  onUpdateRmr: (val: number) => void;
  onUpdateQValue: (val: number) => void;
  onUpdateGsi: (val: number) => void;
  onUpdateDepth: (val: number) => void;
  onUpdateUcs: (val: number) => void;
  onSyncGsiFromRmr: (newGsi: number) => void;
  onSyncQFromRmr: (newQ: number) => void;
}

const COMMON_Q_PRESETS = [0.01, 0.1, 0.5, 1.0, 4.0, 10.0, 40.0];

export const AndroidQuickSheet: React.FC<AndroidQuickSheetProps> = ({
  isOpen,
  onClose,
  isFa,
  span,
  rmr,
  qValue,
  gsi,
  depth,
  ucs,
  esr,
  onUpdateSpan,
  onUpdateRmr,
  onUpdateQValue,
  onUpdateGsi,
  onUpdateDepth,
  onUpdateUcs,
  onSyncGsiFromRmr,
  onSyncQFromRmr,
}) => {
  if (!isOpen) return null;

  const rmrResult = calculateStandUpTime(span, rmr);
  const qResult = calculateQStandUpTime(span, qValue, esr);
  const consistency = checkGeotechnicalConsistency(rmr, gsi, qValue);

  const stepChange = (current: number, delta: number, min: number, max: number, decimals = 1): number => {
    const next = Math.max(min, Math.min(max, current + delta));
    return Number(next.toFixed(decimals));
  };

  const handleVibrate = () => {
    if (typeof window !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(8);
      } catch {}
    }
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
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-100">
                {isFa ? 'تنظیم سریع پارامترهای کلیدی' : 'Quick Geotechnical HUD'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {isFa ? 'تغییر همزمان و ارزیابی آنی پایداری' : 'Real-time parameter tuning'}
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

        {/* Live Output Mini Cards */}
        <div className="p-4 bg-slate-950/60 border-b border-slate-800 grid grid-cols-3 gap-2 shrink-0">
          <div className="p-2 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
            <span className="text-[10px] text-slate-400 block mb-0.5">
              {isFa ? 'زمان پایداری' : 'Stand-up'}
            </span>
            <span className="font-mono text-xs font-bold text-amber-400 block truncate">
              {isFa ? rmrResult.formattedTimeFa : rmrResult.formattedTimeEn}
            </span>
          </div>

          <div className="p-2 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
            <span className="text-[10px] text-slate-400 block mb-0.5">
              {isFa ? 'رده کیفی سنگ' : 'Rock Class'}
            </span>
            <span className={`font-mono text-xs font-bold block truncate ${rmrResult.rockClass.textColor}`}>
              {rmrResult.rockClass.code} · {isFa ? rmrResult.rockClass.nameFa : rmrResult.rockClass.nameEn}
            </span>
          </div>

          <div className="p-2 rounded-xl bg-slate-900/80 border border-slate-800 text-center">
            <span className="text-[10px] text-slate-400 block mb-0.5">
              {isFa ? 'حداکثر دهانه خودپایدار' : 'Max Span'}
            </span>
            <span className="font-mono text-xs font-bold text-emerald-400 block">
              {rmrResult.maxAllowableSpan} m
            </span>
          </div>
        </div>

        {/* Inconsistency quick-fix notification */}
        {consistency.hasConflict && (
          <div className="mx-4 mt-3 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 text-amber-300 text-[11px]">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{isFa ? 'عدم تطابق بین RMR و GSI' : 'RMR & GSI mismatch'}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                handleVibrate();
                onSyncGsiFromRmr(consistency.expectedGsiFromRmr);
                onSyncQFromRmr(consistency.expectedQFromRmr);
              }}
              className="px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-[10px] shrink-0"
            >
              {isFa ? 'همگام‌سازی سریع' : 'Sync All'}
            </button>
          </div>
        )}

        {/* Scrollable Sliders & Steppers */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs pb-8">
          {/* 1. TUNNEL SPAN (دهانه تونل) */}
          <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                <Ruler className="w-3.5 h-3.5 text-blue-400" />
                <span>{isFa ? 'دهانه تونل (Span B)' : 'Tunnel Span (B)'}</span>
              </span>
              <span className="font-mono text-sm font-bold text-blue-400">
                {span} m
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  handleVibrate();
                  onUpdateSpan(stepChange(span, -0.5, 1.0, 30.0, 1));
                }}
                className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-slate-200 font-bold flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                type="range"
                min="1.0"
                max="25.0"
                step="0.25"
                value={span}
                onChange={(e) => onUpdateSpan(Number(e.target.value))}
                className="flex-1 accent-blue-500 h-2 bg-slate-800 rounded-lg cursor-pointer"
              />
              <button
                type="button"
                onClick={() => {
                  handleVibrate();
                  onUpdateSpan(stepChange(span, 0.5, 1.0, 30.0, 1));
                }}
                className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-slate-200 font-bold flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 2. BIENIAWSKI RMR */}
          <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-amber-400" />
                <span>{isFa ? 'شاخص RMR بینیاوسکی (1989)' : 'Bieniawski RMR (1989)'}</span>
              </span>
              <span className="font-mono text-sm font-bold text-amber-400">
                {rmr}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  handleVibrate();
                  onUpdateRmr(stepChange(rmr, -1, 0, 100, 0));
                }}
                className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-slate-200 font-bold flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                value={rmr}
                onChange={(e) => onUpdateRmr(Number(e.target.value))}
                className="flex-1 accent-amber-500 h-2 bg-slate-800 rounded-lg cursor-pointer"
              />
              <button
                type="button"
                onClick={() => {
                  handleVibrate();
                  onUpdateRmr(stepChange(rmr, 1, 0, 100, 0));
                }}
                className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-slate-200 font-bold flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 3. BARTON Q-SYSTEM */}
          <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-teal-400" />
                <span>{isFa ? 'شاخص کیفی Q بارتون' : 'Barton Q-Value'}</span>
              </span>
              <span className="font-mono text-sm font-bold text-teal-400">
                {qValue}
              </span>
            </div>
            {/* Quick Log Preset Buttons */}
            <div className="grid grid-cols-7 gap-1">
              {COMMON_Q_PRESETS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    handleVibrate();
                    onUpdateQValue(q);
                  }}
                  className={`py-1.5 px-0.5 rounded-lg text-[10px] font-mono font-bold transition-colors cursor-pointer text-center ${
                    qValue === q
                      ? 'bg-teal-600 text-white shadow-sm'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-750'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* 4. HOEK-BROWN GSI */}
          <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                <Grid className="w-3.5 h-3.5 text-purple-400" />
                <span>{isFa ? 'شاخص مقاومت زمین‌شناسی (GSI)' : 'Geological Strength Index (GSI)'}</span>
              </span>
              <span className="font-mono text-sm font-bold text-purple-400">
                {gsi}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  handleVibrate();
                  onUpdateGsi(stepChange(gsi, -2, 5, 100, 0));
                }}
                className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-slate-200 font-bold flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                type="range"
                min="5"
                max="100"
                step="1"
                value={gsi}
                onChange={(e) => onUpdateGsi(Number(e.target.value))}
                className="flex-1 accent-purple-500 h-2 bg-slate-800 rounded-lg cursor-pointer"
              />
              <button
                type="button"
                onClick={() => {
                  handleVibrate();
                  onUpdateGsi(stepChange(gsi, 2, 5, 100, 0));
                }}
                className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-slate-200 font-bold flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 5. OVERBURDEN DEPTH & INTACT UCS */}
          <div className="grid grid-cols-2 gap-2">
            {/* Depth */}
            <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-300 font-medium">
                  {isFa ? 'عمق روباره H' : 'Depth H'}
                </span>
                <span className="font-mono font-bold text-cyan-400">{depth}m</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    handleVibrate();
                    onUpdateDepth(stepChange(depth, -20, 10, 2000, 0));
                  }}
                  className="flex-1 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-slate-200 font-bold flex items-center justify-center cursor-pointer"
                >
                  -20
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleVibrate();
                    onUpdateDepth(stepChange(depth, 20, 10, 2000, 0));
                  }}
                  className="flex-1 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-slate-200 font-bold flex items-center justify-center cursor-pointer"
                >
                  +20
                </button>
              </div>
            </div>

            {/* UCS */}
            <div className="p-3 rounded-2xl bg-slate-900 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-300 font-medium">
                  {isFa ? 'مقاومت فشاری UCS' : 'Intact UCS'}
                </span>
                <span className="font-mono font-bold text-rose-400">{ucs} MPa</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    handleVibrate();
                    onUpdateUcs(stepChange(ucs, -10, 1, 300, 0));
                  }}
                  className="flex-1 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-slate-200 font-bold flex items-center justify-center cursor-pointer"
                >
                  -10
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleVibrate();
                    onUpdateUcs(stepChange(ucs, 10, 1, 300, 0));
                  }}
                  className="flex-1 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-slate-200 font-bold flex items-center justify-center cursor-pointer"
                >
                  +10
                </button>
              </div>
            </div>
          </div>

          {/* Done Button */}
          <button
            type="button"
            onClick={onClose}
            className="w-full h-11 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 active:scale-98 transition-transform cursor-pointer"
          >
            <span>{isFa ? 'تأیید و مشاهده نتایج' : 'Apply & View Results'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
