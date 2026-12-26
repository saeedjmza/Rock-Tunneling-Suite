import React from 'react';
import {
  X,
  Calculator,
  Sliders,
  Pickaxe,
  Clock,
  Shield,
  Weight,
  FileText,
  Layers,
  ChevronRight,
  ChevronLeft,
  Save,
  FolderOpen,
  FilePlus,
  BookOpen,
  Info,
  Languages,
  RotateCcw,
  Monitor,
  Smartphone,
  Github,
} from 'lucide-react';
import { AppLogo } from '../common/AppLogo';
import { AppMainTab, ProjectScenario } from '../../types';
import { APP_GITHUB_RELEASES_URL, APP_VERSION } from '../../config/appLinks';

export interface AndroidNavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  isFa: boolean;
  activeTab: AppMainTab;
  onSelectTab: (tab: AppMainTab) => void;
  activeScenario: ProjectScenario | null;
  isDesktopMode: boolean;
  isAndroidDevice?: boolean;
  onToggleDesktopMode: () => void;
  onOpenScenarioSheet: () => void;
  onNewScenario: () => void;
  onOpenFilePicker: () => void;
  onSaveCurrentScenario: () => void;
  onOpenManageScenarios: () => void;
  onOpenReferences: () => void;
  onOpenAbout: () => void;
  onOpenAndroidInstall: () => void;
  onResetDefaults: () => void;
  onToggleLang: () => void;
}

const MODULES: {
  id: AppMainTab;
  labelFa: string;
  labelEn: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'workbench', labelFa: '۰. میز کار مهندسی تونل', labelEn: '0. Engineering Workbench', icon: Calculator },
  { id: 'classification', labelFa: '۱. طبقه‌بندی توده‌سنگ (RMR/Q/GSI)', labelEn: '1. Rock Mass Classification', icon: Sliders },
  { id: 'excavability', labelFa: '۲. قابلیت حفاری و ریپرزنی', labelEn: '2. Excavability Assessment', icon: Pickaxe },
  { id: 'standup_time', labelFa: '۳. تخمین زمان خودپایداری', labelEn: '3. Stand-up Time Estimation', icon: Clock },
  { id: 'support', labelFa: '۴. طراحی سیستم نگهداری تجربی', labelEn: '4. Empirical Support Design', icon: Shield },
  { id: 'rock_load', labelFa: '۵. برآورد بار سنگ و فشار سقف', labelEn: '5. Rock Load & Pressure', icon: Weight },
  { id: 'report', labelFa: '۶. شناسنامه و گزارش پروژه', labelEn: '6. Project Report & Export', icon: FileText },
];

export const AndroidNavDrawer: React.FC<AndroidNavDrawerProps> = ({
  isOpen,
  onClose,
  isFa,
  activeTab,
  onSelectTab,
  activeScenario,
  isDesktopMode,
  isAndroidDevice = false,
  onToggleDesktopMode,
  onOpenScenarioSheet,
  onNewScenario,
  onOpenFilePicker,
  onSaveCurrentScenario,
  onOpenManageScenarios,
  onOpenReferences,
  onOpenAbout,
  onOpenAndroidInstall,
  onResetDefaults,
  onToggleLang,
}) => {
  if (!isOpen) return null;

  const scenarioTitle = activeScenario
    ? isFa
      ? activeScenario.name
      : activeScenario.nameEn || activeScenario.name
    : isFa
    ? 'سناریوی پیش‌فرض'
    : 'Default Scenario';

  const trigger = (fn: () => void) => {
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
      className="fixed inset-0 z-[180] flex bg-black/65 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <aside
        className="w-[84%] max-w-[320px] h-full bg-[#0b1120] border-e border-slate-800 shadow-2xl flex flex-col overflow-hidden pt-safe pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header: App Identity & Scenario Switch */}
        <div className="p-4 border-b border-slate-800/90 space-y-3 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <AppLogo size="sm" rounded="rounded-xl" className="shrink-0" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-base text-slate-100 font-sans tracking-tight">
                    TunnelApp
                  </span>
                  <span className="text-[10px] font-mono text-emerald-400 font-semibold">
                    v{APP_VERSION}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 truncate">
                  {isFa ? 'طرح تجربی تونل و مکانیک سنگ' : 'Empirical Tunnel Design'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-10 h-10 rounded-full hover:bg-slate-800 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
              aria-label={isFa ? 'بستن منو' : 'Close Drawer'}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Active Scenario Quick Card */}
          <button
            type="button"
            onClick={() => trigger(onOpenScenarioSheet)}
            className="w-full p-2.5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-amber-500/40 active:bg-slate-800 flex items-center justify-between gap-2 text-start cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
                <Layers className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="block text-[10px] text-slate-400">
                  {isFa ? 'پروژه و سناریوی فعال' : 'Active Scenario'}
                </span>
                <span className="block text-xs font-bold text-amber-200 truncate">
                  {scenarioTitle}
                </span>
              </div>
            </div>
            {isFa ? (
              <ChevronLeft className="w-4 h-4 text-slate-500 shrink-0" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
            )}
          </button>
        </div>

        {/* Scrollable Navigation List */}
        <div className="flex-1 overflow-y-auto android-scroll-pane px-3 py-3 space-y-4">
          {/* Primary Design Modules */}
          <div>
            <span className="px-3 pb-1.5 block text-[11px] font-bold text-slate-400">
              {isFa ? 'بخش‌های مهندسی' : 'Engineering Modules'}
            </span>
            <div className="space-y-1">
              {MODULES.map((m) => {
                const Icon = m.icon;
                const active = activeTab === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => trigger(() => onSelectTab(m.id))}
                    className={`w-full h-11 px-3.5 rounded-full flex items-center gap-3 text-start text-[12px] transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-500/20 text-amber-200 font-bold'
                        : 'text-slate-300 hover:bg-slate-900 active:bg-slate-800 font-medium'
                    }`}
                  >
                    <Icon
                      className={`w-[18px] h-[18px] shrink-0 ${
                        active ? 'text-amber-300' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate flex-1">
                      {isFa ? m.labelFa : m.labelEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-800/80" />

          {/* Project File Operations */}
          <div>
            <span className="px-3 pb-1.5 block text-[11px] font-bold text-slate-400">
              {isFa ? 'مدیریت پرونده (*.STEMD)' : 'Files & Scenarios'}
            </span>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => trigger(onSaveCurrentScenario)}
                className="w-full h-11 px-3.5 rounded-full flex items-center gap-3 text-start text-[12px] text-slate-300 hover:bg-slate-900 active:bg-slate-800 cursor-pointer"
              >
                <Save className="w-[18px] h-[18px] text-emerald-400 shrink-0" />
                <span>{isFa ? 'ذخیره سناریوی فعلی' : 'Save Current Scenario'}</span>
              </button>
              <button
                type="button"
                onClick={() => trigger(onOpenFilePicker)}
                className="w-full h-11 px-3.5 rounded-full flex items-center gap-3 text-start text-[12px] text-slate-300 hover:bg-slate-900 active:bg-slate-800 cursor-pointer"
              >
                <FolderOpen className="w-[18px] h-[18px] text-amber-400 shrink-0" />
                <span>{isFa ? 'باز کردن فایل (*.stemd)' : 'Open File (*.stemd)'}</span>
              </button>
              <button
                type="button"
                onClick={() => trigger(onNewScenario)}
                className="w-full h-11 px-3.5 rounded-full flex items-center gap-3 text-start text-[12px] text-slate-300 hover:bg-slate-900 active:bg-slate-800 cursor-pointer"
              >
                <FilePlus className="w-[18px] h-[18px] text-blue-400 shrink-0" />
                <span>{isFa ? 'ایجاد سناریوی جدید' : 'New Scenario'}</span>
              </button>
              <button
                type="button"
                onClick={() => trigger(onOpenManageScenarios)}
                className="w-full h-11 px-3.5 rounded-full flex items-center gap-3 text-start text-[12px] text-slate-300 hover:bg-slate-900 active:bg-slate-800 cursor-pointer"
              >
                <Layers className="w-[18px] h-[18px] text-purple-400 shrink-0" />
                <span>{isFa ? 'لیست و مدیریت سناریوها' : 'Manage All Scenarios'}</span>
              </button>
            </div>
          </div>

          <div className="border-t border-slate-800/80" />

          {/* App Settings & Help */}
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => trigger(onToggleLang)}
              className="w-full h-11 px-3.5 rounded-full flex items-center justify-between gap-3 text-start text-[12px] text-slate-300 hover:bg-slate-900 active:bg-slate-800 cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <Languages className="w-[18px] h-[18px] text-sky-400 shrink-0" />
                <span>{isFa ? 'زبان برنامه' : 'App Language'}</span>
              </span>
              <span className="text-[11px] font-bold text-sky-300">
                {isFa ? 'English' : 'فارسی'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => trigger(onOpenReferences)}
              className="w-full h-11 px-3.5 rounded-full flex items-center gap-3 text-start text-[12px] text-slate-300 hover:bg-slate-900 active:bg-slate-800 cursor-pointer"
            >
              <BookOpen className="w-[18px] h-[18px] text-teal-400 shrink-0" />
              <span>{isFa ? 'راهنما و مراجع علمی' : 'Help & Scientific References'}</span>
            </button>

            <button
              type="button"
              onClick={() => trigger(onOpenAbout)}
              className="w-full h-11 px-3.5 rounded-full flex items-center gap-3 text-start text-[12px] text-slate-300 hover:bg-slate-900 active:bg-slate-800 cursor-pointer"
            >
              <Info className="w-[18px] h-[18px] text-indigo-400 shrink-0" />
              <span>{isFa ? 'درباره طراح و تماس' : 'About & Developer Contact'}</span>
            </button>

            <button
              type="button"
              onClick={() => trigger(onOpenAndroidInstall)}
              className="w-full h-11 px-3.5 rounded-full flex items-center gap-3 text-start text-[12px] text-slate-300 hover:bg-slate-900 active:bg-slate-800 cursor-pointer"
            >
              <Smartphone className="w-[18px] h-[18px] text-emerald-400 shrink-0" />
              <span>{isFa ? 'نصب آفلاین و فایل APK' : 'Offline App & APK'}</span>
            </button>

            <a
              href={APP_GITHUB_RELEASES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-11 px-3.5 rounded-full flex items-center gap-3 text-start text-[12px] text-slate-300 hover:bg-slate-900 active:bg-slate-800"
            >
              <Github className="w-[18px] h-[18px] text-slate-400 shrink-0" />
              <span>{isFa ? 'دریافت آپدیت از GitHub' : 'Updates on GitHub'}</span>
            </a>

            {!isAndroidDevice && (
              <button
                type="button"
                onClick={() => trigger(onToggleDesktopMode)}
                className="w-full h-11 px-3.5 rounded-full flex items-center gap-3 text-start text-[12px] text-slate-300 hover:bg-slate-900 active:bg-slate-800 cursor-pointer"
              >
                <Monitor className="w-[18px] h-[18px] text-indigo-400 shrink-0" />
                <span>
                  {isDesktopMode
                    ? isFa
                      ? 'حالت لمسی موبایل'
                      : 'Mobile App Mode'
                    : isFa
                    ? 'بازگشت به منوی دسکتاپ'
                    : 'Switch to Desktop Mode'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => trigger(onResetDefaults)}
              className="w-full h-11 px-3.5 rounded-full flex items-center gap-3 text-start text-[12px] text-rose-300 hover:bg-rose-500/10 active:bg-rose-500/15 cursor-pointer"
            >
              <RotateCcw className="w-[18px] h-[18px] text-rose-400 shrink-0" />
              <span>{isFa ? 'بازنشانی به مقادیر اولیه' : 'Reset to Defaults'}</span>
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
