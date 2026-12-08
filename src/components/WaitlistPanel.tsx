import React, { useMemo, useState } from 'react';
import {
  formatElapsedMinutes,
  formatElapsedMMSS,
} from '../data/initialData';
import { getZoneNameById, useI18n } from '../i18n';
import {
  FloorTable,
  FloorZone,
  PartySizeFilter,
  ReservationEntry,
  WaitlistEntry,
  WaitlistSort,
} from '../types';
import { Bell, Pencil, Plus, Search, Trash2 } from 'lucide-react';

interface WaitlistPanelProps {
  zones: FloorZone[];
  waitlist: WaitlistEntry[];
  reservations: ReservationEntry[];
  allTables: FloorTable[];
  now: number;
  seatingWaitlistId: string | null;
  assigningReservationId: string | null;
  onStartSeatMode: (waitlistId: string) => void;
  onStartReservationAssign: (reservationId: string, mode: 'hold' | 'checkin') => void;
  onCancelAssignmentMode: () => void;
  onQuickSeat: (waitlistId: string, tableId: string) => void;
  onCheckInReservation: (reservationId: string) => void;
  onToggleNotify: (waitlistId: string) => void;
  onEditEntry: (entry: WaitlistEntry) => void;
  onRemoveEntry: (waitlistId: string) => void;
  onOpenAddGuest: (kind: 'walkin' | 'reservation') => void;
  onEditReservation: (entry: ReservationEntry) => void;
  onCancelReservation: (reservationId: string) => void;
}

type QueueTypeFilter = 'all' | 'walkin' | 'reservation';

const SIZE_FILTER_IDS: PartySizeFilter[] = ['all', '1-2', '3-4', '5-6', '7+'];

function matchesPartySize(size: number, filter: PartySizeFilter): boolean {
  if (filter === 'all') return true;
  if (filter === '1-2') return size <= 2;
  if (filter === '3-4') return size >= 3 && size <= 4;
  if (filter === '5-6') return size >= 5 && size <= 6;
  return size >= 7;
}

function findBestOpenTable(
  partySize: number,
  zonePref: WaitlistEntry['zonePref'],
  allTables: FloorTable[]
): FloorTable | null {
  const candidates = allTables.filter(
    (t) => t.status === 'open' && t.capacity >= partySize
  );
  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    const prefA = zonePref === 'any' || a.zone === zonePref ? 0 : 1;
    const prefB = zonePref === 'any' || b.zone === zonePref ? 0 : 1;
    if (prefA !== prefB) return prefA - prefB;
    const wasteA = a.capacity - partySize;
    const wasteB = b.capacity - partySize;
    if (wasteA !== wasteB) return wasteA - wasteB;
    return a.label.localeCompare(b.label);
  });

  return candidates[0];
}

export function WaitlistPanel({
  zones,
  waitlist,
  reservations,
  allTables,
  now,
  seatingWaitlistId,
  assigningReservationId,
  onStartSeatMode,
  onStartReservationAssign,
  onCancelAssignmentMode,
  onQuickSeat,
  onCheckInReservation,
  onToggleNotify,
  onEditEntry,
  onRemoveEntry,
  onOpenAddGuest,
  onEditReservation,
  onCancelReservation,
}: WaitlistPanelProps) {
  const { locale, t, translateSeededText } = useI18n();
  const [typeFilter, setTypeFilter] = useState<QueueTypeFilter>('all');
  const [sizeFilter, setSizeFilter] = useState<PartySizeFilter>('all');
  const [sortBy, setSortBy] = useState<WaitlistSort>('wait');
  const [searchQuery, setSearchQuery] = useState('');

  const combinedCount = waitlist.length + reservations.length;
  const combinedGuests = useMemo(() => {
    const wSum = waitlist.reduce((sum, w) => sum + w.partySize, 0);
    const rSum = reservations.reduce((sum, r) => sum + r.partySize, 0);
    return wSum + rSum;
  }, [waitlist, reservations]);

  const activeItemsForBrackets = useMemo(() => {
    if (typeFilter === 'walkin') return waitlist;
    if (typeFilter === 'reservation') return reservations;
    return [...reservations, ...waitlist];
  }, [typeFilter, waitlist, reservations]);

  const bracketCounts = useMemo(() => {
    const counts: Record<PartySizeFilter, number> = {
      all: activeItemsForBrackets.length,
      '1-2': 0,
      '3-4': 0,
      '5-6': 0,
      '7+': 0,
    };
    for (const item of activeItemsForBrackets) {
      if (item.partySize <= 2) counts['1-2'] += 1;
      else if (item.partySize <= 4) counts['3-4'] += 1;
      else if (item.partySize <= 6) counts['5-6'] += 1;
      else counts['7+'] += 1;
    }
    return counts;
  }, [activeItemsForBrackets]);

  const filteredWaitlist = useMemo(() => {
    if (typeFilter === 'reservation') return [];
    const q = searchQuery.trim().toLowerCase();
    const list = waitlist.filter((w) => {
      if (!matchesPartySize(w.partySize, sizeFilter)) return false;
      if (!q) return true;
      return (
        w.guestName.toLowerCase().includes(q) ||
        w.notes.toLowerCase().includes(q) ||
        w.phone.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'size') {
        if (b.partySize !== a.partySize) return b.partySize - a.partySize;
        return a.addedAt - b.addedAt;
      }
      if (sortBy === 'quoted') {
        const remA = a.quotedMin - formatElapsedMinutes(a.addedAt, now);
        const remB = b.quotedMin - formatElapsedMinutes(b.addedAt, now);
        return remA - remB;
      }
      return a.addedAt - b.addedAt;
    });
  }, [typeFilter, waitlist, sizeFilter, searchQuery, sortBy, now]);

  const filteredReservations = useMemo(() => {
    if (typeFilter === 'walkin') return [];
    const q = searchQuery.trim().toLowerCase();
    const list = reservations.filter((r) => {
      if (!matchesPartySize(r.partySize, sizeFilter)) return false;
      if (!q) return true;
      return (
        r.guestName.toLowerCase().includes(q) ||
        r.notes.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        r.timeStr.includes(q)
      );
    });

    return [...list].sort((a, b) => a.timeStr.localeCompare(b.timeStr));
  }, [typeFilter, reservations, sizeFilter, searchQuery]);

  const totalVisible = filteredReservations.length + filteredWaitlist.length;

  const tableById = useMemo(() => {
    const map = new Map<string, FloorTable>();
    for (const tb of allTables) {
      map.set(tb.id, tb);
    }
    return map;
  }, [allTables]);

  const handleDragWaitlist = (e: React.DragEvent, entry: WaitlistEntry) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('application/x-larder-waitlist', entry.id);
  };

  const handleDragReservation = (e: React.DragEvent, entry: ReservationEntry) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('application/x-larder-reservation', entry.id);
  };

  return (
    <aside
      aria-label={t.waitlistAria}
      className="w-full lg:w-[392px] xl:w-[416px] bg-white border-t lg:border-t-0 lg:border-l border-[#DCE1E8] flex flex-col shrink-0 min-h-0"
    >
      {/* Streamlined Compact Header (~130px) */}
      <div className="px-5 pt-3.5 pb-2.5 border-b border-[#DCE1E8] shrink-0">
        {/* Row 1: Title + Unboxed Count + Inline Sort */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2 min-w-0">
            <h2 className="text-[15px] font-bold text-[#161D28] tracking-tight whitespace-nowrap">
              {t.waitlistTitle}
            </h2>
            <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">
              {t.partiesCount(combinedCount)} · {t.guestsCount(combinedGuests)}
            </span>
          </div>

          {typeFilter !== 'reservation' && (
            <select
              aria-label={t.sortWaitlistAria}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as WaitlistSort)}
              className="px-2 py-1 text-[11px] font-medium border border-slate-200 rounded-md bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#161D28] cursor-pointer shrink-0"
            >
              <option value="wait">{t.sortLongestWait}</option>
              <option value="quoted">{t.sortQuoteDue}</option>
              <option value="size">{t.sortPartySize}</option>
            </select>
          )}
        </div>

        {/* Row 2: Type Filter Bar: All | Walk-In | Reserved */}
        <div
          role="group"
          aria-label={t.queueTypeFilterAria}
          className="mt-2.5 grid grid-cols-3 gap-1 p-0.5 bg-[#EEF1F5] rounded-lg"
        >
          {(
            [
              { id: 'all', label: t.filterAll, count: combinedCount },
              { id: 'walkin', label: t.waitlistTabLabel, count: waitlist.length },
              {
                id: 'reservation',
                label: t.reservationsTabLabel,
                count: reservations.length,
              },
            ] as const
          ).map((item) => {
            const active = typeFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTypeFilter(item.id)}
                className={`py-1 px-2 text-xs font-medium rounded-md transition-all whitespace-nowrap tabular-nums cursor-pointer ${
                  active
                    ? 'bg-white text-[#161D28] shadow-xs'
                    : 'text-slate-600 hover:text-[#161D28]'
                }`}
              >
                {item.label}
                <span
                  className={`ml-1 text-[11px] font-mono ${
                    active ? 'text-slate-500' : 'text-slate-400'
                  }`}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Row 3: Search Input */}
        <div className="mt-2 relative">
          <Search
            className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.searchQueuePlaceholder}
            aria-label={t.searchWaitlistAria}
            className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-[#F4F6F9] border border-transparent focus:border-slate-300 rounded-md text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#161D28] transition-colors"
          />
        </div>

        {/* Row 4: Lightweight Single-Line Party Size Filter Strip */}
        <div
          role="group"
          aria-label={t.filterByPartySizeAria}
          className="mt-2 flex items-center justify-between gap-1"
        >
          {SIZE_FILTER_IDS.map((id) => {
            const active = sizeFilter === id;
            const count = bracketCounts[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSizeFilter(id)}
                className={`flex-1 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap tabular-nums cursor-pointer ${
                  active
                    ? 'bg-[#161D28] text-white'
                    : 'text-slate-600 hover:bg-[#F4F6F9] hover:text-[#161D28]'
                }`}
              >
                {t.sizeBracketLabels[id]}
                {id !== 'all' && count > 0 && (
                  <span
                    className={`ml-1 font-mono text-[10px] ${
                      active ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Unified Scrollable Queue */}
      <div className="flex-1 overflow-y-auto">
        {totalVisible === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-800">
              {combinedCount === 0 ? t.emptyQueueTitle : t.emptyFilteredTitle}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {combinedCount === 0 ? t.emptyQueueDesc : t.emptyFilteredDesc}
            </p>
            <div className="mt-4 flex items-center justify-center gap-2">
              {(sizeFilter !== 'all' || searchQuery || typeFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setTypeFilter('all');
                    setSizeFilter('all');
                    setSearchQuery('');
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
                >
                  {t.resetFilters}
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  onOpenAddGuest(typeFilter === 'reservation' ? 'reservation' : 'walkin')
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#161D28] rounded-md hover:bg-[#232D3D] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                {t.addWalkIn}
              </button>
            </div>
          </div>
        ) : (
          <div>
            {/* Upcoming Reservations Section */}
            {filteredReservations.length > 0 && (
              <section aria-label={t.reservationsTabLabel}>
                {typeFilter === 'all' && (
                  <div className="sticky top-0 z-10 px-5 py-1.5 bg-[#F4F6F9]/95 backdrop-blur-[2px] border-b border-[#E5E9F0] flex items-center justify-between">
                    <span className="text-xs font-semibold text-indigo-800">
                      {t.reservationsTabLabel}
                      <span className="ml-1.5 font-mono font-normal text-indigo-500 tabular-nums">
                        {filteredReservations.length}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenAddGuest('reservation')}
                      className="text-xs font-medium text-indigo-700 hover:text-indigo-900 cursor-pointer whitespace-nowrap"
                    >
                      + {t.addReservation}
                    </button>
                  </div>
                )}

                <div className="divide-y divide-slate-100">
                  {filteredReservations.map((res) => {
                    const assignedTable = res.assignedTableId
                      ? tableById.get(res.assignedTableId) ?? null
                      : null;
                    const isAssigning = assigningReservationId === res.id;

                    const metaParts: string[] = [];
                    if (assignedTable) {
                      metaParts.push(t.heldAtTable(assignedTable.label));
                    } else {
                      metaParts.push(t.unassignedTable);
                    }
                    if (res.zonePref !== 'any') {
                      metaParts.push(
                        t.zonePrefSuffix(getZoneNameById(res.zonePref, zones, t))
                      );
                    }
                    if (res.notes) {
                      metaParts.push(translateSeededText(res.notes));
                    }

                    return (
                      <div
                        key={res.id}
                        draggable
                        onDragStart={(e) => handleDragReservation(e, res)}
                        className={`px-5 py-3 border-l-2 transition-colors cursor-grab active:cursor-grabbing ${
                          isAssigning
                            ? 'border-l-indigo-600 bg-indigo-50/75'
                            : 'border-l-indigo-400/70 hover:bg-[#F8F9FC]'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          {/* Party Size + Type Anchor */}
                          <div className="w-11 shrink-0 pt-0.5 text-center">
                            <div className="text-xl font-bold font-mono text-indigo-700 leading-none tabular-nums">
                              {res.partySize}
                            </div>
                            <div className="mt-1 text-[11px] font-medium text-indigo-600">
                              {t.reservationsTabLabel}
                            </div>
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-baseline justify-between gap-2">
                              <h3 className="text-sm font-semibold text-[#161D28] truncate">
                                {res.guestName}
                              </h3>
                              <span className="text-xs font-mono font-semibold text-indigo-700 tabular-nums whitespace-nowrap shrink-0">
                                {res.timeStr}
                              </span>
                            </div>

                            <div className="mt-0.5 text-xs text-slate-500 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                              {metaParts.map((part, i) => (
                                <React.Fragment key={i}>
                                  {i > 0 && <span aria-hidden="true">·</span>}
                                  <span
                                    className={`truncate max-w-[200px] ${
                                      i === 0 && assignedTable
                                        ? 'font-mono font-semibold text-indigo-700'
                                        : ''
                                    }`}
                                  >
                                    {part}
                                  </span>
                                </React.Fragment>
                              ))}
                            </div>

                            <div className="mt-2.5 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                {isAssigning ? (
                                  <button
                                    type="button"
                                    onClick={onCancelAssignmentMode}
                                    className="px-3 py-1 text-xs font-medium text-indigo-900 bg-indigo-100 border border-indigo-300 rounded-md hover:bg-indigo-200 transition-colors whitespace-nowrap cursor-pointer"
                                  >
                                    {t.cancelSelect}
                                  </button>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (assignedTable) {
                                          onCheckInReservation(res.id);
                                        } else {
                                          onStartReservationAssign(res.id, 'checkin');
                                        }
                                      }}
                                      className="px-3 py-1 text-xs font-medium text-white bg-indigo-700 rounded-md hover:bg-indigo-800 transition-colors whitespace-nowrap cursor-pointer"
                                    >
                                      {t.checkInAction}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onStartReservationAssign(res.id, 'hold')
                                      }
                                      className="px-2.5 py-1 text-xs font-medium text-indigo-800 bg-indigo-50 border border-indigo-200 rounded-md hover:bg-indigo-100 transition-colors whitespace-nowrap cursor-pointer"
                                    >
                                      {assignedTable
                                        ? t.changeTableAction
                                        : t.holdTableAction}
                                    </button>
                                  </>
                                )}
                              </div>

                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => onEditReservation(res)}
                                  title={t.editPartyTitle}
                                  aria-label={`${t.editPartyTitle}: ${res.guestName}`}
                                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onCancelReservation(res.id)}
                                  title={t.removePartyTitle}
                                  aria-label={`${t.removePartyTitle}: ${res.guestName}`}
                                  className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Walk-In Waitlist Section */}
            {filteredWaitlist.length > 0 && (
              <section aria-label={t.waitlistTabLabel}>
                {typeFilter === 'all' && (
                  <div
                    className={`sticky top-0 z-10 px-5 py-1.5 bg-[#F4F6F9]/95 backdrop-blur-[2px] border-b border-[#E5E9F0] flex items-center justify-between ${
                      filteredReservations.length > 0 ? 'border-t border-[#DCE1E8]' : ''
                    }`}
                  >
                    <span className="text-xs font-semibold text-[#161D28]">
                      {t.waitlistTabLabel}
                      <span className="ml-1.5 font-mono font-normal text-slate-500 tabular-nums">
                        {filteredWaitlist.length}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenAddGuest('walkin')}
                      className="text-xs font-medium text-slate-600 hover:text-[#161D28] cursor-pointer whitespace-nowrap"
                    >
                      + {t.waitlistTabLabel}
                    </button>
                  </div>
                )}

                <div className="divide-y divide-slate-100">
                  {filteredWaitlist.map((entry) => {
                    const waitedMin = formatElapsedMinutes(entry.addedAt, now);
                    const isOverQuote = waitedMin >= entry.quotedMin;
                    const isApproaching = !isOverQuote && waitedMin >= entry.quotedMin - 5;
                    const isAssigning = seatingWaitlistId === entry.id;
                    const bestTable = findBestOpenTable(
                      entry.partySize,
                      entry.zonePref,
                      allTables
                    );

                    const metaParts: string[] = [];
                    if (entry.zonePref !== 'any') {
                      metaParts.push(
                        t.zonePrefSuffix(getZoneNameById(entry.zonePref, zones, t))
                      );
                    }
                    if (entry.notes) {
                      metaParts.push(translateSeededText(entry.notes));
                    }
                    if (entry.notifiedAt) {
                      const pagedMin = formatElapsedMinutes(entry.notifiedAt, now);
                      metaParts.push(
                        pagedMin === 0 ? t.pagedJustNow : t.pagedAgo(pagedMin)
                      );
                    }

                    return (
                      <div
                        key={entry.id}
                        draggable
                        onDragStart={(e) => handleDragWaitlist(e, entry)}
                        className={`px-5 py-3 border-l-2 transition-colors cursor-grab active:cursor-grabbing ${
                          isAssigning
                            ? 'border-l-emerald-600 bg-emerald-50/70'
                            : 'border-l-transparent hover:bg-[#F8F9FC]'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-11 shrink-0 pt-0.5 text-center">
                            <div className="text-xl font-bold font-mono text-[#161D28] leading-none tabular-nums">
                              {entry.partySize}
                            </div>
                            <div className="mt-1 text-[11px] text-slate-400">
                              {locale === 'zh-TW'
                                ? '候位'
                                : entry.partySize === 1
                                  ? 'guest'
                                  : 'guests'}
                            </div>
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-baseline justify-between gap-2">
                              <h3 className="text-sm font-semibold text-[#161D28] truncate">
                                {entry.guestName}
                              </h3>
                              <span
                                className={`text-xs font-mono font-medium tabular-nums whitespace-nowrap shrink-0 ${
                                  isOverQuote
                                    ? 'text-rose-700 font-semibold'
                                    : isApproaching
                                      ? 'text-amber-700 font-semibold'
                                      : 'text-slate-600'
                                }`}
                              >
                                {formatElapsedMMSS(entry.addedAt, now)}
                              </span>
                            </div>

                            <div className="mt-0.5 text-xs text-slate-500 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                              <span className="tabular-nums">
                                {t.quotedMin(entry.quotedMin)}
                              </span>
                              {isOverQuote && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-medium text-rose-700">
                                    {t.overQuote}
                                  </span>
                                </>
                              )}
                              {metaParts.map((part, i) => (
                                <React.Fragment key={i}>
                                  <span aria-hidden="true">·</span>
                                  <span className="truncate max-w-[200px]">{part}</span>
                                </React.Fragment>
                              ))}
                            </div>

                            <div className="mt-2.5 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                {isAssigning ? (
                                  <button
                                    type="button"
                                    onClick={onCancelAssignmentMode}
                                    className="px-3 py-1 text-xs font-medium text-emerald-900 bg-emerald-100 border border-emerald-300 rounded-md hover:bg-emerald-200 transition-colors whitespace-nowrap cursor-pointer"
                                  >
                                    {t.cancelSelect}
                                  </button>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => onStartSeatMode(entry.id)}
                                      className="px-3 py-1 text-xs font-medium text-white bg-[#161D28] rounded-md hover:bg-[#232D3D] transition-colors whitespace-nowrap cursor-pointer"
                                    >
                                      {t.seatAction}
                                    </button>
                                    {bestTable && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onQuickSeat(entry.id, bestTable.id)
                                        }
                                        title={t.quickSeatTitle(
                                          bestTable.label,
                                          getZoneNameById(bestTable.zone, zones, t),
                                          bestTable.capacity
                                        )}
                                        className="px-2.5 py-1 text-xs font-medium font-mono text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 transition-colors whitespace-nowrap cursor-pointer tabular-nums"
                                      >
                                        {t.quickSeat(bestTable.label)}
                                      </button>
                                    )}
                                  </>
                                )}
                              </div>

                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => onToggleNotify(entry.id)}
                                  title={
                                    entry.notifiedAt
                                      ? t.clearPagedTitle
                                      : t.markPagedTitle
                                  }
                                  aria-label={`${
                                    entry.notifiedAt
                                      ? t.clearPagedTitle
                                      : t.markPagedTitle
                                  }: ${entry.guestName}`}
                                  className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                                    entry.notifiedAt
                                      ? 'text-indigo-700 bg-indigo-50 hover:bg-indigo-100'
                                      : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                                  }`}
                                >
                                  <Bell className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onEditEntry(entry)}
                                  title={t.editPartyTitle}
                                  aria-label={`${t.editPartyTitle}: ${entry.guestName}`}
                                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onRemoveEntry(entry.id)}
                                  title={t.removePartyTitle}
                                  aria-label={`${t.removePartyTitle}: ${entry.guestName}`}
                                  className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
