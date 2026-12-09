import React, { useState } from 'react';
import {
  Calculator,
  Sliders,
  Pickaxe,
  Clock,
  Shield,
  Weight,
  FileText,
  LayoutGrid,
  X,
  Check,
} from 'lucide-react';
import { AppMainTab } from '../../types';

export interface AndroidBottomNavProps {
  isFa: boolean;
  activeTab: AppMainTab;
  onSelectTab: (tab: AppMainTab) => void;
  hasConflict?: boolean;
}

interface PrimaryNavItem {
  id: Exclude<AppMainTab, 'excavability' | 'rock_load' | 'report'>;
  labelFa: string;
  labelEn: string;
  icon: React.ComponentType<{ className?: string }>;
  accentColor: string;
  activePillBg: string;
  activeTextColor: string;
}

interface SecondaryNavItem {
  id: 'excavability' | 'rock_load' | 'report';
  labelFa: string;
  labelEn: string;
  descFa: string;
  descEn: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  iconColor: string;
}

const PRIMARY_ITEMS: PrimaryNavItem[] = [
  {
    id: 'workbench',
    labelFa: 'میز کار',
    labelEn: 'Home',
    icon: Calculator,
    accentColor: 'text-indigo-300',
    activePillBg: 'bg-indigo-500/25',
    activeTextColor: 'text-indigo-200',
  },
  {
    id: 'classification',
    labelFa: 'طبقه‌بندی',
    labelEn: 'Classify',
    icon: Sliders,
    accentColor: 'text-purple-300',
    activePillBg: 'bg-purple-500/25',
    activeTextColor: 'text-purple-200',
  },
  {
    id: 'standup_time',
    labelFa: 'پایداری',
    labelEn: 'Stand-up',
    icon: Clock,
    accentColor: 'text-amber-300',
    activePillBg: 'bg-amber-500/25',
    activeTextColor: 'text-amber-200',
  },
  {
    id: 'support',
    labelFa: 'نگهداری',
    labelEn: 'Support',
    icon: Shield,
    accentColor: 'text-emerald-300',
    activePillBg: 'bg-emerald-500/25',
    activeTextColor: 'text-emerald-200',
  },
];

const SECONDARY_ITEMS: SecondaryNavItem[] = [
  {
    id: 'excavability',
    labelFa: '۲. قابلیت حفاری و ریپرزنی',
    labelEn: '2. Excavability & Rippability',
    descFa: 'فرانکلین (1971)، ویور (1975)، ایساکسون (2002) و GSI',
    descEn: 'Franklin (1971), Weaver (1975), Isaksson (2002) & GSI',
    icon: Pickaxe,
    iconBg: 'bg-orange-500/15',
    iconColor: 'text-orange-400',
  },
  {
    id: 'rock_load',
    labelFa: '۵. برآورد بار سنگ و فشار سقف',
    labelEn: '5. Rock Load & Roof Pressure',
    descFa: 'روش‌های ترزاقی (1946)، بارتون و بینیاوسکی',
    descEn: 'Terzaghi (1946), Barton & Bieniawski roof loads',
    icon: Weight,
    iconBg: 'bg-rose-500/15',
    iconColor: 'text-rose-400',
  },
  {
    id: 'report',
    labelFa: '۶. شناسنامه و گزارش پروژه',
    labelEn: '6. Project Report & Export',
    descFa: 'خروجی چاپی A4، فایل Word (DOCX) و گزارش PDF',
    descEn: 'Printable A4 engineering sheet, Word (DOCX) & PDF',
    icon: FileText,
    iconBg: 'bg-sky-500/15',
    iconColor: 'text-sky-400',
  },
];

export const AndroidBottomNav: React.FC<AndroidBottomNavProps> = ({
  isFa,
  activeTab,
  onSelectTab,
  hasConflict = false,
}) => {
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  const isSecondaryActive =
    activeTab === 'excavability' ||
    activeTab === 'rock_load' ||
    activeTab === 'report';

  const triggerHaptic = () => {
    if (typeof window !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(10);
      } catch {}
    }
  };

  const handleSelectPrimary = (tabId: AppMainTab) => {
    triggerHaptic();
    setIsMoreOpen(false);
    onSelectTab(tabId);
  };

  const activeSecondaryLabel =
    activeTab === 'excavability'
      ? isFa
        ? 'حفاری'
        : 'Excavate'
      : activeTab === 'rock_load'
      ? isFa
        ? 'بار سنگ'
        : 'Load'
      : activeTab === 'report'
      ? isFa
        ? 'گزارش'
        : 'Report'
      : isFa
      ? 'سایر'
      : 'More';

  return (
    <>
      {/* Material 3 Bottom Sheet for Additional Modules (Excavability / Rock Load / Report) */}
      {isMoreOpen && (
        <div
          dir={isFa ? 'rtl' : 'ltr'}
          className="fixed inset-0 z-[150] flex flex-col justify-end bg-black/60 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setIsMoreOpen(false)}
        >
          <div
            className="w-full max-w-lg mx-auto bg-slate-900 border-t border-slate-700/80 rounded-t-3xl shadow-2xl overflow-hidden pb-safe animate-in slide-in-from-bottom duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Grab Handle */}
            <div className="pt-3 pb-1 flex justify-center">
              <div className="w-10 h-1 rounded-full bg-slate-600" />
            </div>

            <div className="px-5 py-2.5 border-b border-slate-800 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-100">
                {isFa ? 'سایر بخش‌های طراحی تونل' : 'More Engineering Modules'}
              </span>
              <button
                type="button"
                onClick={() => setIsMoreOpen(false)}
                className="w-9 h-9 min-w-[36px] min-h-[36px] rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
                aria-label={isFa ? 'بستن' : 'Close'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 space-y-1.5">
              {SECONDARY_ITEMS.map((item) => {
                const Icon = item.icon;
                const isSelected = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectPrimary(item.id)}
                    className={`w-full min-h-[60px] px-3.5 py-2.5 rounded-2xl flex items-center gap-3 text-start transition-colors cursor-pointer active:scale-[0.99] ${
                      isSelected
                        ? 'bg-amber-500/15 ring-1 ring-amber-500/40'
                        : 'hover:bg-slate-800/70 active:bg-slate-800'
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-xl ${item.iconBg} flex items-center justify-center shrink-0`}>
                      <Icon className={`w-5 h-5 ${item.iconColor}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className={`block text-[13px] font-bold truncate ${isSelected ? 'text-amber-200' : 'text-slate-100'}`}>
                        {isFa ? item.labelFa : item.labelEn}
                      </span>
                      <span className="block text-[11px] text-slate-400 truncate mt-0.5">
                        {isFa ? item.descFa : item.descEn}
                      </span>
                    </div>
                    {isSelected && (
                      <div className="w-6 h-6 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Material Design 3 5-Destination Bottom Navigation Bar */}
      <nav
        aria-label={isFa ? 'ناوبری اصلی برنامه اندروید' : 'Android App Bottom Navigation'}
        dir={isFa ? 'rtl' : 'ltr'}
        className="shrink-0 z-30 bg-[#0b1120] border-t border-slate-800/90 pb-safe pt-1.5 px-1.5 shadow-[0_-4px_24px_rgba(0,0,0,0.45)] select-none"
      >
        <div className="max-w-lg mx-auto grid grid-cols-5 items-center gap-1">
          {PRIMARY_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const showWarning = item.id === 'classification' && hasConflict;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectPrimary(item.id)}
                className="flex flex-col items-center justify-center py-1 min-h-[54px] rounded-xl transition-colors cursor-pointer active:scale-95 group"
              >
                {/* Material 3 Indicator Pill (64×32dp) */}
                <div
                  className={`relative w-14 sm:w-16 h-8 rounded-full flex items-center justify-center transition-colors duration-150 ${
                    isActive
                      ? item.activePillBg
                      : 'bg-transparent group-hover:bg-slate-800/50'
                  }`}
                >
                  <Icon
                    className={`w-[19px] h-[19px] transition-colors ${
                      isActive ? item.accentColor : 'text-slate-400'
                    }`}
                  />

                  {showWarning && (
                    <span
                      className="absolute top-1.5 end-2.5 w-2 h-2 rounded-full bg-amber-400 ring-2 ring-[#0b1120]"
                      title={isFa ? 'عدم تطابق داده‌های ژئوتکنیکی' : 'Geotechnical Data Mismatch'}
                    />
                  )}
                </div>

                <span
                  className={`text-[11px] mt-1 tracking-tight truncate max-w-full px-0.5 text-center leading-none ${
                    isActive ? `${item.activeTextColor} font-bold` : 'text-slate-400 font-medium'
                  }`}
                >
                  {isFa ? item.labelFa : item.labelEn}
                </span>
              </button>
            );
          })}

          {/* 5th Destination: More Modules (Excavability / Rock Load / Report) */}
          <button
            type="button"
            onClick={() => {
              triggerHaptic();
              setIsMoreOpen((prev) => !prev);
            }}
            className="flex flex-col items-center justify-center py-1 min-h-[54px] rounded-xl transition-colors cursor-pointer active:scale-95 group"
          >
            <div
              className={`relative w-14 sm:w-16 h-8 rounded-full flex items-center justify-center transition-colors duration-150 ${
                isSecondaryActive || isMoreOpen
                  ? 'bg-sky-500/25'
                  : 'bg-transparent group-hover:bg-slate-800/50'
              }`}
            >
              <LayoutGrid
                className={`w-[19px] h-[19px] transition-colors ${
                  isSecondaryActive || isMoreOpen ? 'text-sky-300' : 'text-slate-400'
                }`}
              />
            </div>

            <span
              className={`text-[11px] mt-1 tracking-tight truncate max-w-full px-0.5 text-center leading-none ${
                isSecondaryActive || isMoreOpen
                  ? 'text-sky-200 font-bold'
                  : 'text-slate-400 font-medium'
              }`}
            >
              {activeSecondaryLabel}
            </span>
          </button>
        </div>
      </nav>
    </>
  );
};
