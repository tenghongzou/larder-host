import React, { useEffect, useState } from 'react';
import {
  canPlaceTable,
  formatClockTime,
  formatElapsedMinutes,
  formatElapsedMMSS,
} from '../data/initialData';
import { getZoneNameById, useI18n } from '../i18n';
import {
  BlockedCell,
  FloorFixture,
  FloorTable,
  FloorZone,
  TableShape,
  TableStatus,
  WaitlistEntry,
} from '../types';
import { CalendarCheck, RotateCw, Trash2, UserCheck, X } from 'lucide-react';

interface TableInspectorProps {
  table: FloorTable | null;
  zones: FloorZone[];
  allTables: FloorTable[];
  fixtures: FloorFixture[];
  blockedCells: BlockedCell[];
  waitlist: WaitlistEntry[];
  now: number;
  isEditMode: boolean;
  onClose: () => void;
  onSetStatus: (
    tableId: string,
    status: TableStatus,
    details?: {
      partyName: string;
      partySize: number;
      notes: string;
      reservedFor?: string;
    }
  ) => void;
  onCheckInReservedTable: (tableId: string) => void;
  onUpdateTableMeta: (tableId: string, patch: Partial<FloorTable>) => void;
  onSeatWaitlistAtTable: (waitlistId: string, tableId: string) => void;
  onDeleteTable: (tableId: string) => void;
}

export function TableInspector({
  table,
  zones,
  allTables,
  fixtures,
  blockedCells,
  waitlist,
  now,
  isEditMode,
  onClose,
  onSetStatus,
  onCheckInReservedTable,
  onUpdateTableMeta,
  onSeatWaitlistAtTable,
  onDeleteTable,
}: TableInspectorProps) {
  const { locale, t } = useI18n();
  const [walkInName, setWalkInName] = useState('');
  const [walkInSize, setWalkInSize] = useState(2);
  const [walkInNotes, setWalkInNotes] = useState('');
  const [reserveTime, setReserveTime] = useState('19:30');

  useEffect(() => {
    if (table) {
      setWalkInName(table.partyName || '');
      setWalkInSize(table.partySize > 0 ? table.partySize : Math.min(table.capacity, 2));
      setWalkInNotes(table.notes || '');
      setReserveTime(table.reservedFor || '19:30');
    }
  }, [table?.id, table?.status]);

  if (!table) return null;

  const matchingWaitlist = waitlist
    .filter((w) => w.partySize <= table.capacity)
    .sort((a, b) => {
      const diffA = table.capacity - a.partySize;
      const diffB = table.capacity - b.partySize;
      if (diffA !== diffB) return diffA - diffB;
      return a.addedAt - b.addedAt;
    })
    .slice(0, 2);

  const canRotate =
    table.colSpan !== table.rowSpan &&
    canPlaceTable(
      table.zone,
      table.col,
      table.row,
      table.rowSpan,
      table.colSpan,
      allTables,
      blockedCells,
      table.id,
      fixtures
    );

  const handleSeatDirect = (e: React.FormEvent) => {
    e.preventDefault();
    onSetStatus(table.id, 'seated', {
      partyName: walkInName.trim() || t.defaultWalkInName,
      partySize: Math.max(1, Math.min(table.capacity + 2, walkInSize)),
      notes: walkInNotes.trim(),
    });
  };

  const handleReserveDirect = () => {
    onSetStatus(table.id, 'reserved', {
      partyName: walkInName.trim() || t.defaultReservedName,
      partySize: Math.max(1, Math.min(table.capacity + 2, walkInSize)),
      notes: walkInNotes.trim(),
      reservedFor: reserveTime || '19:30',
    });
  };

  if (isEditMode) {
    return (
      <div className="pointer-events-none absolute inset-x-4 bottom-4 z-30 flex justify-center">
        <div className="pointer-events-auto w-full max-w-[960px] bg-white/98 backdrop-blur-sm border border-[#CFD6E0] rounded-xl shadow-[0_14px_34px_-10px_rgba(15,23,42,0.22)] px-5 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="edit-table-label"
                  className="text-xs font-medium text-slate-500"
                >
                  {t.tableField}
                </label>
                <input
                  id="edit-table-label"
                  type="text"
                  maxLength={6}
                  value={table.label}
                  onChange={(e) =>
                    onUpdateTableMeta(table.id, { label: e.target.value.toUpperCase() })
                  }
                  className="w-20 px-2.5 py-1.5 text-sm font-mono font-semibold border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#161D28]"
                />
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="edit-table-cap"
                  className="text-xs font-medium text-slate-500"
                >
                  {t.seatsField}
                </label>
                <select
                  id="edit-table-cap"
                  value={table.capacity}
                  onChange={(e) =>
                    onUpdateTableMeta(table.id, { capacity: Number(e.target.value) })
                  }
                  className="px-2.5 py-1.5 text-sm tabular-nums border border-slate-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#161D28]"
                >
                  {[2, 3, 4, 5, 6, 8, 10, 12].map((n) => (
                    <option key={n} value={n}>
                      {t.seatsOption(n)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="edit-table-shape"
                  className="text-xs font-medium text-slate-500"
                >
                  {t.styleField}
                </label>
                <select
                  id="edit-table-shape"
                  value={table.shape}
                  onChange={(e) =>
                    onUpdateTableMeta(table.id, { shape: e.target.value as TableShape })
                  }
                  className="px-2.5 py-1.5 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#161D28]"
                >
                  <option value="round">{t.shapes.round}</option>
                  <option value="square">{t.shapes.square}</option>
                  <option value="rect">{t.shapes.rect}</option>
                  <option value="booth">{t.shapes.booth}</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="edit-table-turn"
                  className="text-xs font-medium text-slate-500"
                >
                  {t.turnTargetField}
                </label>
                <select
                  id="edit-table-turn"
                  value={table.targetTurnMin}
                  onChange={(e) =>
                    onUpdateTableMeta(table.id, { targetTurnMin: Number(e.target.value) })
                  }
                  className="px-2.5 py-1.5 text-sm tabular-nums border border-slate-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#161D28]"
                >
                  {[45, 50, 60, 75, 90, 105, 120].map((m) => (
                    <option key={m} value={m}>
                      {t.minutesUnit(m)}
                    </option>
                  ))}
                </select>
              </div>

              {table.colSpan !== table.rowSpan && (
                <button
                  type="button"
                  disabled={!canRotate}
                  onClick={() =>
                    onUpdateTableMeta(table.id, {
                      colSpan: table.rowSpan,
                      rowSpan: table.colSpan,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-md text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                >
                  <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.rotate}
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onDeleteTable(table.id)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-700 border border-rose-200 rounded-md hover:bg-rose-50 cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                {t.removeTable}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.closeTableEditorAria}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const elapsedMin =
    table.status === 'seated' ? formatElapsedMinutes(table.seatedAt, now) : 0;

  return (
    <div className="pointer-events-none absolute inset-x-4 bottom-4 z-30 flex justify-center">
      <div className="pointer-events-auto w-full max-w-[960px] bg-white/98 backdrop-blur-sm border border-[#CFD6E0] rounded-xl shadow-[0_14px_34px_-10px_rgba(15,23,42,0.22)] px-5 py-3.5">
        {/* Top Row: Table Identity, State Switcher, Close */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-3 min-w-0">
            <h3 className="text-base font-bold font-mono text-[#161D28] tabular-nums">
              {table.label}
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 whitespace-nowrap">
              <span>{getZoneNameById(table.zone, zones, t)}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{t.seatsOption(table.capacity)}</span>
              {table.status === 'open' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-emerald-700">{t.statusOpen}</span>
                </>
              )}
              {table.status === 'reserved' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono font-semibold text-indigo-700 tabular-nums">
                    {t.reservedForTime(table.reservedFor || '19:30')}
                  </span>
                </>
              )}
              {table.status === 'seated' && table.seatedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {t.seatedAt(formatClockTime(table.seatedAt, locale))}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      elapsedMin >= table.targetTurnMin + 15
                        ? 'text-rose-700'
                        : elapsedMin >= table.targetTurnMin
                          ? 'text-amber-700'
                          : 'text-[#161D28]'
                    }`}
                  >
                    {t.elapsedSuffix(formatElapsedMMSS(table.seatedAt, now))}
                  </span>
                </>
              )}
              {table.status === 'clearing' && table.clearingAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono font-semibold text-amber-700 tabular-nums">
                    {t.clearingElapsed(formatElapsedMMSS(table.clearingAt, now))}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Segmented 4-State Table Toggle */}
            <div
              role="group"
              aria-label={t.tableStatusAria}
              className="inline-flex items-center p-0.5 bg-[#EEF1F5] rounded-lg"
            >
              {(['open', 'reserved', 'seated', 'clearing'] as TableStatus[]).map((st) => {
                const active = table.status === st;
                const label =
                  st === 'open'
                    ? t.statusOpen
                    : st === 'reserved'
                      ? t.statusReserved
                      : st === 'seated'
                        ? t.statusSeated
                        : t.statusClearing;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      if (st === table.status) return;
                      if (st === 'seated') {
                        if (table.status === 'reserved') {
                          onCheckInReservedTable(table.id);
                        } else {
                          onSetStatus(table.id, 'seated', {
                            partyName: walkInName.trim() || t.defaultWalkInName,
                            partySize: walkInSize || Math.min(table.capacity, 2),
                            notes: walkInNotes.trim(),
                          });
                        }
                      } else if (st === 'reserved') {
                        onSetStatus(table.id, 'reserved', {
                          partyName: walkInName.trim() || t.defaultReservedName,
                          partySize: walkInSize || Math.min(table.capacity, 2),
                          notes: walkInNotes.trim(),
                          reservedFor: reserveTime || '19:30',
                        });
                      } else {
                        onSetStatus(table.id, st);
                      }
                    }}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-all whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-white text-[#161D28] shadow-xs'
                        : 'text-slate-600 hover:text-[#161D28]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t.closeInspectorAria}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Contextual Action Strip */}
        <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          {table.status === 'open' && (
            <>
              <form
                onSubmit={handleSeatDirect}
                className="flex flex-wrap items-center gap-2"
              >
                <input
                  type="text"
                  placeholder={t.walkInNamePlaceholder}
                  value={walkInName}
                  onChange={(e) => setWalkInName(e.target.value)}
                  className="w-40 px-2.5 py-1.5 text-xs border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#161D28]"
                />
                <select
                  aria-label={t.partySizeAria}
                  value={walkInSize}
                  onChange={(e) => setWalkInSize(Number(e.target.value))}
                  className="px-2 py-1.5 text-xs tabular-nums border border-slate-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#161D28]"
                >
                  {Array.from({ length: table.capacity + 2 }).map((_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {t.guestUnit(i + 1)}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#161D28] rounded-md hover:bg-[#232D3D] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {t.seatWalkIn}
                </button>
                <button
                  type="button"
                  onClick={handleReserveDirect}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-indigo-800 bg-indigo-50 border border-indigo-200 rounded-md hover:bg-indigo-100 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <CalendarCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.holdTableQuick}
                </button>
              </form>

              {matchingWaitlist.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-slate-500">{t.fromWaitlist}</span>
                  {matchingWaitlist.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => onSeatWaitlistAtTable(entry.id, table.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {entry.guestName} ({entry.partySize})
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {table.status === 'reserved' && (
            <>
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500">{t.partyField}</span>
                  <input
                    type="text"
                    aria-label={t.guestNameLabel}
                    value={table.partyName}
                    onChange={(e) =>
                      onUpdateTableMeta(table.id, { partyName: e.target.value })
                    }
                    className="w-32 px-2 py-1 text-xs font-medium text-slate-900 border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-[#161D28]"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500">{t.reserveTimeField}</span>
                  <input
                    type="time"
                    aria-label={t.reservationTimeLabel}
                    value={table.reservedFor || '19:30'}
                    onChange={(e) =>
                      onUpdateTableMeta(table.id, { reservedFor: e.target.value })
                    }
                    className="px-2 py-1 text-xs font-mono tabular-nums border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-[#161D28]"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500">{t.coversField}</span>
                  <select
                    aria-label={t.partySizeAria}
                    value={table.partySize}
                    onChange={(e) =>
                      onUpdateTableMeta(table.id, { partySize: Number(e.target.value) })
                    }
                    className="px-2 py-1 text-xs tabular-nums border border-slate-200 rounded bg-white focus:outline-none focus:ring-2 focus:ring-[#161D28]"
                  >
                    {Array.from({ length: Math.max(table.capacity + 2, table.partySize) }).map(
                      (_, i) => (
                        <option key={i + 1} value={i + 1}>
                          {i + 1}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500">{t.notesField}</span>
                  <input
                    type="text"
                    aria-label={t.seatingNotesLabel}
                    placeholder={t.addNotePlaceholder}
                    value={table.notes}
                    onChange={(e) =>
                      onUpdateTableMeta(table.id, { notes: e.target.value })
                    }
                    className="w-40 px-2 py-1 text-xs text-slate-800 border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-[#161D28]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onCheckInReservedTable(table.id)}
                  className="px-3.5 py-1.5 text-xs font-medium text-white bg-indigo-700 rounded-md hover:bg-indigo-800 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {t.checkInAndSeat}
                </button>
                <button
                  type="button"
                  onClick={() => onSetStatus(table.id, 'open')}
                  className="px-3.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {t.releaseReservation}
                </button>
              </div>
            </>
          )}

          {table.status === 'seated' && (
            <>
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500">{t.partyField}</span>
                  <input
                    type="text"
                    aria-label={t.guestNameLabel}
                    value={table.partyName}
                    onChange={(e) =>
                      onUpdateTableMeta(table.id, { partyName: e.target.value })
                    }
                    className="w-32 px-2 py-1 text-xs font-medium text-slate-900 border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-[#161D28]"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500">{t.coversField}</span>
                  <select
                    aria-label={t.partySizeAria}
                    value={table.partySize}
                    onChange={(e) =>
                      onUpdateTableMeta(table.id, { partySize: Number(e.target.value) })
                    }
                    className="px-2 py-1 text-xs tabular-nums border border-slate-200 rounded bg-white focus:outline-none focus:ring-2 focus:ring-[#161D28]"
                  >
                    {Array.from({ length: Math.max(table.capacity + 2, table.partySize) }).map(
                      (_, i) => (
                        <option key={i + 1} value={i + 1}>
                          {i + 1}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500">{t.notesField}</span>
                  <input
                    type="text"
                    aria-label={t.seatingNotesLabel}
                    placeholder={t.addNotePlaceholder}
                    value={table.notes}
                    onChange={(e) =>
                      onUpdateTableMeta(table.id, { notes: e.target.value })
                    }
                    className="w-44 px-2 py-1 text-xs text-slate-800 border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-[#161D28]"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSetStatus(table.id, 'clearing')}
                  className="px-3.5 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-md hover:bg-amber-100 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {t.markClearing}
                </button>
                <button
                  type="button"
                  onClick={() => onSetStatus(table.id, 'open')}
                  className="px-3.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {t.clearAndReopen}
                </button>
              </div>
            </>
          )}

          {table.status === 'clearing' && (
            <>
              <p className="text-xs text-slate-600">{t.clearingDescription}</p>
              <button
                type="button"
                onClick={() => onSetStatus(table.id, 'open')}
                className="px-4 py-1.5 text-xs font-medium text-white bg-emerald-700 rounded-md hover:bg-emerald-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                {t.markTableOpen}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
