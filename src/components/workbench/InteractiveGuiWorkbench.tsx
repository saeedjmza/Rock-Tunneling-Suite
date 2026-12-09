import React, { useState, useMemo } from 'react';
import {
  Sliders,
  Calculator,
  Compass,
  Layers,
  Grid,
  Clock,
  Shield,
  Weight,
  Pickaxe,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Sparkles,
  RotateCcw,
  Copy,
  Check,
  FileText,
  Activity,
  Droplets,
  Ruler,
  Cpu,
  Eye,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  AppMainTab,
  RockClassInfo,
  QCalculationResult,
} from '../../types';
import {
  calculateStandUpTime,
  getRockClass,
} from '../../utils/rmrCalculation';
import {
  calculateQStandUpTime,
  getBartonSupportDetailed,
  calculateQValue,
  getQClass,
} from '../../utils/qCalculation';
import {
  calculateHoekBrownParams,
} from '../../utils/gsiCalculation';
import {
  calculateFranklinExcavability,
  calculateGsiExcavability,
} from '../../utils/excavabilityCalculation';
import {
  calculateRqdSupport,
  calculateRussoSupport,
  calculateGsiSupport,
} from '../../utils/supportCalculation';
import {
  calculateTerzaghiRockLoad,
  calculateBartonRockLoad,
  calculateCordingRockLoad,
  calculateHoekCriticalSupportPressure,
  autoSuggestTerzaghiCondition,
} from '../../utils/rockLoadCalculation';
import {
  checkGeotechnicalConsistency,
} from '../../utils/consistencyValidation';
import {
  GroundwaterConditionKey,
  GROUNDWATER_CONDITIONS,
  jwToGroundwaterKey,
  groundwaterKeyToRmrRating,
  groundwaterKeyToJw,
} from '../../utils/waterConditions';
import { GeotechnicalWarningBanner } from '../GeotechnicalWarningBanner';

export interface InteractiveGuiWorkbenchProps {
  span: number;
  onUpdateSpan: (val: number) => void;
  height?: number;
  onUpdateHeight?: (val: number) => void;
  depth: number;
  onUpdateDepth: (val: number) => void;
  rmr: number;
  onUpdateRmr: (val: number) => void;
  qValue: number;
  onUpdateQ: (val: number) => void;
  esr: number;
  onUpdateEsr: (val: number) => void;
  gsi: number;
  onUpdateGsi: (val: number) => void;
  ucs: number;
  onUpdateUcs: (val: number) => void;
  rqd: number;
  onUpdateRqd: (val: number) => void;
  unitWeight: number;
  onUpdateUnitWeight: (val: number) => void;
  kRatio: number;
  onUpdateKRatio: (val: number) => void;
  jointSpacing: number;
  onUpdateJointSpacing: (val: number) => void;
  jointSets?: number;
  onUpdateJointSets?: (val: number) => void;
  jr?: number;
  onUpdateJr?: (val: number) => void;
  ja?: number;
  onUpdateJa?: (val: number) => void;
  srf?: number;
  onUpdateSrf?: (val: number) => void;
  mi?: number;
  onUpdateMi?: (val: number) => void;
  pointLoadIs50: number;
  onUpdatePointLoadIs50: (val: number) => void;
  groundwaterCondition?: GroundwaterConditionKey;
  onUpdateGroundwaterCondition?: (key: GroundwaterConditionKey) => void;
  onOpenRmrWizard?: () => void;
  onOpenQWizard?: () => void;
  onNavigateToTab?: (tab: AppMainTab) => void;
  lang: 'fa' | 'en';
}

export const InteractiveGuiWorkbench: React.FC<InteractiveGuiWorkbenchProps> = ({
  span,
  onUpdateSpan,
  height,
  onUpdateHeight,
  depth,
  onUpdateDepth,
  rmr,
  onUpdateRmr,
  qValue,
  onUpdateQ,
  esr,
  onUpdateEsr,
  gsi,
  onUpdateGsi,
  ucs,
  onUpdateUcs,
  rqd,
  onUpdateRqd,
  unitWeight,
  onUpdateUnitWeight,
  kRatio,
  onUpdateKRatio,
  jointSpacing,
  onUpdateJointSpacing,
  jointSets = 9,
  onUpdateJointSets,
  jr = 2.0,
  onUpdateJr,
  ja = 1.0,
  onUpdateJa,
  srf = 1.0,
  onUpdateSrf,
  mi = 12,
  onUpdateMi,
  pointLoadIs50,
  onUpdatePointLoadIs50,
  groundwaterCondition = 'damp',
  onUpdateGroundwaterCondition,
  onOpenRmrWizard,
  onOpenQWizard,
  onNavigateToTab,
  lang,
}) => {
  const isFa = lang === 'fa';
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [inputSection, setInputSection] = useState<'all' | 'geometry' | 'rock' | 'discontinuities' | 'water_stress'>('all');

  const effectiveHeight = height ?? span;

  // Real-time Consistency Validation
  const consistencyReport = useMemo(() => {
    return checkGeotechnicalConsistency(rmr, gsi, qValue);
  }, [rmr, gsi, qValue]);

  // Real-time Calculations
  const rmrStandUp = useMemo(() => {
    return calculateStandUpTime(span, rmr);
  }, [span, rmr]);

  const qStandUp = useMemo(() => {
    return calculateQStandUpTime(span, qValue, esr);
  }, [span, qValue, esr]);

  const supportDetailed = useMemo(() => {
    return qStandUp.supportDetailed || getBartonSupportDetailed(qValue, span, esr);
  }, [qStandUp.supportDetailed, qValue, span, esr]);

  const hbParams = useMemo(() => {
    return calculateHoekBrownParams(gsi, ucs, mi, 0.0);
  }, [gsi, ucs, mi]);

  const franklinResult = useMemo(() => {
    return calculateFranklinExcavability(jointSpacing, pointLoadIs50);
  }, [jointSpacing, pointLoadIs50]);

  const gsiExcavResult = useMemo(() => {
    return calculateGsiExcavability(gsi, ucs);
  }, [gsi, ucs]);

  const terzaghiCond = useMemo(() => {
    return autoSuggestTerzaghiCondition(rmr, rqd, depth, ucs);
  }, [rmr, rqd, depth, ucs]);

  const terzaghiResult = useMemo(() => {
    return calculateTerzaghiRockLoad(terzaghiCond, span, effectiveHeight, unitWeight);
  }, [terzaghiCond, span, effectiveHeight, unitWeight]);

  const cordingResult = useMemo(() => {
    return calculateCordingRockLoad(span, effectiveHeight, unitWeight, rqd);
  }, [span, effectiveHeight, unitWeight, rqd]);

  const bartonRockLoadResult = useMemo(() => {
    return calculateBartonRockLoad(qValue, jointSets, jr, esr, span, unitWeight);
  }, [qValue, jointSets, jr, esr, span, unitWeight]);

  const hoekRockLoadResult = useMemo(() => {
    return calculateHoekCriticalSupportPressure(depth, unitWeight, ucs, gsi, kRatio);
  }, [depth, unitWeight, ucs, gsi, kRatio]);

  const russoResult = useMemo(() => {
    return calculateRussoSupport(gsi, span, depth, ucs, unitWeight, kRatio, 10);
  }, [gsi, span, depth, ucs, unitWeight, kRatio]);

  // Preset Handler
  const applyPreset = (presetKey: 'granite' | 'sandstone' | 'shale' | 'fault') => {
    if (presetKey === 'granite') {
      onUpdateSpan(6.0);
      onUpdateDepth(250);
      onUpdateRmr(78);
      onUpdateQ(28);
      onUpdateGsi(75);
      onUpdateUcs(160);
      onUpdatePointLoadIs50(6.5);
      onUpdateRqd(90);
      onUpdateJointSpacing(1.2);
      onUpdateJointSets?.(4);
      onUpdateJr?.(3.0);
      onUpdateJa?.(1.0);
      onUpdateSrf?.(1.0);
      onUpdateGroundwaterCondition?.('dry');
    } else if (presetKey === 'sandstone') {
      onUpdateSpan(7.5);
      onUpdateDepth(180);
      onUpdateRmr(58);
      onUpdateQ(4.5);
      onUpdateGsi(55);
      onUpdateUcs(65);
      onUpdatePointLoadIs50(2.6);
      onUpdateRqd(70);
      onUpdateJointSpacing(0.35);
      onUpdateJointSets?.(9);
      onUpdateJr?.(2.0);
      onUpdateJa?.(1.0);
      onUpdateSrf?.(1.0);
      onUpdateGroundwaterCondition?.('damp');
    } else if (presetKey === 'shale') {
      onUpdateSpan(5.5);
      onUpdateDepth(380);
      onUpdateRmr(35);
      onUpdateQ(0.45);
      onUpdateGsi(35);
      onUpdateUcs(22);
      onUpdatePointLoadIs50(0.8);
      onUpdateRqd(40);
      onUpdateJointSpacing(0.08);
      onUpdateJointSets?.(12);
      onUpdateJr?.(1.5);
      onUpdateJa?.(3.0);
      onUpdateSrf?.(2.5);
      onUpdateGroundwaterCondition?.('wet');
    } else if (presetKey === 'fault') {
      onUpdateSpan(4.5);
      onUpdateDepth(150);
      onUpdateRmr(18);
      onUpdateQ(0.04);
      onUpdateGsi(20);
      onUpdateUcs(8);
      onUpdatePointLoadIs50(0.25);
      onUpdateRqd(15);
      onUpdateJointSpacing(0.02);
      onUpdateJointSets?.(15);
      onUpdateJr?.(1.0);
      onUpdateJa?.(4.0);
      onUpdateSrf?.(5.0);
      onUpdateGroundwaterCondition?.('dripping');
    }
  };

  const handleCopySummary = () => {
    const summaryText = `${isFa ? 'خلاصه نتایج میز کار ژئومکانیکی تونل (GUI Workbench):' : 'Tunnel Geomechanical Workbench Summary:'}
• ${isFa ? 'دهانه تونل:' : 'Tunnel Span:'} ${span} m | ${isFa ? 'عمق روباره:' : 'Depth:'} ${depth} m | ESR: ${esr}
• ${isFa ? 'رده کیفی بینیاوسکی:' : 'Bieniawski RMR89:'} ${rmr} (${rmrStandUp.rockClass.nameFa})
• ${isFa ? 'شاخص Q بارتون:' : 'Barton Q-Value:'} ${qValue} (${qStandUp.qClass.nameFa})
• ${isFa ? 'شاخص GSI هوک:' : 'Hoek GSI:'} ${gsi} (Scm = ${hbParams.sigmaCm} MPa)
• ${isFa ? 'زمان خودپایداری دهانه:' : 'Stand-up Time:'} ${rmrStandUp.formattedTimeFa} (${isFa ? 'حداکثر دهانه خودایستا:' : 'Max span:'} ${rmrStandUp.maxAllowableSpan} m)
• ${isFa ? 'نگهداری Q بارتون:' : 'Barton Support:'} ${supportDetailed.sfr.thicknessRangeFa} | راک‌بولت L=${qStandUp.boltLength}m (${supportDetailed.sfr.boltSpacingFa})
• ${isFa ? 'فشار بار سنگ سقف ترزاقی:' : 'Terzaghi Load:'} ${terzaghiResult.pvAvgKPa} kPa (Hp = ${terzaghiResult.hpAvgM} m)
• ${isFa ? 'روش پیشنهادی حفاری فرانکلین:' : 'Franklin Excavation:'} ${franklinResult.categoryNameFa}`;

    navigator.clipboard.writeText(summaryText);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2500);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Banner: GUI Workbench Header & Quick Geological Presets */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-950 border border-indigo-500/30 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500/25 to-blue-500/25 border border-indigo-500/40 flex items-center justify-center text-indigo-400 shadow-lg shadow-indigo-500/15 shrink-0">
            <Calculator className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-bold text-slate-100 flex items-center gap-2">
                <span>{isFa ? 'میز کار تعاملی ورودی و خروجی مهندسی تونل' : 'Interactive Geotechnical GUI Workbench'}</span>
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[10.5px] font-mono font-bold border border-indigo-500/30">
                Live I/O Dashboard
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {isFa
                ? 'تنظیم کلیه پارامترهای ژئوتکنیکی در پنل ورودی‌ها و مشاهده بلادرنگ خروجی‌های طبقه‌بندی، پایداری، نگهداری، بار سنگ و حفاری'
                : 'Adjust design parameters on the left and monitor real-time classification, stability, empirical support, rock load and excavation outputs on the right'}
            </p>
          </div>
        </div>

        {/* Quick Rock Mass Presets Bar */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-semibold text-slate-300 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>{isFa ? 'سناریوهای سریع:' : 'Quick Presets:'}</span>
          </span>
          <button
            type="button"
            onClick={() => applyPreset('granite')}
            className="px-2.5 py-1.5 min-h-[36px] rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium cursor-pointer transition-all active:scale-95"
            title={isFa ? 'گرانیت سخت و بکر با مقاومت و کیفیت بالا' : 'Hard massive granite'}
          >
            {isFa ? 'گرانیت سخت' : 'Granite'}
          </button>
          <button
            type="button"
            onClick={() => applyPreset('sandstone')}
            className="px-2.5 py-1.5 min-h-[36px] rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium cursor-pointer transition-all active:scale-95"
            title={isFa ? 'ماسه سنگ متوسط با ۳ دسته درزه' : 'Medium jointed sandstone'}
          >
            {isFa ? 'ماسه سنگ متوسط' : 'Sandstone'}
          </button>
          <button
            type="button"
            onClick={() => applyPreset('shale')}
            className="px-2.5 py-1.5 min-h-[36px] rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium cursor-pointer transition-all active:scale-95"
            title={isFa ? 'مارن و شیل ضعیف و پتانسیل مچاله شوندگی' : 'Weak squeezing shale'}
          >
            {isFa ? 'شیل مچاله‌شونده' : 'Shale'}
          </button>
          <button
            type="button"
            onClick={() => applyPreset('fault')}
            className="px-2.5 py-1.5 min-h-[36px] rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium cursor-pointer transition-all active:scale-95"
            title={isFa ? 'زون گسله کاملاً خرد شده با بار سنگ شدید' : 'Crushed fault zone'}
          >
            {isFa ? 'زون گسله' : 'Fault Zone'}
          </button>
        </div>
      </div>

      {/* Geotechnical Inconsistency Alert Banner */}
      {consistencyReport.hasConflict && (
        <GeotechnicalWarningBanner
          report={consistencyReport}
          currentRmr={rmr}
          currentGsi={gsi}
          currentQ={qValue}
          onSyncGsiFromRmr={(newGsi) => onUpdateGsi(newGsi)}
          onSyncRmrFromGsi={(newRmr) => onUpdateRmr(newRmr)}
          onSyncQFromRmr={(newQ) => onUpdateQ(newQ)}
          onSyncQFromGsi={(newQ) => onUpdateQ(newQ)}
          onSyncRmrFromQ={(newRmr) => onUpdateRmr(newRmr)}
          onSyncGsiFromQ={(newGsi) => onUpdateGsi(newGsi)}
          onSyncAllToRmr={() => {
            onUpdateGsi(consistencyReport.expectedGsiFromRmr);
            onUpdateQ(consistencyReport.expectedQFromRmr);
          }}
          lang={lang}
          variant="compact"
        />
      )}

      {/* Main 2-Column GUI Layout: INPUTS ON LEFT, OUTPUTS ON RIGHT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
        {/* ========================================================================= */}
        {/* COLUMN 1: INTERACTIVE INPUTS PANEL (ورودی‌های محاسباتی)                     */}
        {/* ========================================================================= */}
        <div className="lg:col-span-5 min-w-0 max-w-full space-y-5">
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Sliders className="w-5 h-5 text-indigo-400" />
                <h3 className="text-sm font-bold text-slate-100">
                  {isFa ? 'ورودی‌های طراحی و مشخصات ژئومکانیکی' : 'Input Design Parameters'}
                </h3>
              </div>
              <span className="text-[11px] text-slate-400 font-mono">
                {isFa ? 'تغییر همزمان مقادیر' : 'Real-time Parametric'}
              </span>
            </div>

            {/* Input Filter Tabs for Faster Mobile Ergonomics */}
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar touch-pan-x p-1 rounded-xl bg-slate-950/80 border border-slate-800/80">
              <button
                type="button"
                onClick={() => setInputSection('all')}
                className={`px-2.5 py-1 min-h-[36px] rounded-lg text-xs font-semibold shrink-0 cursor-pointer transition-colors active:scale-95 ${
                  inputSection === 'all' ? 'bg-indigo-600 text-white shadow font-bold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {isFa ? 'همه ورودی‌ها' : 'All Inputs'}
              </button>
              <button
                type="button"
                onClick={() => setInputSection('geometry')}
                className={`px-2.5 py-1 min-h-[36px] rounded-lg text-xs font-semibold shrink-0 cursor-pointer transition-colors active:scale-95 ${
                  inputSection === 'geometry' ? 'bg-indigo-600 text-white shadow font-bold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {isFa ? 'هندسه تونل' : 'Geometry'}
              </button>
              <button
                type="button"
                onClick={() => setInputSection('rock')}
                className={`px-2.5 py-1 min-h-[36px] rounded-lg text-xs font-semibold shrink-0 cursor-pointer transition-colors active:scale-95 ${
                  inputSection === 'rock' ? 'bg-indigo-600 text-white shadow font-bold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {isFa ? 'سنگ بکر' : 'Intact Rock'}
              </button>
              <button
                type="button"
                onClick={() => setInputSection('discontinuities')}
                className={`px-2.5 py-1 min-h-[36px] rounded-lg text-xs font-semibold shrink-0 cursor-pointer transition-colors active:scale-95 ${
                  inputSection === 'discontinuities' ? 'bg-indigo-600 text-white shadow font-bold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {isFa ? 'درزه‌ها و RQD' : 'Joints & RQD'}
              </button>
              <button
                type="button"
                onClick={() => setInputSection('water_stress')}
                className={`px-2.5 py-1 min-h-[36px] rounded-lg text-xs font-semibold shrink-0 cursor-pointer transition-colors active:scale-95 ${
                  inputSection === 'water_stress' ? 'bg-indigo-600 text-white shadow font-bold' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {isFa ? 'آب و تنش' : 'Water & Stress'}
              </button>
            </div>

            <div className="space-y-4 pt-1">
              {/* SECTION A: TUNNEL GEOMETRY */}
              {(inputSection === 'all' || inputSection === 'geometry') && (
                <div className="space-y-3 p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
                  <div className="text-xs font-bold text-indigo-300 flex items-center gap-1.5 border-b border-slate-800 pb-1.5">
                    <Ruler className="w-3.5 h-3.5 text-indigo-400" />
                    <span>{isFa ? '۱. ابعاد هندسی و موقعیت تونل' : '1. Tunnel Geometry & Depth'}</span>
                  </div>

                  {/* Tunnel Span */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-xs text-slate-300">
                      <span className="font-medium">{isFa ? 'دهانه / قطر تونل (Span B):' : 'Tunnel Span (B):'}</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          step="0.1"
                          min="1.0"
                          max="20.0"
                          value={span}
                          onChange={(e) => onUpdateSpan(Math.max(1.0, Math.min(25.0, parseFloat(e.target.value) || 1.0)))}
                          className="w-16 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-indigo-300 font-mono font-bold text-center text-xs"
                        />
                        <span className="text-slate-400 text-xs">m</span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min="1.0"
                      max="20.0"
                      step="0.2"
                      value={span}
                      onChange={(e) => onUpdateSpan(parseFloat(e.target.value))}
                      className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                    />
                  </div>

                  {/* Tunnel Depth */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-xs text-slate-300">
                      <span className="font-medium">{isFa ? 'عمق روباره (Depth H):' : 'Overburden Depth (H):'}</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          step="10"
                          min="10"
                          max="2000"
                          value={depth}
                          onChange={(e) => onUpdateDepth(Math.max(10, Math.min(2500, parseInt(e.target.value) || 10)))}
                          className="w-16 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-indigo-300 font-mono font-bold text-center text-xs"
                        />
                        <span className="text-slate-400 text-xs">m</span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="1500"
                      step="10"
                      value={depth}
                      onChange={(e) => onUpdateDepth(parseInt(e.target.value))}
                      className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                    />
                  </div>

                  {/* ESR Ratio */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-xs text-slate-300">
                      <span className="font-medium">{isFa ? 'ضریب کاربری تونل (ESR):' : 'Excavation Support Ratio (ESR):'}</span>
                      <span className="font-mono font-bold text-indigo-300">{esr}</span>
                    </div>
                    <select
                      value={esr}
                      onChange={(e) => onUpdateEsr(parseFloat(e.target.value))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 text-xs outline-none cursor-pointer"
                    >
                      <option value="0.8">{isFa ? 'مغارها و ایستگاه‌های مهم و نیروگاهی (ESR = 0.8)' : 'Power Stations & Underground Storage (0.8)'}</option>
                      <option value="1.0">{isFa ? 'تونل‌های راه‌آهن، مترو و راه اصلی (ESR = 1.0)' : 'Railway, Road & Transit Tunnels (1.0)'}</option>
                      <option value="1.3">{isFa ? 'تونل‌های هیدرولیکی انتقال آب (ESR = 1.3)' : 'Water Conveyance & Hydraulic Tunnels (1.3)'}</option>
                      <option value="1.6">{isFa ? 'تونل‌های انتقال آب موقت و مغارهای عمومی (ESR = 1.6)' : 'Pilot Tunnels & Raw Storage (1.6)'}</option>
                      <option value="2.0">{isFa ? 'گالری‌ها و بازشدگی‌های موقت معدنی (ESR = 2.0)' : 'Temporary Mine Openings (2.0)'}</option>
                    </select>
                  </div>
                </div>
              )}

              {/* SECTION B: INTACT ROCK PROPERTIES */}
              {(inputSection === 'all' || inputSection === 'rock') && (
                <div className="space-y-3 p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
                  <div className="text-xs font-bold text-purple-300 flex items-center gap-1.5 border-b border-slate-800 pb-1.5">
                    <Activity className="w-3.5 h-3.5 text-purple-400" />
                    <span>{isFa ? '۲. مقاومت مکانیکی سنگ بکر (Intact Rock)' : '2. Intact Rock Strength'}</span>
                  </div>

                  {/* UCS */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-xs text-slate-300">
                      <span className="font-medium">{isFa ? 'مقاومت فشاری تک‌محوری (UCS σc):' : 'Intact UCS (σc):'}</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          step="1"
                          min="2"
                          max="300"
                          value={ucs}
                          onChange={(e) => {
                            const val = Math.max(2, Math.min(350, parseInt(e.target.value) || 2));
                            onUpdateUcs(val);
                            onUpdatePointLoadIs50(Number((val / 24).toFixed(2)));
                          }}
                          className="w-16 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-purple-300 font-mono font-bold text-center text-xs"
                        />
                        <span className="text-slate-400 text-xs">MPa</span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min="2"
                      max="250"
                      step="2"
                      value={ucs}
                      onChange={(e) => {
                        const val = parseInt(e.target.value);
                        onUpdateUcs(val);
                        onUpdatePointLoadIs50(Number((val / 24).toFixed(2)));
                      }}
                      className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                    />
                  </div>

                  {/* Point Load Strength Is50 */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-xs text-slate-300">
                      <span className="font-medium">{isFa ? 'شاخص بار نقطه‌ای (Is 50):' : 'Point Load Index Is(50):'}</span>
                      <span className="font-mono font-bold text-purple-300">{pointLoadIs50} MPa</span>
                    </div>
                    <input
                      type="range"
                      min="0.1"
                      max="15.0"
                      step="0.1"
                      value={pointLoadIs50}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        onUpdatePointLoadIs50(val);
                        onUpdateUcs(Math.round(val * 24));
                      }}
                      className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                    />
                  </div>

                  {/* Unit Weight */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-xs text-slate-300">
                      <span className="font-medium">{isFa ? 'وزن مخصوص توده‌سنگ (γ):' : 'Unit Weight (γ):'}</span>
                      <span className="font-mono font-bold text-purple-300">{unitWeight} kN/m³</span>
                    </div>
                    <input
                      type="range"
                      min="18"
                      max="32"
                      step="0.5"
                      value={unitWeight}
                      onChange={(e) => onUpdateUnitWeight(parseFloat(e.target.value))}
                      className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-purple-500"
                    />
                  </div>
                </div>
              )}

              {/* SECTION C: DISCONTINUITIES & ROCK MASS */}
              {(inputSection === 'all' || inputSection === 'discontinuities') && (
                <div className="space-y-3 p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
                  <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5 border-b border-slate-800 pb-1.5">
                    <Layers className="w-3.5 h-3.5 text-amber-400" />
                    <span>{isFa ? '۳. درزه‌ها و ساختار توده‌سنگ (Discontinuities & RQD)' : '3. Discontinuities & RQD'}</span>
                  </div>

                  {/* RQD */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-xs text-slate-300">
                      <span className="font-medium">{isFa ? 'شاخص کیفیت مغزه (RQD):' : 'Core Quality (RQD):'}</span>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          step="1"
                          min="5"
                          max="100"
                          value={rqd}
                          onChange={(e) => onUpdateRqd(Math.max(5, Math.min(100, parseInt(e.target.value) || 5)))}
                          className="w-16 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-300 font-mono font-bold text-center text-xs"
                        />
                        <span className="text-slate-400 text-xs">%</span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min="5"
                      max="100"
                      step="1"
                      value={rqd}
                      onChange={(e) => onUpdateRqd(parseInt(e.target.value))}
                      className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-amber-500"
                    />
                  </div>

                  {/* Joint Spacing If */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-xs text-slate-300">
                      <span className="font-medium">{isFa ? 'فاصله‌داری درزه‌ها (Spacing If):' : 'Discontinuity Spacing (If):'}</span>
                      <span className="font-mono font-bold text-amber-300">{jointSpacing} m</span>
                    </div>
                    <input
                      type="range"
                      min="0.02"
                      max="4.0"
                      step="0.02"
                      value={jointSpacing}
                      onChange={(e) => onUpdateJointSpacing(parseFloat(e.target.value))}
                      className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-amber-500"
                    />
                  </div>

                  {/* Joint Set Number Jn & Jr */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="min-w-0">
                      <span className="text-slate-400 block">{isFa ? 'دسته‌درزه‌ها (Jn):' : 'Joint Sets (Jn):'}</span>
                      <select
                        value={jointSets}
                        onChange={(e) => onUpdateJointSets?.(parseInt(e.target.value))}
                        className="w-full min-w-0 mt-1 px-2 py-1.5 rounded bg-slate-900 border border-slate-700 text-amber-300 font-mono text-xs outline-none"
                      >
                        <option value="1">Jn = 1 ({isFa ? 'تک درزه/بدون درزه' : 'Massive'})</option>
                        <option value="2">Jn = 2 ({isFa ? 'یک دسته درزه' : 'One set'})</option>
                        <option value="4">Jn = 4 ({isFa ? 'دو دسته درزه' : 'Two sets'})</option>
                        <option value="6">Jn = 6 ({isFa ? 'دو دسته + تصادفی' : '2 sets + random'})</option>
                        <option value="9">Jn = 9 ({isFa ? 'سه دسته درزه' : 'Three sets'})</option>
                        <option value="12">Jn = 12 ({isFa ? 'سه دسته + تصادفی' : '3 sets + random'})</option>
                        <option value="15">Jn = 15 ({isFa ? 'چهار دسته یا بیشتر' : 'Four sets'})</option>
                        <option value="20">Jn = 20 ({isFa ? 'کاملاً خردشده' : 'Crushed'})</option>
                      </select>
                    </div>

                    <div className="min-w-0">
                      <span className="text-slate-400 block">{isFa ? 'زبری درزه (Jr):' : 'Roughness (Jr):'}</span>
                      <select
                        value={jr}
                        onChange={(e) => onUpdateJr?.(parseFloat(e.target.value))}
                        className="w-full mt-1 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-amber-300 font-mono text-xs outline-none"
                      >
                        <option value="4.0">Jr = 4.0 ({isFa ? 'ناپیوسته/موج‌دار خشن' : 'Discontinuous'})</option>
                        <option value="3.0">Jr = 3.0 ({isFa ? 'موج‌دار زبر' : 'Rough undulating'})</option>
                        <option value="2.0">Jr = 2.0 ({isFa ? 'موج‌دار نرم' : 'Smooth undulating'})</option>
                        <option value="1.5">Jr = 1.5 ({isFa ? 'مسطح زبر' : 'Rough planar'})</option>
                        <option value="1.0">Jr = 1.0 ({isFa ? 'مسطح نرم' : 'Smooth planar'})</option>
                        <option value="0.5">Jr = 0.5 ({isFa ? 'آینه‌ای صیقلی' : 'Slickensided'})</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION D: GROUNDWATER & IN-SITU STRESS */}
              {(inputSection === 'all' || inputSection === 'water_stress') && (
                <div className="space-y-3 p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
                  <div className="text-xs font-bold text-teal-300 flex items-center gap-1.5 border-b border-slate-800 pb-1.5">
                    <Droplets className="w-3.5 h-3.5 text-teal-400" />
                    <span>{isFa ? '۴. آب زیرزمینی و تنش‌های برجا (Water & Stress)' : '4. Groundwater & In-situ Stress'}</span>
                  </div>

                  {/* Groundwater Condition */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-xs text-slate-300">
                      <span className="font-medium">{isFa ? 'شرایط آب زیرزمینی:' : 'Groundwater:'}</span>
                      <span className="font-mono text-teal-300 text-xs">
                        {GROUNDWATER_CONDITIONS[groundwaterCondition]?.shortLabelFa || groundwaterCondition}
                      </span>
                    </div>
                    <select
                      value={groundwaterCondition}
                      onChange={(e) => onUpdateGroundwaterCondition?.(e.target.value as GroundwaterConditionKey)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 text-xs outline-none cursor-pointer"
                    >
                      <option value="dry">{isFa ? 'کاملاً خشک (Dry) - جریان ورودی 0' : 'Completely Dry'}</option>
                      <option value="damp">{isFa ? 'مرطوب (Damp) - کمتر از ۱۰ لیتر/دقیقه' : 'Damp (< 10 L/min)'}</option>
                      <option value="wet">{isFa ? 'خیس (Wet) - ۱۰ تا ۲۵ لیتر/دقیقه' : 'Wet (10-25 L/min)'}</option>
                      <option value="dripping">{isFa ? 'چکه‌کننده (Dripping) - ۲۵ تا ۱۲۵ لیتر/دقیقه' : 'Dripping (25-125 L/min)'}</option>
                      <option value="flowing">{isFa ? 'جاری و فشار شدید (Flowing) - بیش از ۱۲۵ لیتر/دقیقه' : 'Flowing (> 125 L/min)'}</option>
                    </select>
                  </div>

                  {/* Horizontal Stress Ratio K */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-xs text-slate-300">
                      <span className="font-medium">{isFa ? 'نسبت تنش افقی به قائم (k = σh / σv):' : 'In-situ Stress Ratio (k):'}</span>
                      <span className="font-mono font-bold text-teal-300">{kRatio}</span>
                    </div>
                    <input
                      type="range"
                      min="0.5"
                      max="3.0"
                      step="0.1"
                      value={kRatio}
                      onChange={(e) => onUpdateKRatio(parseFloat(e.target.value))}
                      className="w-full h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-teal-500"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Direct Wizard Navigation Buttons */}
            <div className="pt-2 flex flex-wrap items-center gap-2 border-t border-slate-800">
              {onOpenRmrWizard && (
                <button
                  type="button"
                  onClick={onOpenRmrWizard}
                  className="flex-1 min-w-[130px] py-2 px-2.5 min-h-[44px] rounded-xl bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 text-center"
                >
                  <Compass className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>{isFa ? 'ویزارد ۶ پارامتر RMR' : 'RMR Wizard'}</span>
                </button>
              )}
              {onOpenQWizard && (
                <button
                  type="button"
                  onClick={onOpenQWizard}
                  className="flex-1 min-w-[130px] py-2 px-2.5 min-h-[44px] rounded-xl bg-teal-600/20 hover:bg-teal-600/30 border border-teal-500/40 text-teal-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 text-center"
                >
                  <Layers className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                  <span>{isFa ? 'ویزارد ۶ پارامتر Q' : 'Q Wizard'}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* COLUMN 2: DYNAMIC REAL-TIME OUTPUTS (خروجی‌های تحلیلی و گرافیکی زنده)        */}
        {/* ========================================================================= */}
        <div className="lg:col-span-7 min-w-0 max-w-full space-y-5">
          {/* OUTPUT CARD 1: ROCK MASS CLASSIFICATION SUMMARY */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Compass className="w-5 h-5 text-amber-400" />
                <h3 className="text-sm font-bold text-slate-100">
                  {isFa ? '۱. طبقه‌بندی و رده کیفی توده‌سنگ (Rock Mass Quality)' : '1. Rock Mass Classification Output'}
                </h3>
              </div>
              <span className="text-xs text-slate-400 font-mono">
                {isFa ? 'خروجی تحلیلی' : 'Analytical Results'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* RMR Box */}
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-amber-500/30 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-400">RMR 1989</span>
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                      {isFa ? `رده ${rmrStandUp.rockClass.code}` : `Class ${rmrStandUp.rockClass.code}`}
                    </span>
                  </div>
                  <div className="text-2xl font-mono font-extrabold text-amber-300 mt-2">
                    {rmr} <span className="text-xs text-slate-400">/ 100</span>
                  </div>
                  <div className="text-xs font-semibold text-slate-200 mt-1 line-clamp-1">
                    {isFa ? rmrStandUp.rockClass.nameFa : rmrStandUp.rockClass.nameEn}
                  </div>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400 font-mono space-y-0.5">
                  <div>c: <strong className="text-slate-200">{rmrStandUp.rockClass.cohesionFa}</strong></div>
                  <div>φ: <strong className="text-slate-200">{rmrStandUp.rockClass.frictionAngleFa}</strong></div>
                </div>
              </div>

              {/* Q-Value Box */}
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-teal-500/30 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-teal-400">Barton Q</span>
                    <span className="px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300 text-[10px] font-bold">
                      De = {qStandUp.equivalentDimension}m
                    </span>
                  </div>
                  <div className="text-2xl font-mono font-extrabold text-teal-300 mt-2">
                    {qValue}
                  </div>
                  <div className="text-xs font-semibold text-slate-200 mt-1 line-clamp-1">
                    {isFa ? qStandUp.qClass.nameFa : qStandUp.qClass.nameEn}
                  </div>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400 font-mono space-y-0.5">
                  <div>RQD/Jn: <strong className="text-slate-200">{(rqd / jointSets).toFixed(1)}</strong></div>
                  <div>Jr/Ja: <strong className="text-slate-200">{(jr / ja).toFixed(1)}</strong></div>
                </div>
              </div>

              {/* GSI Box */}
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-purple-500/30 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-purple-400">Hoek GSI</span>
                    <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 text-[10px] font-bold">
                      σci = {ucs}MPa
                    </span>
                  </div>
                  <div className="text-2xl font-mono font-extrabold text-purple-300 mt-2">
                    {gsi} <span className="text-xs text-slate-400">/ 100</span>
                  </div>
                  <div className="text-xs font-semibold text-slate-200 mt-1 line-clamp-1">
                    {isFa ? 'مقاومت توده‌سنگ (Scm)' : 'Mass Strength (σcm)'}
                  </div>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-800/80 text-[11px] text-slate-400 font-mono space-y-0.5">
                  <div>σcm: <strong className="text-slate-200">{hbParams.sigmaCm} MPa</strong></div>
                  <div>mb: <strong className="text-slate-200">{hbParams.mb.toFixed(3)}</strong> | s: <strong className="text-slate-200">{hbParams.s.toFixed(5)}</strong></div>
                </div>
              </div>
            </div>
          </div>

          {/* OUTPUT CARD 2: STAND-UP TIME & STABILITY */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-400" />
                <h3 className="text-sm font-bold text-slate-100">
                  {isFa ? '۲. تخمین زمان خودپایداری و دهانه مجاز بازشدگی' : '2. Stand-up Time & Span Stability'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateToTab?.('standup_time')}
                className="text-amber-400 hover:text-amber-300 text-xs font-medium flex items-center gap-1 cursor-pointer"
              >
                <span>{isFa ? 'نمودارهای تفصیلی' : 'View Charts'}</span>
                <ArrowRight className={`w-3.5 h-3.5 ${isFa ? 'rotate-180' : ''}`} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                <span className="text-xs text-slate-400 font-medium">
                  {isFa ? `زمان خودپایداری تخمینی برای دهانه ${span} متر:` : `Stand-up Time for ${span}m Span:`}
                </span>
                <div className="text-xl font-bold text-amber-300 font-mono">
                  {isFa ? rmrStandUp.formattedTimeFa : rmrStandUp.formattedTimeEn}
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {isFa ? rmrStandUp.statusMessageFa : rmrStandUp.statusMessageEn}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
                <span className="text-xs text-slate-400 font-medium">
                  {isFa ? 'حداکثر دهانه خودایستای مجاز سنگ (Smax):' : 'Max Unsupported Span (Smax):'}
                </span>
                <div className="text-xl font-bold text-teal-300 font-mono">
                  {rmrStandUp.maxAllowableSpan} m
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>{isFa ? 'ضریب پایداری بازشدگی:' : 'Stability Ratio:'}</span>
                  <span className={`font-mono font-bold ${qStandUp.isSelfSupporting ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {qStandUp.stabilityRatio} ({qStandUp.isSelfSupporting ? (isFa ? 'پایدار' : 'Stable') : (isFa ? 'نیازمند نگهداری' : 'Support Required')})
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* OUTPUT CARD 3: EMPIRICAL SUPPORT RECOMMENDATIONS */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-emerald-400" />
                <h3 className="text-sm font-bold text-slate-100">
                  {isFa ? '۳. طرح سیستم نگهداری تجربی پیشنهادی' : '3. Empirical Support Recommendation'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateToTab?.('support')}
                className="text-emerald-400 hover:text-emerald-300 text-xs font-medium flex items-center gap-1 cursor-pointer"
              >
                <span>{isFa ? 'تمام روش‌ها' : 'All Support Hub'}</span>
                <ArrowRight className={`w-3.5 h-3.5 ${isFa ? 'rotate-180' : ''}`} />
              </button>
            </div>

            <div className="space-y-3">
              {/* Barton Support Output */}
              <div className="p-3.5 rounded-xl bg-teal-950/30 border border-teal-800/40 text-xs space-y-1.5 min-w-0">
                <div className="font-bold text-teal-300 flex flex-wrap items-center justify-between gap-1.5">
                  <span className="break-words">{isFa ? 'طرح سیستم Q بارتون و گریمستاد (Sfr):' : 'Barton Q & Grimstad Support:'}</span>
                  <span className="font-mono text-[11px] text-teal-400 shrink-0">{isFa ? supportDetailed.sfr.thicknessRangeFa : supportDetailed.sfr.thicknessRangeEn}</span>
                </div>
                <div className="text-slate-300 break-words">
                  <span className="text-slate-400">{isFa ? 'راک‌بولت:' : 'Bolting:'} </span>
                  {isFa ? `طول L = ${qStandUp.boltLength} متر با فاصله ${supportDetailed.sfr.boltSpacingFa}` : `Bolt length L = ${qStandUp.boltLength}m with ${supportDetailed.sfr.boltSpacingEn}`}
                </div>
                <div className="text-slate-300 break-words">
                  <span className="text-slate-400">{isFa ? 'شاتکریت:' : 'Shotcrete:'} </span>
                  {isFa ? supportDetailed.sfr.shotcreteDescriptionFa : supportDetailed.sfr.shotcreteDescriptionEn}
                </div>
              </div>

              {/* Bieniawski Support Output */}
              <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-800/40 text-xs space-y-1.5 min-w-0">
                <div className="font-bold text-amber-300 flex flex-wrap items-center justify-between gap-1.5">
                  <span className="break-words">{isFa ? 'طرح جدول ۴ بینیاوسکی (RMR Table 4):' : 'Bieniawski 1989 Table 4:'}</span>
                  <span className="font-mono text-[11px] text-amber-400 shrink-0">کلاس {rmrStandUp.rockClass.code}</span>
                </div>
                <div className="text-slate-300 break-words">
                  <span className="text-slate-400">{isFa ? 'راک‌بولت و شاتکریت:' : 'Bolts & Shotcrete:'} </span>
                  {isFa ? `${rmrStandUp.rockClass.rockBoltsFa} | ${rmrStandUp.rockClass.shotcreteFa}` : `${rmrStandUp.rockClass.rockBoltsEn} | ${rmrStandUp.rockClass.shotcreteEn}`}
                </div>
              </div>
            </div>
          </div>

          {/* OUTPUT CARD 4: ROCK LOAD & EXCAVABILITY */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Rock Load Box */}
            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center gap-1.5 font-bold text-xs text-rose-300">
                  <Weight className="w-4 h-4 text-rose-400" />
                  <span>{isFa ? '۴. برآورد بار سنگ سقف' : '4. Roof Rock Load'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateToTab?.('rock_load')}
                  className="text-rose-400 hover:text-rose-300 text-[11px] font-medium cursor-pointer"
                >
                  {isFa ? 'جزئیات ۵ روش ←' : 'Details ←'}
                </button>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">{isFa ? 'فشار بار سنگ ترزاقی (Pv):' : 'Terzaghi Roof Pv:'}</span>
                  <span className="font-mono font-bold text-rose-300">{terzaghiResult.pvAvgKPa} kPa</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">{isFa ? 'ارتفاع بار سنگ ترزاقی (Hp):' : 'Terzaghi Load Height:'}</span>
                  <span className="font-mono font-bold text-slate-200">{terzaghiResult.hpAvgM} m</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">{isFa ? 'فشار سقف بارتون (Proof):' : 'Barton Q Roof Pressure:'}</span>
                  <span className="font-mono font-bold text-slate-200">{bartonRockLoadResult.pRoofMPa} MPa</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">{isFa ? 'فشار بحرانی هوک (Pcr):' : 'Hoek Critical Pcr:'}</span>
                  <span className="font-mono font-bold text-slate-200">{hoekRockLoadResult.criticalPressurePcrMPa} MPa</span>
                </div>
              </div>
            </div>

            {/* Excavability Box */}
            <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <div className="flex items-center gap-1.5 font-bold text-xs text-orange-300">
                  <Pickaxe className="w-4 h-4 text-orange-400" />
                  <span>{isFa ? '۵. قابلیت حفاری و ریپرزنی' : '5. Excavability & Rippability'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateToTab?.('excavability')}
                  className="text-orange-400 hover:text-orange-300 text-[11px] font-medium cursor-pointer"
                >
                  {isFa ? 'روش‌ها و ماشین‌ها ←' : 'Methods ←'}
                </button>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">{isFa ? 'روش استخراج فرانکلین:' : 'Franklin Method:'}</span>
                  <span className="font-semibold text-orange-300 line-clamp-1">{isFa ? franklinResult.categoryNameFa : franklinResult.categoryNameEn}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">{isFa ? 'شاخص حفرپذیری (Iex):' : 'Excavability Index (Iex):'}</span>
                  <span className="font-mono font-bold text-slate-200">{franklinResult.excavabilityIndexIex} MPa.m</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">{isFa ? 'انرژی ویژه حفر (SE):' : 'Specific Energy (SE):'}</span>
                  <span className="font-mono font-bold text-slate-200">{gsiExcavResult.specificEnergySE} MJ/m³</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">{isFa ? 'امکان‌سنجی رودهدر:' : 'Roadheader Feasibility:'}</span>
                  <span className="font-semibold text-slate-200 line-clamp-1">{isFa ? gsiExcavResult.tbmFeasibilityFa : gsiExcavResult.tbmFeasibilityEn}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Action Bar: Copy Summary & Jump to Full Report */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-slate-900 to-indigo-950/40 border border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3 shadow-lg">
            <button
              type="button"
              onClick={handleCopySummary}
              className={`w-full sm:w-auto px-4 py-2 min-h-[44px] rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow active:scale-95 text-center ${
                copiedSummary
                  ? 'bg-emerald-600 text-white shadow-emerald-600/30 ring-2 ring-emerald-400/50'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
              }`}
            >
              {copiedSummary ? <Check className="w-4 h-4 text-white shrink-0" /> : <Copy className="w-4 h-4 text-slate-300 shrink-0" />}
              <span>{copiedSummary ? (isFa ? 'خلاصه کپی شد! ✓' : 'Copied! ✓') : (isFa ? 'کپی خلاصه نتایج' : 'Copy Summary')}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateToTab?.('report')}
              className="w-full sm:w-auto px-4 sm:px-5 py-2 min-h-[44px] rounded-xl bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-700 hover:from-indigo-500 hover:to-blue-500 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30 transition-all cursor-pointer active:scale-95 text-center"
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span className="break-words">{isFa ? 'تولید سند رسمی، Word و PDF گزارش' : 'Generate Full Official Report (Word & PDF)'}</span>
              <ArrowRight className={`w-3.5 h-3.5 shrink-0 ${isFa ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
