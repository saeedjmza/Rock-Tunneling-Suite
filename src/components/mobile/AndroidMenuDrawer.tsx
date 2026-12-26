import React from 'react';
import {
  X,
  FilePlus,
  FolderOpen,
  Save,
  Download,
  Layers,
  Printer,
  Smartphone,
  Monitor,
  RotateCcw,
  Languages,
  BookOpen,
  Info,
  Phone,
  Mail,
  ExternalLink,
  Keyboard,
  ShieldCheck,
  Sparkles,
  Github,
  RefreshCw,
} from 'lucide-react';
import { AppLogo } from '../common/AppLogo';
import { WhatsAppIcon } from '../common/WhatsAppIcon';
import { ProjectScenario } from '../../types';
import { APP_GITHUB_REPO_URL, APP_GITHUB_RELEASES_URL, APP_VERSION } from '../../config/appLinks';

export interface AndroidMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  isFa: boolean;
  activeScenario: ProjectScenario | null;
  isDesktopMode: boolean;
  isAndroidDevice?: boolean;
  onToggleDesktopMode: () => void;
  onNewScenario: () => void;
  onOpenFilePicker: () => void;
  onSaveCurrentScenario: () => void;
  onSaveAsScenario: () => void;
  onExportAllStemd: () => void;
  onOpenManageScenarios: () => void;
  onOpenReport: () => void;
  onOpenAndroidInstall: () => void;
  onOpenExeModal: () => void;
  onOpenAbout: () => void;
  onOpenReferences: () => void;
  onOpenShortcuts: () => void;
  onResetDefaults: () => void;
  onToggleLang: () => void;
}

export const AndroidMenuDrawer: React.FC<AndroidMenuDrawerProps> = ({
  isOpen,
  onClose,
  isFa,
  activeScenario,
  isDesktopMode,
  isAndroidDevice = false,
  onToggleDesktopMode,
  onNewScenario,
  onOpenFilePicker,
  onSaveCurrentScenario,
  onSaveAsScenario,
  onExportAllStemd,
  onOpenManageScenarios,
  onOpenReport,
  onOpenAndroidInstall,
  onOpenExeModal,
  onOpenAbout,
  onOpenReferences,
  onOpenShortcuts,
  onResetDefaults,
  onToggleLang,
}) => {
  if (!isOpen) return null;

  const handleAction = (fn: () => void) => {
    if (typeof window !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(8);
      } catch {}
    }
    onClose();
    fn();
  };

  return (
    <div
      dir={isFa ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-[180] flex flex-col justify-end bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg mx-auto bg-slate-900 border-t border-slate-700/80 rounded-t-3xl shadow-2xl max-h-[90dvh] flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Grab Handle */}
        <div className="pt-3 pb-1 flex justify-center shrink-0">
          <div className="w-12 h-1.5 rounded-full bg-slate-600" />
        </div>

        {/* Header */}
        <div className="px-5 py-3 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <AppLogo size="sm" rounded="rounded-xl" className="shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-1.5 font-sans">
                <span className="font-extrabold">TunnelApp</span>
                <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-[10px] font-bold">
                  v{APP_VERSION}
                </span>
              </h3>
              <p className="text-[11px] text-slate-400">
                {isFa ? 'طرح تجربی تونل و مکانیک سنگ' : 'Empirical Tunnel Design Suite'}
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

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs pb-10">
          {/* Quick Mode Switcher Banner (hidden on Android so desktop bar never appears on Android) */}
          {!isAndroidDevice && (
            <div className="p-3 rounded-2xl bg-gradient-to-r from-indigo-950/60 to-slate-900 border border-indigo-500/30 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-300">
                  {isDesktopMode ? <Monitor className="w-4 h-4" /> : <Smartphone className="w-4 h-4" />}
                </div>
                <div>
                  <span className="font-bold text-slate-200 block text-xs">
                    {isDesktopMode
                      ? (isFa ? 'حالت جاری: دسکتاپ ویندوز' : 'Mode: Windows Desktop')
                      : (isFa ? 'حالت جاری: اپلیکیشن لمسی' : 'Mode: Touch App')}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {isDesktopMode
                      ? (isFa ? 'نمایش منوهای نواری ویندوز' : 'Standard desktop menu bar')
                      : (isFa ? 'بهینه‌شده برای لمس با انگشت و ژست حرکتی' : 'Optimized for thumb touch & gestures')}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleAction(onToggleDesktopMode)}
                className="px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-bold text-[11px] shrink-0 transition-colors cursor-pointer"
              >
                {isDesktopMode
                  ? (isFa ? 'تغییر به لمسی' : 'Touch Mode')
                  : (isFa ? 'تغییر به دسکتاپ' : 'Desktop Mode')}
              </button>
            </div>
          )}

          {/* SECTION: SCENARIOS & FILES */}
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-2 block px-1">
              {isFa ? 'پرونده و سناریوهای پروژه (*.STEMD)' : 'Files & Scenarios (*.STEMD)'}
            </span>
            <div className="grid grid-cols-2 gap-2">
              {/* New Scenario */}
              <button
                type="button"
                onClick={() => handleAction(onNewScenario)}
                className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 active:bg-slate-800 flex items-center gap-2.5 text-start transition-colors cursor-pointer"
              >
                <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 shrink-0">
                  <FilePlus className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-slate-200 block text-xs">
                    {isFa ? 'سناریوی جدید' : 'New Scenario'}
                  </span>
                  <span className="text-[10px] text-slate-400">Ctrl+N</span>
                </div>
              </button>

              {/* Open STEMD */}
              <button
                type="button"
                onClick={() => handleAction(onOpenFilePicker)}
                className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 active:bg-slate-800 flex items-center gap-2.5 text-start transition-colors cursor-pointer"
              >
                <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 shrink-0">
                  <FolderOpen className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-slate-200 block text-xs">
                    {isFa ? 'فراخوانی فایل' : 'Open File'}
                  </span>
                  <span className="text-[10px] text-slate-400">*.stemd</span>
                </div>
              </button>

              {/* Save Current */}
              <button
                type="button"
                onClick={() => handleAction(onSaveCurrentScenario)}
                className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 active:bg-slate-800 flex items-center gap-2.5 text-start transition-colors cursor-pointer"
              >
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 shrink-0">
                  <Save className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-slate-200 block text-xs">
                    {isFa ? 'ذخیره پروژه' : 'Save File'}
                  </span>
                  <span className="text-[10px] text-slate-400">Ctrl+S</span>
                </div>
              </button>

              {/* Save As */}
              <button
                type="button"
                onClick={() => handleAction(onSaveAsScenario)}
                className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 active:bg-slate-800 flex items-center gap-2.5 text-start transition-colors cursor-pointer"
              >
                <div className="p-2 rounded-lg bg-sky-500/10 text-sky-400 shrink-0">
                  <Download className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-slate-200 block text-xs">
                    {isFa ? 'ذخیره به نام جدید' : 'Save As...'}
                  </span>
                  <span className="text-[10px] text-slate-400">STEMD</span>
                </div>
              </button>

              {/* Manage Scenarios */}
              <button
                type="button"
                onClick={() => handleAction(onOpenManageScenarios)}
                className="col-span-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 hover:border-amber-500/60 active:bg-amber-500/20 flex items-center justify-between text-start transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-amber-500/20 text-amber-300 shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-bold text-amber-200 block text-xs">
                      {isFa ? 'مدیریت و انتخاب سناریوهای پروژه' : 'Manage Project Scenarios'}
                    </span>
                    <span className="text-[10px] text-amber-300/70">
                      {isFa ? 'مشاهده لیست، تغییر و بارگذاری سناریوها' : 'Browse, switch & export scenarios'}
                    </span>
                  </div>
                </div>
                <Layers className="w-4 h-4 text-amber-400 shrink-0" />
              </button>
            </div>
          </div>

          {/* SECTION: INSTALL & PLATFORMS */}
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-2 block px-1">
              {isFa ? 'دسترسی آفلاین و نسخه‌ها' : 'Offline Access & Platforms'}
            </span>
            <div className="grid grid-cols-2 gap-2">
              {/* Android APK / PWA */}
              <button
                type="button"
                onClick={() => handleAction(onOpenAndroidInstall)}
                className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 hover:border-emerald-500/60 active:bg-emerald-500/20 flex items-center gap-2.5 text-start transition-colors cursor-pointer"
              >
                <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-300 shrink-0">
                  <Smartphone className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-emerald-200 block text-xs">
                    {isFa ? 'دانلود نسخه اندروید' : 'Android App & APK'}
                  </span>
                  <span className="text-[10px] text-emerald-300/70">APK & PWA</span>
                </div>
              </button>

              {/* Windows EXE */}
              <button
                type="button"
                onClick={() => handleAction(onOpenExeModal)}
                className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 active:bg-slate-800 flex items-center gap-2.5 text-start transition-colors cursor-pointer"
              >
                <div className="p-2 rounded-lg bg-sky-500/10 text-sky-400 shrink-0">
                  <Monitor className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-slate-200 block text-xs">
                    {isFa ? 'نسخه ویندوز EXE' : 'Windows EXE'}
                  </span>
                  <span className="text-[10px] text-slate-400">Offline PC</span>
                </div>
              </button>
            </div>
          </div>

          {/* SECTION: APP CONTROLS & LANGUAGE */}
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-2 block px-1">
              {isFa ? 'تنظیمات و ابزارها' : 'Settings & Tools'}
            </span>
            <div className="grid grid-cols-2 gap-2">
              {/* Language Switch */}
              <button
                type="button"
                onClick={() => handleAction(onToggleLang)}
                className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 active:bg-slate-800 flex items-center gap-2.5 text-start transition-colors cursor-pointer"
              >
                <div className="p-2 rounded-lg bg-sky-500/10 text-sky-400 shrink-0">
                  <Languages className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-slate-200 block text-xs">
                    {isFa ? 'تغییر زبان (English)' : 'فارسی (Persian)'}
                  </span>
                  <span className="text-[10px] text-slate-400">{isFa ? 'English' : 'فارسی'}</span>
                </div>
              </button>

              {/* Project Report */}
              <button
                type="button"
                onClick={() => handleAction(onOpenReport)}
                className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 active:bg-slate-800 flex items-center gap-2.5 text-start transition-colors cursor-pointer"
              >
                <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 shrink-0">
                  <Printer className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-slate-200 block text-xs">
                    {isFa ? 'گزارش و چاپ' : 'Print Report'}
                  </span>
                  <span className="text-[10px] text-slate-400">A4 PDF / DOCX</span>
                </div>
              </button>

              {/* Reset to Defaults */}
              <button
                type="button"
                onClick={() => handleAction(onResetDefaults)}
                className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 active:bg-slate-800 flex items-center gap-2.5 text-start transition-colors cursor-pointer"
              >
                <div className="p-2 rounded-lg bg-rose-500/10 text-rose-400 shrink-0">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-slate-200 block text-xs">
                    {isFa ? 'بازنشانی مقادیر' : 'Reset Defaults'}
                  </span>
                  <span className="text-[10px] text-slate-400">{isFa ? 'مقادیر اولیه' : 'Baseline'}</span>
                </div>
              </button>

              {/* References & Guide */}
              <button
                type="button"
                onClick={() => handleAction(onOpenReferences)}
                className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 active:bg-slate-800 flex items-center gap-2.5 text-start transition-colors cursor-pointer"
              >
                <div className="p-2 rounded-lg bg-teal-500/10 text-teal-400 shrink-0">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="font-bold text-slate-200 block text-xs">
                    {isFa ? 'راهنما و مراجع' : 'Help & References'}
                  </span>
                  <span className="text-[10px] text-slate-400">RMR/Q/GSI + GitHub</span>
                </div>
              </button>

              {/* About Software & Authors */}
              <button
                type="button"
                onClick={() => handleAction(onOpenAbout)}
                className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 active:bg-slate-800 flex items-center gap-2.5 text-start transition-colors cursor-pointer col-span-2"
              >
                <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 shrink-0">
                  <Info className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="font-bold text-slate-200 block text-xs">
                    {isFa ? 'درباره نرم‌افزار و نویسندگان' : 'About Software & Authors'}
                  </span>
                  <span className="text-[10px] text-slate-400 block truncate">
                    {isFa ? 'مشخصات طراح، ارتباط با ما و لینک آپدیت' : 'Credits, Contact & Updates'}
                  </span>
                </div>
              </button>
            </div>
          </div>

          {/* Designer Information & Academic Contact */}
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-200">
                {isFa ? 'مدیر طراحی و توسعه علمی:' : 'Design & Scientific Director:'}
              </span>
              <button
                type="button"
                onClick={() => handleAction(onOpenAbout)}
                className="text-[11px] text-indigo-400 hover:text-indigo-300 font-medium cursor-pointer shrink-0"
              >
                {isFa ? 'مشخصات کامل' : 'Full Bio'}
              </button>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              {isFa
                ? 'سعید جمالی زواره (دکترای مکانیک سنگ - عضو هیئت علمی دانشگاه تربیت مدرس)'
                : 'Saeed Jamali Zavareh (Ph.D., Faculty Member, Tarbiat Modares University)'}
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-2 text-[11px]">
              <a
                href="tel:+989124282899"
                className="px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 flex items-center gap-1 font-mono"
                dir="ltr"
              >
                <Phone className="w-3 h-3 text-emerald-400" />
                <span>+989124282899</span>
              </a>
              <a
                href="https://wa.me/989124282899"
                target="_blank"
                rel="noopener noreferrer"
                className="px-2 py-1 rounded-lg bg-[#25D366]/15 border border-[#25D366]/30 text-[#25D366] flex items-center gap-1 font-semibold"
              >
                <WhatsAppIcon className="w-3 h-3" />
                <span>{isFa ? 'واتس‌اپ' : 'WhatsApp'}</span>
              </a>
              <a
                href="mailto:s.jamali@modares.ac.ir"
                className="px-2 py-1 rounded-lg bg-sky-500/15 border border-sky-500/30 text-sky-300 flex items-center gap-1 font-mono"
                dir="ltr"
              >
                <Mail className="w-3 h-3 text-sky-400" />
                <span>modares.ac.ir</span>
              </a>
              <a
                href={APP_GITHUB_RELEASES_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 hover:text-white flex items-center gap-1 font-semibold"
                title={APP_GITHUB_REPO_URL}
              >
                <Github className="w-3 h-3" />
                <span>{isFa ? 'آپدیت در GitHub' : 'GitHub Updates'}</span>
                <RefreshCw className="w-2.5 h-2.5 text-emerald-400" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
