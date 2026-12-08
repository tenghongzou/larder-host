import { Globe, Plus, SlidersHorizontal } from 'lucide-react';
import { getZoneDisplayName, useI18n } from '../i18n';
import { FloorZone, NavTab } from '../types';

interface TopBarProps {
  zones: FloorZone[];
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenZoneManager: () => void;
  onOpenAddWalkIn: () => void;
}

export function TopBar({
  zones,
  activeTab,
  onSelectTab,
  onOpenZoneManager,
  onOpenAddWalkIn,
}: TopBarProps) {
  const { locale, toggleLocale, t } = useI18n();

  const isLogActive = activeTab === 'log';

  return (
    <header className="h-14 px-6 bg-white border-b border-[#DCE1E8] flex items-center justify-between gap-8 shrink-0">
      {/* Zone 1: Single-element brand wordmark */}
      <button
        type="button"
        onClick={() => onSelectTab(zones[0]?.id ?? 'main')}
        className="text-lg font-bold tracking-tight text-[#161D28] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#161D28] focus-visible:ring-offset-2 rounded cursor-pointer"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        {t.brand}
      </button>

      {/* Zone 2: Clean single-line text navigation links + adjacent Zone Manager control */}
      <nav
        aria-label={t.navAriaLabel}
        className="flex items-center gap-5 overflow-x-auto no-scrollbar"
      >
        {zones.map((z) => {
          const isActive = activeTab === z.id;
          return (
            <button
              key={z.id}
              type="button"
              onClick={() => onSelectTab(z.id)}
              className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#161D28] focus-visible:ring-offset-2 ${
                isActive
                  ? 'text-[#161D28]'
                  : 'text-slate-500 hover:text-[#161D28]'
              }`}
            >
              {getZoneDisplayName(z, t)}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 bottom-0 h-0.5 bg-[#161D28]"
                />
              )}
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenZoneManager}
          title={t.manageZones}
          aria-label={t.manageZones}
          className="p-1.5 -ml-2 text-slate-400 hover:text-[#161D28] hover:bg-[#EEF1F5] rounded-md transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#161D28] focus-visible:ring-offset-2"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <span aria-hidden="true" className="h-4 w-px bg-[#DCE1E8] shrink-0" />

        <button
          type="button"
          onClick={() => onSelectTab('log')}
          className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#161D28] focus-visible:ring-offset-2 ${
            isLogActive
              ? 'text-[#161D28]'
              : 'text-slate-500 hover:text-[#161D28]'
          }`}
        >
          {t.shiftLogTab}
          {isLogActive && (
            <span
              aria-hidden="true"
              className="absolute left-0 right-0 bottom-0 h-0.5 bg-[#161D28]"
            />
          )}
        </button>
      </nav>

      {/* Zone 3: Language toggle + Primary CTA action */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={toggleLocale}
          aria-label={t.switchLanguageAria}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-[#161D28] border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#161D28] focus-visible:ring-offset-2"
        >
          <Globe className="w-3.5 h-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span>{locale === 'zh-TW' ? 'EN' : '繁體中文'}</span>
        </button>

        <button
          type="button"
          onClick={onOpenAddWalkIn}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#161D28] rounded-lg hover:bg-[#232D3D] active:scale-[0.99] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#161D28] focus-visible:ring-offset-2"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.addWalkIn}</span>
        </button>
      </div>
    </header>
  );
}
