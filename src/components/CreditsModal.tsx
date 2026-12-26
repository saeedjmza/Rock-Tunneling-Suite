import React from 'react';
import { AppLogo } from './common/AppLogo';
import { DeveloperProfileSection } from './DeveloperProfileSection';
import {
  X,
  ShieldCheck,
  Compass,
  Cpu,
  Layers,
  Sparkles,
  Tag,
  Scale,
} from 'lucide-react';
import { APP_GITHUB_REPO_URL, APP_GITHUB_RELEASES_URL, APP_VERSION, getVersionLabel } from '../config/appLinks';

interface CreditsModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'fa' | 'en';
}

export const CreditsModal: React.FC<CreditsModalProps> = ({
  isOpen,
  onClose,
  lang,
}) => {
  const isFa = lang === 'fa';

  if (!isOpen) return null;

  return (
    <div
      dir={isFa ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-[200] flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-slate-900 border border-slate-700/90 rounded-2xl w-full max-w-2xl max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start sm:items-center justify-between gap-2 p-3.5 sm:p-5 border-b border-slate-800 bg-slate-950/70 shrink-0">
          <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <AppLogo size="md" className="shrink-0" />
            <div className="min-w-0 flex-1">
              <h3 className="text-sm sm:text-base font-bold text-slate-100 flex flex-wrap items-center gap-1.5 sm:gap-2 leading-snug">
                <span className="break-words">{isFa ? 'مشخصات تولیدکنندگان و شناسنامه سامانه' : 'System Credits & Development Team'}</span>
                <span className="inline-flex items-center gap-1 h-5 sm:h-6 px-2 rounded-full bg-amber-500/20 text-amber-300 font-mono text-[10px] sm:text-[11px] font-bold border border-amber-500/40 shrink-0">
                  <Tag className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-400 shrink-0" />
                  <span>{getVersionLabel(isFa, 'full')}</span>
                </span>
                <span className="inline-flex items-center gap-1 h-5 sm:h-6 px-2 rounded-full bg-sky-500/15 text-sky-300 font-mono text-[10px] sm:text-[11px] font-bold border border-sky-500/35 shrink-0">
                  <Scale className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-sky-400 shrink-0" />
                  <span>Apache-2.0</span>
                </span>
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-400 leading-snug mt-0.5 break-words">
                {isFa
                  ? 'طبقه‌بندی و طرح تونل بر اساس روابط تجربی'
                  : 'Tunnel Classification & Design Based on Empirical Relationships'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            title={isFa ? 'بستن' : 'Close'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-3 sm:p-6 overflow-y-auto flex-1 min-h-0 space-y-4 sm:space-y-5 text-slate-300 text-xs leading-relaxed">
          {/* Standalone Modular Developer Profile Section */}
          <DeveloperProfileSection
            lang={lang}
            variant="full"
            appVersion={APP_VERSION}
            github={{
              repoUrl: APP_GITHUB_REPO_URL,
              releasesUrl: APP_GITHUB_RELEASES_URL,
            }}
          />

          {/* Software Scope & Capabilities */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <h4 className="font-bold text-slate-200 text-xs flex items-center gap-2">
              <Compass className="w-4 h-4 text-amber-400" />
              <span>
                {isFa
                  ? `اهداف و دامنه محاسباتی نرم‌افزار (${getVersionLabel(true, 'full')}):`
                  : `Software Objectives & Theoretical Scope (${getVersionLabel(false, 'full')}):`}
              </span>
            </h4>
            <p className="text-slate-300 text-xs leading-relaxed">
              {isFa
                ? 'این سامانه تخصصی با هدف تجمیع، مقایسه و بهره‌گیری هوشمند از معتبرترین روابط تجربی و تجارب عملی پروژه‌های تونل‌سازی در دنیا طراحی شده است و امکان طبقه‌بندی مهندسی سنگ، تخمین زمان خودایستایی، محاسبه بار سنگ و پیشنهاد سیستم نگهداری تجربی را در هر دو بستر آنلاین و آفلاین فراهم می‌سازد.'
                : 'This system is tailored for geotechnical and rock engineering practitioners to synthesize, calculate, and visualize empirical tunnel classification and support design in both online and offline environments.'}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800/80 flex items-start gap-2">
                <Layers className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-200 text-[11px]">
                    {isFa ? 'سیستم‌های طبقه‌بندی تجربی' : 'Classification Systems'}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Bieniawski RMR (1989), Barton Q-System (1974/2002), Hoek & Brown GSI (1994/2002)
                  </div>
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800/80 flex items-start gap-2">
                <Cpu className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-200 text-[11px]">
                    {isFa ? 'زمان خودپایداری و بار سنگ' : 'Stand-up Time & Rock Load'}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Bieniawski Log Curves, Barton Span Equations, Deere RQD & Terzaghi Load
                  </div>
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800/80 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-200 text-[11px]">
                    {isFa ? 'طراحی سیستم نگهداری' : 'Support Design'}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    RMR Support Table, Barton Q Chart, Russo (1998/2014) Face Stability & Pre-support
                  </div>
                </div>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800/80 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-200 text-[11px]">
                    {isFa ? 'قابلیت حفاری و ریپرزنی' : 'Excavability & Blastability'}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Weaver (1975), Franklin (1971), Isaksson (2002 DRI & Powder Factor)
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Open-Source License Card */}
          <div className="p-3.5 rounded-xl bg-sky-950/25 border border-sky-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400 shrink-0 mt-0.5">
                <Scale className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-sky-200 text-xs">
                  {isFa
                    ? 'مجوز انتشار متن‌باز: Apache License, Version 2.0'
                    : 'Open-Source License: Apache License, Version 2.0'}
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                  {isFa
                    ? 'استفاده، بازنشر و توسعه آزاد این سامانه تابع شرایط مجوز Apache-2.0 (ژانویه ۲۰۰۴) است.'
                    : 'Free to use, modify, and distribute under the terms of the Apache-2.0 License (January 2004).'}
                </p>
              </div>
            </div>
            <a
              href={`${APP_GITHUB_REPO_URL}/blob/main/LICENSE`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-sky-600/20 hover:bg-sky-600/35 border border-sky-500/40 text-sky-200 font-mono text-[11px] font-semibold transition-colors shrink-0 text-center"
            >
              LICENSE (Apache-2.0)
            </a>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 sm:p-4 border-t border-slate-800 bg-slate-950/70 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 shrink-0">
          <div className="text-[11px] text-slate-400 text-center sm:text-start leading-relaxed break-words">
            {isFa
              ? `مدیر طراحی: سعید جمالی زواره (دانشگاه تربیت مدرس) | نگارش ${getVersionLabel(true, 'full').replace('ورژن ', '')} | مجوز Apache-2.0`
              : `Design Director: Saeed Jamali Zavareh (Tarbiat Modares University) | ${getVersionLabel(false, 'full')} | Apache-2.0 License`}
          </div>
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2 sm:py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors cursor-pointer shadow-md shadow-indigo-600/30 shrink-0"
          >
            {isFa ? 'بستن' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
