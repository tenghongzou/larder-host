import { useMemo, useState } from 'react';
import { formatClockTime } from '../data/initialData';
import { getZoneNameById, useI18n } from '../i18n';
import { FloorTable, FloorZone, ShiftLogEntry, WaitlistEntry } from '../types';
import { RotateCcw, Search } from 'lucide-react';

interface ShiftLogViewProps {
  logs: ShiftLogEntry[];
  zones: FloorZone[];
  tables: FloorTable[];
  waitlist: WaitlistEntry[];
  onResetDemoData: () => void;
}

export function ShiftLogView({
  logs,
  zones,
  tables,
  waitlist,
  onResetDemoData,
}: ShiftLogViewProps) {
  const { locale, t, translateSeededText } = useI18n();
  const [filterType, setFilterType] = useState<'all' | ShiftLogEntry['type']>('all');
  const [query, setQuery] = useState('');
  const [confirmingReset, setConfirmingReset] = useState(false);

  const metrics = useMemo(() => {
    const seatedNowCovers = tables
      .filter((tb) => tb.status === 'seated')
      .reduce((acc, tb) => acc + tb.partySize, 0);
    const totalSeats = tables.reduce((acc, tb) => acc + tb.capacity, 0);
    const completedTurns = logs.filter((l) => l.type === 'cleared');
    const avgTurnMin =
      completedTurns.length > 0
        ? Math.round(
            completedTurns.reduce((acc, l) => acc + (l.durationMin ?? 0), 0) /
              completedTurns.length
          )
        : 0;
    const seatedFromQueue = logs.filter(
      (l) => l.type === 'seated' && typeof l.durationMin === 'number'
    );
    const avgWaitMin =
      seatedFromQueue.length > 0
        ? Math.round(
            seatedFromQueue.reduce((acc, l) => acc + (l.durationMin ?? 0), 0) /
              seatedFromQueue.length
          )
        : 0;

    return {
      seatedNowCovers,
      totalSeats,
      completedTurnsCount: completedTurns.length,
      avgTurnMin,
      avgWaitMin,
      waitingCovers: waitlist.reduce((acc, w) => acc + w.partySize, 0),
    };
  }, [logs, tables, waitlist]);

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((entry) => {
      if (filterType !== 'all' && entry.type !== filterType) return false;
      if (!q) return true;
      return (
        entry.guestName.toLowerCase().includes(q) ||
        entry.detail.toLowerCase().includes(q) ||
        (entry.tableLabel?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [logs, filterType, query]);

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#EEF1F5]">
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="max-w-5xl mx-auto">
          {/* Header Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#DCE1E8]">
            <div>
              <h1 className="text-xl font-bold text-[#161D28] tracking-tight">
                {t.shiftLogTitle}
              </h1>
              <p className="mt-1 text-sm text-slate-500">{t.shiftLogSubtitle}</p>
            </div>
            {confirmingReset ? (
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="px-3 py-2 text-xs font-medium text-slate-600 bg-white border border-[#DCE1E8] rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {t.cancel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetDemoData();
                    setConfirmingReset(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-rose-600 rounded-lg hover:bg-rose-700 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.confirmResetDemo}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingReset(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-[#DCE1E8] rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                {t.resetDemoService}
              </button>
            )}
          </div>

          {/* Flat 4-Column Service Summary Strip */}
          <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#DCE1E8] rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-[#DCE1E8]">
            <div className="p-5">
              <div className="text-xs text-slate-500">{t.activeCovers}</div>
              <div className="mt-1 text-2xl font-bold font-mono text-slate-900 tabular-nums">
                {metrics.seatedNowCovers}
                <span className="text-sm font-normal text-slate-400">
                  {' '}
                  / {metrics.totalSeats}
                </span>
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs text-slate-500">{t.completedTurns}</div>
              <div className="mt-1 text-2xl font-bold font-mono text-slate-900 tabular-nums">
                {metrics.completedTurnsCount}
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs text-slate-500">{t.avgDiningTurn}</div>
              <div className="mt-1 text-2xl font-bold font-mono text-slate-900 tabular-nums">
                {metrics.avgTurnMin > 0 ? t.shortMin(metrics.avgTurnMin) : '—'}
              </div>
            </div>
            <div className="p-5">
              <div className="text-xs text-slate-500">{t.avgSeatedWait}</div>
              <div className="mt-1 text-2xl font-bold font-mono text-slate-900 tabular-nums">
                {metrics.avgWaitMin > 0 ? t.shortMin(metrics.avgWaitMin) : '—'}
              </div>
            </div>
          </div>

          {/* Filter & Search Toolbar */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div
              role="group"
              aria-label={t.filterShiftLogAria}
              className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg"
            >
              {(
                [
                  { id: 'all', label: t.logFilterAll },
                  { id: 'reserved', label: t.logFilterReserved },
                  { id: 'seated', label: t.logFilterSeated },
                  { id: 'cleared', label: t.logFilterCleared },
                  { id: 'removed', label: t.logFilterRemoved },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterType(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-all whitespace-nowrap cursor-pointer ${
                    filterType === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchLogPlaceholder}
                aria-label={t.searchLogAria}
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          {/* High-Density Ledger Table */}
          <div className="mt-4 bg-white border border-[#DCE1E8] rounded-xl overflow-hidden">
            {filteredLogs.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-slate-500">
                {t.emptyLog}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                      <th className="py-2.5 px-4 whitespace-nowrap">{t.colTime}</th>
                      <th className="py-2.5 px-4 whitespace-nowrap">{t.colEvent}</th>
                      <th className="py-2.5 px-4 whitespace-nowrap">{t.colGuest}</th>
                      <th className="py-2.5 px-4 whitespace-nowrap text-right">
                        {t.colCovers}
                      </th>
                      <th className="py-2.5 px-4 whitespace-nowrap">{t.colTable}</th>
                      <th className="py-2.5 px-4 whitespace-nowrap">{t.colNotes}</th>
                      <th className="py-2.5 px-4 whitespace-nowrap text-right">
                        {t.colDuration}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredLogs.map((entry) => (
                      <tr
                        key={entry.id}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="py-2.5 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                          {formatClockTime(entry.timestamp, locale)}
                        </td>
                        <td className="py-2.5 px-4 text-xs font-medium whitespace-nowrap">
                          <span
                            className={
                              entry.type === 'seated'
                                ? 'text-[#161D28] font-semibold'
                                : entry.type === 'reserved'
                                  ? 'text-indigo-700'
                                  : entry.type === 'cleared'
                                    ? 'text-emerald-700'
                                    : 'text-slate-500'
                            }
                          >
                            {entry.type === 'seated'
                              ? t.eventSeated
                              : entry.type === 'reserved'
                                ? t.eventReserved
                                : entry.type === 'cleared'
                                  ? t.eventTurned
                                  : t.eventRemoved}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                          {entry.guestName}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-xs text-slate-700 tabular-nums text-right whitespace-nowrap">
                          {entry.partySize}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {entry.tableLabel ? (
                            <span className="font-mono font-medium text-slate-900">
                              {entry.tableLabel}
                              {entry.zone ? (
                                <span className="font-sans font-normal text-slate-400">
                                  {' '}
                                  · {getZoneNameById(entry.zone, zones, t)}
                                </span>
                              ) : null}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-500 max-w-xs truncate">
                          {translateSeededText(entry.detail)}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-xs text-slate-600 tabular-nums text-right whitespace-nowrap">
                          {typeof entry.durationMin === 'number'
                            ? t.shortMin(entry.durationMin)
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
