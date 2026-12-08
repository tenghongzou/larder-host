import React, { useEffect, useMemo, useState } from 'react';
import {
  canPlaceTable,
  formatElapsedMinutes,
  formatElapsedMMSS,
  isCellOccupiedByFixtureOrTable,
} from '../data/initialData';
import {
  BlockedCell,
  EditorTool,
  FloorFixture,
  FloorTable,
  GRID_COLS,
  GRID_ROWS,
  ReservationEntry,
  TABLE_TEMPLATES,
  TableStatus,
  TableTemplate,
  WaitlistEntry,
  ZoneId,
} from '../types';
import { Ban, CalendarCheck, Check, GripVertical, X } from 'lucide-react';
import { getFixtureLabel, useI18n } from '../i18n';

interface FloorGridProps {
  zone: ZoneId;
  tables: FloorTable[];
  allTables: FloorTable[];
  fixtures: FloorFixture[];
  blockedCells: BlockedCell[];
  now: number;
  selectedTableId: string | null;
  statusFilter: TableStatus | 'all';
  isEditMode: boolean;
  editorTool: EditorTool;
  activeTemplate: TableTemplate;
  seatingWaitlistEntry: WaitlistEntry | null;
  assigningReservation: {
    entry: ReservationEntry;
    mode: 'hold' | 'checkin';
  } | null;
  onSelectEditorTool: (tool: EditorTool) => void;
  onSelectTemplate: (template: TableTemplate) => void;
  onSelectTable: (tableId: string | null) => void;
  onQuickCycleStatus: (tableId: string) => void;
  onPlaceTable: (col: number, row: number, template: TableTemplate) => void;
  onMoveTable: (tableId: string, col: number, row: number) => void;
  onSetBlockedCell: (col: number, row: number, blocked: boolean) => void;
  onClearZoneBlockedCells: () => void;
  onRemoveFixture: (fixtureId: string) => void;
  onSeatWaitlistAtTable: (waitlistId: string, tableId: string) => void;
  onAssignReservationToTable: (
    reservationId: string,
    tableId: string,
    mode: 'hold' | 'checkin'
  ) => void;
  onCancelAssignmentMode: () => void;
}

const COL_LABELS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];

function TableChairs({ table }: { table: FloorTable }) {
  const { shape, capacity, status } = table;
  const chairTone =
    status === 'seated'
      ? 'bg-slate-600/80'
      : status === 'reserved'
        ? 'bg-indigo-300/75'
        : status === 'clearing'
          ? 'bg-amber-400/65'
          : 'bg-slate-400/55';

  if (shape === 'booth') {
    return (
      <>
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -top-1.5 left-3 right-3 h-1.5 rounded-t ${chairTone}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -bottom-1.5 left-3 right-3 h-1.5 rounded-b ${chairTone}`}
        />
      </>
    );
  }

  if (shape === 'round') {
    return (
      <>
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -top-1.5 left-1/2 -translate-x-1/2 w-5 h-1 rounded-full ${chairTone}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-5 h-1 rounded-full ${chairTone}`}
        />
        {capacity >= 4 && (
          <>
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute -left-1.5 top-1/2 -translate-y-1/2 w-1 h-5 rounded-full ${chairTone}`}
            />
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute -right-1.5 top-1/2 -translate-y-1/2 w-1 h-5 rounded-full ${chairTone}`}
            />
          </>
        )}
      </>
    );
  }

  const perSide = Math.max(1, Math.min(4, Math.floor(capacity / 2)));
  const topDots = Array.from({ length: perSide });

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-1.5 left-2 right-2 flex justify-around"
      >
        {topDots.map((_, i) => (
          <span key={`t-${i}`} className={`w-4 h-1 rounded-full ${chairTone}`} />
        ))}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-1.5 left-2 right-2 flex justify-around"
      >
        {topDots.map((_, i) => (
          <span key={`b-${i}`} className={`w-4 h-1 rounded-full ${chairTone}`} />
        ))}
      </div>
      {capacity >= 6 && (
        <>
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute -left-1.5 top-1/2 -translate-y-1/2 w-1 h-5 rounded-full ${chairTone}`}
          />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute -right-1.5 top-1/2 -translate-y-1/2 w-1 h-5 rounded-full ${chairTone}`}
          />
        </>
      )}
    </>
  );
}

export function FloorGrid({
  zone,
  tables,
  allTables,
  fixtures: allFixtures,
  blockedCells,
  now,
  selectedTableId,
  statusFilter,
  isEditMode,
  editorTool,
  activeTemplate,
  seatingWaitlistEntry,
  assigningReservation,
  onSelectEditorTool,
  onSelectTemplate,
  onSelectTable,
  onQuickCycleStatus,
  onPlaceTable,
  onMoveTable,
  onSetBlockedCell,
  onClearZoneBlockedCells,
  onRemoveFixture,
  onSeatWaitlistAtTable,
  onAssignReservationToTable,
  onCancelAssignmentMode,
}: FloorGridProps) {
  const { locale, t, translateSeededText } = useI18n();
  const [hoverCell, setHoverCell] = useState<{ col: number; row: number } | null>(null);
  const [draggingTableId, setDraggingTableId] = useState<string | null>(null);
  const [dragOverTableId, setDragOverTableId] = useState<string | null>(null);
  const [paintBlockedMode, setPaintBlockedMode] = useState<boolean | null>(null);

  // Stop click-and-drag painting of blocked zones when pointer releases anywhere
  useEffect(() => {
    if (paintBlockedMode === null) return;
    const stopPainting = () => setPaintBlockedMode(null);
    window.addEventListener('mouseup', stopPainting);
    window.addEventListener('blur', stopPainting);
    return () => {
      window.removeEventListener('mouseup', stopPainting);
      window.removeEventListener('blur', stopPainting);
    };
  }, [paintBlockedMode]);

  const fixtures = useMemo(
    () => allFixtures.filter((f) => f.zone === zone),
    [allFixtures, zone]
  );

  const zoneBlockedCells = useMemo(
    () => blockedCells.filter((b) => b.zone === zone),
    [blockedCells, zone]
  );

  const blockedLookup = useMemo(() => {
    const set = new Set<string>();
    for (const b of zoneBlockedCells) {
      set.add(`${b.col}-${b.row}`);
    }
    return set;
  }, [zoneBlockedCells]);

  const draggingTable = useMemo(
    () => tables.find((tb) => tb.id === draggingTableId) ?? null,
    [tables, draggingTableId]
  );

  const previewFootprint = useMemo(() => {
    if (!hoverCell) return null;
    if (draggingTable) {
      const valid = canPlaceTable(
        zone,
        hoverCell.col,
        hoverCell.row,
        draggingTable.colSpan,
        draggingTable.rowSpan,
        allTables,
        blockedCells,
        draggingTable.id,
        allFixtures
      );
      return {
        col: hoverCell.col,
        row: hoverCell.row,
        colSpan: draggingTable.colSpan,
        rowSpan: draggingTable.rowSpan,
        valid,
        isBlockedTool: false,
      };
    }
    if (isEditMode && editorTool === 'blocked') {
      const occupied = isCellOccupiedByFixtureOrTable(
        zone,
        hoverCell.col,
        hoverCell.row,
        allTables,
        allFixtures
      );
      return {
        col: hoverCell.col,
        row: hoverCell.row,
        colSpan: 1,
        rowSpan: 1,
        valid: !occupied,
        isBlockedTool: true,
      };
    }
    if (isEditMode && editorTool === 'table') {
      const valid = canPlaceTable(
        zone,
        hoverCell.col,
        hoverCell.row,
        activeTemplate.colSpan,
        activeTemplate.rowSpan,
        allTables,
        blockedCells,
        undefined,
        allFixtures
      );
      return {
        col: hoverCell.col,
        row: hoverCell.row,
        colSpan: activeTemplate.colSpan,
        rowSpan: activeTemplate.rowSpan,
        valid,
        isBlockedTool: false,
      };
    }
    return null;
  }, [
    hoverCell,
    draggingTable,
    isEditMode,
    editorTool,
    activeTemplate,
    zone,
    allTables,
    blockedCells,
    allFixtures,
  ]);

  const handleCellMouseDown = (
    e: React.MouseEvent,
    col: number,
    row: number
  ) => {
    if (!isEditMode || editorTool !== 'blocked' || e.button !== 0) return;
    e.preventDefault();
    if (isCellOccupiedByFixtureOrTable(zone, col, row, allTables, allFixtures)) return;
    const nextBlocked = !blockedLookup.has(`${col}-${row}`);
    setPaintBlockedMode(nextBlocked);
    onSetBlockedCell(col, row, nextBlocked);
  };

  const handleCellMouseEnter = (col: number, row: number) => {
    if (isEditMode) {
      setHoverCell({ col, row });
      if (
        editorTool === 'blocked' &&
        paintBlockedMode !== null &&
        !isCellOccupiedByFixtureOrTable(zone, col, row, allTables, allFixtures)
      ) {
        onSetBlockedCell(col, row, paintBlockedMode);
      }
    }
  };

  const handleCellClick = (col: number, row: number) => {
    if (isEditMode) {
      if (editorTool === 'blocked') {
        // Handled cleanly on mouseDown for click-and-drag painting
        return;
      }
      if (
        canPlaceTable(
          zone,
          col,
          row,
          activeTemplate.colSpan,
          activeTemplate.rowSpan,
          allTables,
          blockedCells,
          undefined,
          allFixtures
        )
      ) {
        onPlaceTable(col, row, activeTemplate);
      }
    } else {
      onSelectTable(null);
    }
  };

  const handleTableDragStart = (e: React.DragEvent, table: FloorTable) => {
    if (!isEditMode) {
      e.preventDefault();
      return;
    }
    setDraggingTableId(table.id);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('application/x-larder-table', table.id);
  };

  const handleCellDragOver = (e: React.DragEvent, col: number, row: number) => {
    if (!isEditMode || !draggingTableId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!hoverCell || hoverCell.col !== col || hoverCell.row !== row) {
      setHoverCell({ col, row });
    }
  };

  const handleCellDrop = (e: React.DragEvent, col: number, row: number) => {
    e.preventDefault();
    const movedId = e.dataTransfer.getData('application/x-larder-table') || draggingTableId;
    if (movedId) {
      const tb = tables.find((item) => item.id === movedId);
      if (
        tb &&
        canPlaceTable(
          zone,
          col,
          row,
          tb.colSpan,
          tb.rowSpan,
          allTables,
          blockedCells,
          tb.id,
          allFixtures
        )
      ) {
        onMoveTable(tb.id, col, row);
      }
    }
    setDraggingTableId(null);
    setHoverCell(null);
  };

  const handleTableDropGuest = (e: React.DragEvent, table: FloorTable) => {
    const waitlistId = e.dataTransfer.getData('application/x-larder-waitlist');
    if (waitlistId && table.status === 'open') {
      e.preventDefault();
      e.stopPropagation();
      onSeatWaitlistAtTable(waitlistId, table.id);
      setDragOverTableId(null);
      return;
    }

    const reservationId = e.dataTransfer.getData('application/x-larder-reservation');
    if (reservationId && table.status === 'open') {
      e.preventDefault();
      e.stopPropagation();
      onAssignReservationToTable(reservationId, table.id, 'hold');
      setDragOverTableId(null);
      return;
    }
    setDragOverTableId(null);
  };

  const handleTableDragOverGuest = (e: React.DragEvent, table: FloorTable) => {
    if (
      !isEditMode &&
      table.status === 'open' &&
      (e.dataTransfer.types.includes('application/x-larder-waitlist') ||
        e.dataTransfer.types.includes('application/x-larder-reservation'))
    ) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (dragOverTableId !== table.id) {
        setDragOverTableId(table.id);
      }
    }
  };

  const activeAssignPartySize = seatingWaitlistEntry
    ? seatingWaitlistEntry.partySize
    : assigningReservation
      ? assigningReservation.entry.partySize
      : null;

  const isReserveHoldMode = assigningReservation?.mode === 'hold';

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-[#EEF1F5]">
      {/* Contextual Mode Banner: Seat Assignment Mode */}
      {seatingWaitlistEntry && !isEditMode && (
        <div className="px-6 py-2.5 bg-[#0B3B2E] text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 text-sm min-w-0">
            <Check className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {t.seatBannerPrefix}{' '}
              <strong className="font-semibold">{seatingWaitlistEntry.guestName}</strong>{' '}
              <span className="text-emerald-200 tabular-nums">
                ({t.guestUnit(seatingWaitlistEntry.partySize)})
              </span>
            </span>
          </div>
          <button
            type="button"
            onClick={onCancelAssignmentMode}
            className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-emerald-100 hover:text-white border border-emerald-700 hover:border-emerald-400 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            {t.cancel}
          </button>
        </div>
      )}

      {/* Contextual Mode Banner: Reservation Hold / Check-In Assignment */}
      {assigningReservation && !isEditMode && (
        <div
          className={`px-6 py-2.5 text-white flex items-center justify-between gap-4 shrink-0 ${
            isReserveHoldMode ? 'bg-[#26235C]' : 'bg-[#0B3B2E]'
          }`}
        >
          <div className="flex items-center gap-3 text-sm min-w-0">
            <CalendarCheck
              className={`w-4 h-4 shrink-0 ${
                isReserveHoldMode ? 'text-indigo-300' : 'text-emerald-300'
              }`}
              aria-hidden="true"
            />
            <span className="truncate">
              {isReserveHoldMode ? t.reserveBannerPrefix : t.seatBannerPrefix}{' '}
              <strong className="font-semibold">
                {assigningReservation.entry.guestName}
              </strong>{' '}
              <span
                className={`tabular-nums ${
                  isReserveHoldMode ? 'text-indigo-200' : 'text-emerald-200'
                }`}
              >
                ({assigningReservation.entry.timeStr} ·{' '}
                {t.guestUnit(assigningReservation.entry.partySize)})
              </span>
            </span>
          </div>
          <button
            type="button"
            onClick={onCancelAssignmentMode}
            className={`inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
              isReserveHoldMode
                ? 'text-indigo-100 hover:text-white border-indigo-600 hover:border-indigo-400'
                : 'text-emerald-100 hover:text-white border-emerald-700 hover:border-emerald-400'
            }`}
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            {t.cancel}
          </button>
        </div>
      )}

      {/* Floor Editor Palette Bar */}
      {isEditMode && (
        <div className="px-6 py-2.5 bg-[#161D28] text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
            <span className="text-xs text-slate-300 whitespace-nowrap shrink-0 mr-1">
              {t.clickGridToPlace}
            </span>
            {TABLE_TEMPLATES.map((tpl) => {
              const active = editorTool === 'table' && activeTemplate.id === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    onSelectEditorTool('table');
                    onSelectTemplate(tpl);
                  }}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#161D28]'
                      : 'bg-slate-800/90 text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {t.templates[tpl.id] ?? tpl.name}
                </button>
              );
            })}

            <span aria-hidden="true" className="h-4 w-px bg-slate-700 mx-1 shrink-0" />

            <button
              type="button"
              onClick={() => onSelectEditorTool('blocked')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                editorTool === 'blocked'
                  ? 'bg-amber-400 text-[#161D28]'
                  : 'bg-slate-800/90 text-amber-200 hover:bg-slate-700'
              }`}
            >
              <Ban className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.blockedZoneTool}</span>
            </button>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {editorTool === 'blocked' && zoneBlockedCells.length > 0 && (
              <button
                type="button"
                onClick={onClearZoneBlockedCells}
                className="text-xs text-amber-300 hover:text-amber-200 underline underline-offset-2 whitespace-nowrap cursor-pointer"
              >
                {t.clearBlockedZones}
              </button>
            )}
            <span className="text-xs text-slate-400 whitespace-nowrap">
              {editorTool === 'blocked' ? t.blockedZoneHint : t.dragToReposition}
            </span>
          </div>
        </div>
      )}

      {/* Main Scrollable Architectural Grid Viewport */}
      <div className="flex-1 overflow-auto px-4 pt-4 pb-36 lg:px-6 lg:pt-5 lg:pb-36 flex justify-center">
        <div className="w-full max-w-[980px] min-w-[680px] my-auto">
          {isEditMode && (
            <div className="grid grid-cols-12 pl-6 mb-1 select-none">
              {COL_LABELS.map((lbl) => (
                <div
                  key={lbl}
                  className="text-center text-[11px] font-mono text-slate-400 tabular-nums"
                >
                  {lbl}
                </div>
              ))}
            </div>
          )}

          <div className="flex">
            {isEditMode && (
              <div className="w-6 grid grid-rows-8 mr-0.5 select-none">
                {Array.from({ length: GRID_ROWS }).map((_, r) => (
                  <div
                    key={r}
                    className="flex items-center justify-center text-[11px] font-mono text-slate-400 tabular-nums"
                  >
                    {r + 1}
                  </div>
                ))}
              </div>
            )}

            {/* 12x8 Floor Canvas */}
            <div
              className="relative flex-1 floor-sheet-dots border border-[#DCE1E8] rounded-2xl overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.05)]"
              style={{ aspectRatio: '12 / 8' }}
              onMouseLeave={() => {
                if (!draggingTableId) setHoverCell(null);
              }}
            >
              {/* Underlying 12x8 Interactive Grid Cells */}
              <div
                className="grid w-full h-full"
                style={{
                  gridTemplateColumns: `repeat(${GRID_COLS}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${GRID_ROWS}, minmax(0, 1fr))`,
                }}
              >
                {Array.from({ length: GRID_ROWS * GRID_COLS }).map((_, idx) => {
                  const col = idx % GRID_COLS;
                  const row = Math.floor(idx / GRID_COLS);
                  const isBlocked = blockedLookup.has(`${col}-${row}`);
                  return (
                    <div
                      key={`${col}-${row}`}
                      onMouseDown={(e) => handleCellMouseDown(e, col, row)}
                      onMouseEnter={() => handleCellMouseEnter(col, row)}
                      onClick={() => handleCellClick(col, row)}
                      onDragOver={(e) => handleCellDragOver(e, col, row)}
                      onDrop={(e) => handleCellDrop(e, col, row)}
                      className={`border-r border-b transition-colors ${
                        isEditMode
                          ? 'border-slate-200/75'
                          : 'border-slate-200/35'
                      } ${
                        isEditMode
                          ? editorTool === 'blocked'
                            ? 'cursor-pointer hover:bg-amber-50/50'
                            : 'cursor-crosshair hover:bg-slate-100/60'
                          : ''
                      } ${isBlocked ? 'bg-slate-100/40' : ''}`}
                    />
                  );
                })}
              </div>

              {/* Custom Blocked / No-Placement Zone Cells */}
              {zoneBlockedCells.map((blk) => (
                <div
                  key={blk.id}
                  onMouseDown={(e) => handleCellMouseDown(e, blk.col, blk.row)}
                  onMouseEnter={() => handleCellMouseEnter(blk.col, blk.row)}
                  className={`absolute p-1 z-10 ${
                    isEditMode && editorTool === 'blocked'
                      ? 'cursor-pointer'
                      : 'pointer-events-none'
                  }`}
                  style={{
                    left: `${(blk.col / GRID_COLS) * 100}%`,
                    top: `${(blk.row / GRID_ROWS) * 100}%`,
                    width: `${(1 / GRID_COLS) * 100}%`,
                    height: `${(1 / GRID_ROWS) * 100}%`,
                  }}
                >
                  <div
                    className={`w-full h-full rounded-md border flex flex-col items-center justify-center select-none blocked-zone-hatch ${
                      isEditMode && editorTool === 'blocked'
                        ? 'border-amber-400/90 hover:border-rose-500 text-slate-600'
                        : 'border-slate-300/80 text-slate-400'
                    }`}
                  >
                    <Ban
                      className={`w-3 h-3 ${
                        isEditMode ? 'opacity-80' : 'opacity-45'
                      }`}
                      aria-hidden="true"
                    />
                    {isEditMode && (
                      <span className="text-[9px] font-medium leading-none mt-0.5">
                        {t.blockedZoneCellLabel}
                      </span>
                    )}
                  </div>
                </div>
              ))}

              {/* Placement / Drag Footprint Preview */}
              {previewFootprint && (
                <div
                  className="pointer-events-none absolute p-1.5 z-15 transition-all duration-100"
                  style={{
                    left: `${(previewFootprint.col / GRID_COLS) * 100}%`,
                    top: `${(previewFootprint.row / GRID_ROWS) * 100}%`,
                    width: `${(previewFootprint.colSpan / GRID_COLS) * 100}%`,
                    height: `${(previewFootprint.rowSpan / GRID_ROWS) * 100}%`,
                  }}
                >
                  <div
                    className={`w-full h-full rounded-lg border-2 border-dashed flex items-center justify-center text-xs font-medium ${
                      previewFootprint.isBlockedTool
                        ? previewFootprint.valid
                          ? 'border-amber-500 bg-amber-50/75 text-amber-800'
                          : 'border-rose-400 bg-rose-50/70 text-rose-700'
                        : previewFootprint.valid
                          ? 'border-emerald-600 bg-emerald-50/70 text-emerald-800'
                          : 'border-rose-400 bg-rose-50/70 text-rose-700'
                    }`}
                  >
                    {previewFootprint.isBlockedTool
                      ? previewFootprint.valid
                        ? t.blockedZoneCellLabel
                        : t.footprintBlocked
                      : previewFootprint.valid
                        ? t.footprintPlace
                        : t.footprintBlocked}
                  </div>
                </div>
              )}

              {/* Architectural Room Fixtures */}
              {fixtures.map((fix) => (
                <div
                  key={fix.id}
                  className={`absolute p-1.5 z-10 ${
                    isEditMode ? 'pointer-events-auto' : 'pointer-events-none'
                  }`}
                  style={{
                    left: `${(fix.col / GRID_COLS) * 100}%`,
                    top: `${(fix.row / GRID_ROWS) * 100}%`,
                    width: `${(fix.colSpan / GRID_COLS) * 100}%`,
                    height: `${(fix.rowSpan / GRID_ROWS) * 100}%`,
                  }}
                >
                  <div
                    className={`relative w-full h-full rounded-md border flex items-center justify-center px-2 text-center select-none ${
                      fix.kind === 'bar-counter'
                        ? 'bg-[#EEF1F5] border-[#CFD6E0] text-slate-600'
                        : fix.kind === 'kitchen'
                          ? 'bg-[#F4F6F9] border-[#DCE1E8] text-slate-500'
                          : fix.kind === 'entry'
                            ? 'bg-[#F8FAFC] border-[#DCE1E8] text-slate-500'
                            : 'bg-[#F8FAFC]/80 border-dashed border-[#CFD6E0] text-slate-400'
                    }`}
                  >
                    <span className="text-[11px] font-medium tracking-tight truncate">
                      {getFixtureLabel(fix, locale, t)}
                    </span>
                    {isEditMode && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveFixture(fix.id);
                        }}
                        title={t.removeFixtureAria}
                        aria-label={`${t.removeFixtureAria}: ${getFixtureLabel(fix, locale, t)}`}
                        className="absolute top-1 right-1 p-0.5 rounded bg-white/90 text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200/80 transition-colors cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {/* Placed Dining Tables — Gestalt Figure-Ground System */}
              {tables.map((table) => {
                const isSelected = selectedTableId === table.id;
                const isFilteredOut =
                  statusFilter !== 'all' && table.status !== statusFilter;

                const elapsedMin =
                  table.status === 'seated'
                    ? formatElapsedMinutes(table.seatedAt, now)
                    : 0;
                const isOverdue =
                  table.status === 'seated' && elapsedMin >= table.targetTurnMin + 15;
                const isNearTurn =
                  table.status === 'seated' &&
                  !isOverdue &&
                  elapsedMin >= table.targetTurnMin;

                const inAssignmentMode =
                  !isEditMode &&
                  (Boolean(seatingWaitlistEntry) || Boolean(assigningReservation));

                const canAssignThisTable =
                  inAssignmentMode &&
                  table.status === 'open' &&
                  table.capacity >= (activeAssignPartySize ?? 0);

                const isTightOrExactFit =
                  canAssignThisTable &&
                  activeAssignPartySize !== null &&
                  table.capacity - activeAssignPartySize <= 2;

                const dimForAssignMode = inAssignmentMode && !canAssignThisTable;

                const isCompact = table.colSpan === 1 && table.rowSpan === 1;
                const isDragTarget = dragOverTableId === table.id;
                const isSeatedDark = table.status === 'seated';

                // Figure-ground surface styling:
                // Open = Crisp white hollow + Pine solid border
                // Reserved = Soft Indigo mist + Dashed Indigo border
                // Seated = Solid Obsidian mass + crisp light text (+ amber/crimson border on due/overdue)
                // Clearing = Warm Amber wash + solid Amber border
                let surfaceClasses =
                  'bg-white border-[1.5px] border-emerald-600/80 text-slate-900 hover:border-emerald-700 hover:bg-emerald-50/35 shadow-[0_1px_2px_rgba(15,23,42,0.04)]';
                let labelTextClass = 'text-slate-900';
                let capTextClass = 'text-slate-500';
                let guestTextClass = 'text-slate-800';
                let statusTextClass = 'text-emerald-700';
                let statusLabel = t.statusOpen;

                if (table.status === 'reserved') {
                  surfaceClasses =
                    'bg-[#F4F5FF] border-[1.5px] border-dashed border-indigo-500 text-indigo-950 hover:border-indigo-700 hover:bg-indigo-50/90';
                  labelTextClass = 'text-indigo-950';
                  capTextClass = 'text-indigo-600/85';
                  guestTextClass = 'text-indigo-900';
                  statusTextClass = 'text-indigo-700';
                  statusLabel = t.statusReserved;
                } else if (table.status === 'seated') {
                  surfaceClasses = isOverdue
                    ? 'bg-[#18202C] border-2 border-rose-400 text-white hover:bg-[#222D3D] shadow-[0_4px_12px_-3px_rgba(225,29,72,0.35)]'
                    : isNearTurn
                      ? 'bg-[#18202C] border-2 border-amber-400 text-white hover:bg-[#222D3D] shadow-[0_4px_10px_-3px_rgba(15,23,42,0.3)]'
                      : 'bg-[#18202C] border-[1.5px] border-[#18202C] text-white hover:bg-[#222D3D] shadow-[0_4px_10px_-3px_rgba(15,23,42,0.26)]';
                  labelTextClass = 'text-white';
                  capTextClass = 'text-slate-300';
                  guestTextClass = 'text-slate-100';
                  statusTextClass = isOverdue
                    ? 'text-rose-300'
                    : isNearTurn
                      ? 'text-amber-300'
                      : 'text-sky-300';
                  statusLabel = isOverdue
                    ? t.statusOverdue
                    : isNearTurn
                      ? t.statusCheckDue
                      : t.statusSeated;
                } else if (table.status === 'clearing') {
                  surfaceClasses =
                    'bg-[#FEF8EC] border-[1.5px] border-amber-400 text-amber-950 hover:border-amber-500 hover:bg-amber-50';
                  labelTextClass = 'text-amber-950';
                  capTextClass = 'text-amber-700/80';
                  guestTextClass = 'text-amber-900';
                  statusTextClass = 'text-amber-800';
                  statusLabel = t.statusClearing;
                }

                const shapeClass =
                  table.shape === 'round'
                    ? 'rounded-full'
                    : table.shape === 'booth'
                      ? 'rounded-lg'
                      : 'rounded-md';

                // Rich native tooltip for quick glance (especially helpful on compact 1x1 tables)
                const tooltipParts = [
                  `${table.label} (${t.seatsOption(table.capacity)})`,
                  statusLabel,
                ];
                if (table.partyName) {
                  tooltipParts.push(
                    `${table.partyName} · ${t.guestUnit(table.partySize)}`
                  );
                }
                if (table.status === 'reserved' && table.reservedFor) {
                  tooltipParts.push(t.reservedForTime(table.reservedFor));
                } else if (table.status === 'seated' && table.seatedAt) {
                  tooltipParts.push(
                    t.elapsedSuffix(formatElapsedMMSS(table.seatedAt, now))
                  );
                } else if (table.status === 'clearing' && table.clearingAt) {
                  tooltipParts.push(
                    t.clearingElapsed(formatElapsedMMSS(table.clearingAt, now))
                  );
                }
                if (table.notes) {
                  tooltipParts.push(translateSeededText(table.notes));
                }

                return (
                  <div
                    key={table.id}
                    className={`absolute z-20 ${isCompact ? 'p-1' : 'p-1.5'}`}
                    style={{
                      left: `${(table.col / GRID_COLS) * 100}%`,
                      top: `${(table.row / GRID_ROWS) * 100}%`,
                      width: `${(table.colSpan / GRID_COLS) * 100}%`,
                      height: `${(table.rowSpan / GRID_ROWS) * 100}%`,
                    }}
                  >
                    <button
                      type="button"
                      title={tooltipParts.join(' · ')}
                      draggable={isEditMode}
                      onDragStart={(e) => handleTableDragStart(e, table)}
                      onDragEnd={() => {
                        setDraggingTableId(null);
                        setHoverCell(null);
                      }}
                      onDragOver={(e) => handleTableDragOverGuest(e, table)}
                      onDragLeave={() => {
                        if (dragOverTableId === table.id) setDragOverTableId(null);
                      }}
                      onDrop={(e) => handleTableDropGuest(e, table)}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (seatingWaitlistEntry && !isEditMode) {
                          if (table.status === 'open') {
                            onSeatWaitlistAtTable(seatingWaitlistEntry.id, table.id);
                          }
                          return;
                        }
                        if (assigningReservation && !isEditMode) {
                          if (table.status === 'open') {
                            onAssignReservationToTable(
                              assigningReservation.entry.id,
                              table.id,
                              assigningReservation.mode
                            );
                          }
                          return;
                        }
                        onSelectTable(table.id);
                      }}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        if (!isEditMode && !inAssignmentMode) {
                          onQuickCycleStatus(table.id);
                        }
                      }}
                      aria-label={t.tableAria(
                        table.label,
                        table.capacity,
                        statusLabel,
                        table.partyName
                      )}
                      className={`relative w-full h-full transition-all duration-150 flex flex-col items-center justify-center text-center select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#161D28] focus-visible:ring-offset-2 ${shapeClass} ${surfaceClasses} ${
                        isEditMode ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                      } ${
                        isSelected
                          ? 'ring-2 ring-[#161D28] ring-offset-2 shadow-md'
                          : ''
                      } ${
                        canAssignThisTable
                          ? isReserveHoldMode
                            ? isTightOrExactFit
                              ? 'ring-2 ring-indigo-600 ring-offset-2 shadow-sm bg-indigo-50/40'
                              : 'ring-1 ring-indigo-500 ring-offset-1'
                            : isTightOrExactFit
                              ? 'ring-2 ring-emerald-600 ring-offset-2 shadow-sm bg-emerald-50/45'
                              : 'ring-1 ring-emerald-500 ring-offset-1'
                          : ''
                      } ${
                        isDragTarget
                          ? 'ring-2 ring-emerald-600 ring-offset-2 scale-[1.03]'
                          : ''
                      } ${
                        isFilteredOut || dimForAssignMode ? 'opacity-25' : 'opacity-100'
                      } ${draggingTableId === table.id ? 'opacity-40' : ''}`}
                    >
                      <TableChairs table={table} />

                      {isEditMode && (
                        <GripVertical
                          className={`w-3 h-3 absolute top-1 right-1 pointer-events-none ${
                            isSeatedDark ? 'text-slate-400' : 'text-slate-400'
                          }`}
                          aria-hidden="true"
                        />
                      )}

                      {/* Table Identifier & Capacity */}
                      <div className="flex items-baseline gap-1 px-1 max-w-full">
                        <span
                          className={`font-mono font-semibold tabular-nums ${labelTextClass} ${
                            isCompact ? 'text-xs' : 'text-sm'
                          }`}
                        >
                          {table.label}
                        </span>
                        <span className={`text-[11px] tabular-nums ${capTextClass}`}>
                          {(table.status === 'seated' || table.status === 'reserved') &&
                          table.partySize > 0
                            ? `${table.partySize}/${table.capacity}`
                            : t.seatShort(table.capacity)}
                        </span>
                      </div>

                      {/* Guest Name (seated or reserved on non-compact tables) */}
                      {(table.status === 'seated' || table.status === 'reserved') &&
                        !isCompact &&
                        table.partyName && (
                          <div
                            className={`text-xs font-medium truncate max-w-[90%] leading-tight mt-0.5 ${guestTextClass}`}
                          >
                            {table.partyName}
                          </div>
                        )}

                      {/* Status Text & Live Elapsed Timer or Reservation Time */}
                      <div
                        className={`flex items-center justify-center gap-1 max-w-[92%] leading-tight ${
                          isCompact ? 'mt-0.5' : 'mt-1'
                        }`}
                      >
                        {canAssignThisTable ? (
                          <span
                            className={`text-[11px] font-semibold truncate ${
                              isReserveHoldMode ? 'text-indigo-700' : 'text-emerald-700'
                            }`}
                          >
                            {isReserveHoldMode
                              ? t.holdHere
                              : isTightOrExactFit
                                ? t.bestFit
                                : t.seatHere}
                          </span>
                        ) : table.status === 'open' ? (
                          <span className={`text-[11px] font-medium ${statusTextClass}`}>
                            {t.statusOpen}
                          </span>
                        ) : table.status === 'reserved' ? (
                          <span
                            className={`font-mono font-medium tabular-nums truncate ${
                              isCompact ? 'text-[10px]' : 'text-xs'
                            } ${statusTextClass}`}
                          >
                            {isCompact
                              ? table.reservedFor || t.statusReserved
                              : `${t.statusReserved}${
                                  table.reservedFor ? ` · ${table.reservedFor}` : ''
                                }`}
                          </span>
                        ) : table.status === 'seated' ? (
                          <span
                            className={`font-mono font-medium tabular-nums ${
                              isCompact ? 'text-[10px]' : 'text-xs'
                            } ${statusTextClass}`}
                          >
                            {formatElapsedMMSS(table.seatedAt, now)}
                            {!isCompact && (isOverdue || isNearTurn) && (
                              <span className="font-sans font-semibold ml-1">
                                · {isOverdue ? t.shortOver : t.shortDue}
                              </span>
                            )}
                          </span>
                        ) : (
                          <span
                            className={`font-mono font-medium tabular-nums ${
                              isCompact ? 'text-[10px]' : 'text-xs'
                            } ${statusTextClass}`}
                          >
                            {isCompact
                              ? formatElapsedMMSS(table.clearingAt, now)
                              : `${t.statusClearing} · ${formatElapsedMMSS(
                                  table.clearingAt,
                                  now
                                )}`}
                          </span>
                        )}
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Subtle Floor Legend & Shortcut Hint */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 px-1">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-white border-[1.5px] border-emerald-600" />
                {t.legendOpen}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#F4F5FF] border border-dashed border-indigo-500" />
                {t.legendReserved}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#18202C] border border-[#18202C]" />
                {t.legendSeated}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#FEF8EC] border border-amber-400" />
                {t.legendClearingOrDue}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#18202C] border-2 border-rose-400" />
                {t.legendOverdue}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs blocked-zone-hatch border border-slate-300" />
                {t.legendBlocked}
              </span>
            </div>
            <span className="text-slate-500">
              {isEditMode ? t.hintEditMode : t.hintServiceMode}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
