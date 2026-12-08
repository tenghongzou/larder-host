import { useEffect, useMemo, useRef, useState } from 'react';
import { AddWalkInModal, GuestEntryKind } from './components/AddWalkInModal';
import { FloorGrid } from './components/FloorGrid';
import { ShiftLogView } from './components/ShiftLogView';
import { TableInspector } from './components/TableInspector';
import { TopBar } from './components/TopBar';
import { WaitlistPanel } from './components/WaitlistPanel';
import { ZoneManagerModal } from './components/ZoneManagerModal';
import {
  createInitialBlockedCells,
  createInitialFixtures,
  createInitialReservations,
  createInitialShiftLog,
  createInitialTables,
  createInitialWaitlist,
  createInitialZones,
  createPresetFixturesForZone,
  formatElapsedMinutes,
  getNextTableLabel,
} from './data/initialData';
import { getZoneDisplayName, getZoneNameById, useI18n } from './i18n';
import {
  BlockedCell,
  EditorTool,
  FixturePreset,
  FloorFixture,
  FloorTable,
  FloorZone,
  NavTab,
  ReservationEntry,
  ShiftLogEntry,
  TABLE_TEMPLATES,
  TableStatus,
  TableTemplate,
  WaitlistEntry,
  ZoneId,
} from './types';
import { Check, PencilRuler } from 'lucide-react';

const STORAGE_KEY = 'larder-host-state-v2';

interface PersistedState {
  zones: FloorZone[];
  fixtures: FloorFixture[];
  tables: FloorTable[];
  waitlist: WaitlistEntry[];
  reservations: ReservationEntry[];
  blockedCells: BlockedCell[];
  shiftLog: ShiftLogEntry[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (
        Array.isArray(parsed.tables) &&
        Array.isArray(parsed.waitlist) &&
        Array.isArray(parsed.reservations) &&
        Array.isArray(parsed.blockedCells) &&
        Array.isArray(parsed.shiftLog)
      ) {
        return {
          zones:
            Array.isArray(parsed.zones) && parsed.zones.length > 0
              ? parsed.zones
              : createInitialZones(),
          fixtures: Array.isArray(parsed.fixtures)
            ? parsed.fixtures
            : createInitialFixtures(),
          tables: parsed.tables,
          waitlist: parsed.waitlist,
          reservations: parsed.reservations,
          blockedCells: parsed.blockedCells,
          shiftLog: parsed.shiftLog,
        };
      }
    }
  } catch {
    // Fallback to fresh demo service state
  }
  const now = Date.now();
  return {
    zones: createInitialZones(),
    fixtures: createInitialFixtures(),
    tables: createInitialTables(now),
    waitlist: createInitialWaitlist(now),
    reservations: createInitialReservations(),
    blockedCells: createInitialBlockedCells(),
    shiftLog: createInitialShiftLog(now),
  };
}

export default function App() {
  const { t } = useI18n();
  const [initial] = useState<PersistedState>(() => loadInitialState());
  const [zones, setZones] = useState<FloorZone[]>(initial.zones);
  const [fixtures, setFixtures] = useState<FloorFixture[]>(initial.fixtures);
  const [tables, setTables] = useState<FloorTable[]>(initial.tables);
  const [waitlist, setWaitlist] = useState<WaitlistEntry[]>(initial.waitlist);
  const [reservations, setReservations] = useState<ReservationEntry[]>(
    initial.reservations
  );
  const [blockedCells, setBlockedCells] = useState<BlockedCell[]>(
    initial.blockedCells
  );
  const [shiftLog, setShiftLog] = useState<ShiftLogEntry[]>(initial.shiftLog);

  const [now, setNow] = useState<number>(() => Date.now());
  const [activeTab, setActiveTab] = useState<NavTab>(initial.zones[0]?.id ?? 'main');
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<TableStatus | 'all'>('all');
  const [isEditMode, setIsEditMode] = useState(false);
  const [editorTool, setEditorTool] = useState<EditorTool>('table');
  const [activeTemplate, setActiveTemplate] = useState<TableTemplate>(TABLE_TEMPLATES[1]);

  const [seatingWaitlistId, setSeatingWaitlistId] = useState<string | null>(null);
  const [assigningReservationState, setAssigningReservationState] = useState<{
    id: string;
    mode: 'hold' | 'checkin';
  } | null>(null);

  const [isGuestModalOpen, setIsGuestModalOpen] = useState(false);
  const [isZoneModalOpen, setIsZoneModalOpen] = useState(false);
  const [guestModalInitialKind, setGuestModalInitialKind] =
    useState<GuestEntryKind>('walkin');
  const [editingWaitlistEntry, setEditingWaitlistEntry] = useState<WaitlistEntry | null>(
    null
  );
  const [editingReservation, setEditingReservation] =
    useState<ReservationEntry | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2800);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Live 1-second clock tick for synchronized elapsed timers
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Persist operational state locally
  useEffect(() => {
    try {
      const payload: PersistedState = {
        zones,
        fixtures,
        tables,
        waitlist,
        reservations,
        blockedCells,
        shiftLog,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [zones, fixtures, tables, waitlist, reservations, blockedCells, shiftLog]);

  // Escape key exits assignment mode or closes modal/selection
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isZoneModalOpen) {
          setIsZoneModalOpen(false);
        } else if (isGuestModalOpen) {
          setIsGuestModalOpen(false);
          setEditingWaitlistEntry(null);
          setEditingReservation(null);
        } else if (seatingWaitlistId || assigningReservationState) {
          setSeatingWaitlistId(null);
          setAssigningReservationState(null);
        } else if (selectedTableId) {
          setSelectedTableId(null);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isZoneModalOpen,
    isGuestModalOpen,
    seatingWaitlistId,
    assigningReservationState,
    selectedTableId,
  ]);

  const currentZone: ZoneId =
    activeTab === 'log'
      ? zones[0]?.id ?? 'main'
      : zones.some((z) => z.id === activeTab)
        ? activeTab
        : zones[0]?.id ?? 'main';

  const zoneTables = useMemo(
    () => tables.filter((tb) => tb.zone === currentZone),
    [tables, currentZone]
  );

  const selectedTable = useMemo(
    () => tables.find((tb) => tb.id === selectedTableId) ?? null,
    [tables, selectedTableId]
  );

  const seatingWaitlistEntry = useMemo(
    () => waitlist.find((w) => w.id === seatingWaitlistId) ?? null,
    [waitlist, seatingWaitlistId]
  );

  const assigningReservation = useMemo(() => {
    if (!assigningReservationState) return null;
    const entry = reservations.find((r) => r.id === assigningReservationState.id);
    if (!entry) return null;
    return { entry, mode: assigningReservationState.mode };
  }, [reservations, assigningReservationState]);

  const zoneStats = useMemo(() => {
    let open = 0;
    let reserved = 0;
    let seated = 0;
    let clearing = 0;
    let seatedCovers = 0;
    let totalCapacity = 0;

    for (const tb of zoneTables) {
      totalCapacity += tb.capacity;
      if (tb.status === 'open') open += 1;
      else if (tb.status === 'reserved') reserved += 1;
      else if (tb.status === 'seated') {
        seated += 1;
        seatedCovers += tb.partySize;
      } else {
        clearing += 1;
      }
    }

    return { open, reserved, seated, clearing, seatedCovers, totalCapacity };
  }, [zoneTables]);

  const appendLog = (entry: Omit<ShiftLogEntry, 'id' | 'timestamp'>) => {
    const item: ShiftLogEntry = {
      ...entry,
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
    };
    setShiftLog((prev) => [item, ...prev].slice(0, 120));
  };

  const handleSelectTab = (tab: NavTab) => {
    setActiveTab(tab);
    setSelectedTableId(null);
    if (tab === 'log') {
      setIsEditMode(false);
      setSeatingWaitlistId(null);
      setAssigningReservationState(null);
    }
  };

  const focusZoneWithFit = (partySize: number, zonePref: ZoneId | 'any') => {
    const currentHasFit =
      activeTab !== 'log' &&
      tables.some(
        (tb) =>
          tb.zone === activeTab &&
          tb.status === 'open' &&
          tb.capacity >= partySize
      );

    if (!currentHasFit) {
      if (
        zonePref !== 'any' &&
        tables.some(
          (tb) =>
            tb.zone === zonePref &&
            tb.status === 'open' &&
            tb.capacity >= partySize
        )
      ) {
        setActiveTab(zonePref);
      } else {
        const anyFitTable = tables.find(
          (tb) => tb.status === 'open' && tb.capacity >= partySize
        );
        if (anyFitTable) {
          setActiveTab(anyFitTable.zone);
        } else if (activeTab === 'log') {
          setActiveTab(
            zonePref !== 'any' && zones.some((z) => z.id === zonePref)
              ? zonePref
              : zones[0]?.id ?? 'main'
          );
        }
      }
    }
  };

  const handleSetTableStatus = (
    tableId: string,
    nextStatus: TableStatus,
    details?: {
      partyName: string;
      partySize: number;
      notes: string;
      reservedFor?: string;
    }
  ) => {
    const currentNow = Date.now();
    const target = tables.find((tb) => tb.id === tableId);
    if (!target) return;

    // Unlink any reservation if releasing a reserved table to open/clearing
    if (
      target.status === 'reserved' &&
      target.reservationId &&
      nextStatus !== 'reserved'
    ) {
      setReservations((prev) =>
        prev.map((r) =>
          r.id === target.reservationId ? { ...r, assignedTableId: null } : r
        )
      );
    }

    // Record completed dining turn when transitioning away from seated
    if (target.status === 'seated' && nextStatus !== 'seated') {
      const durationMin = formatElapsedMinutes(target.seatedAt, currentNow);
      appendLog({
        type: 'cleared',
        guestName: target.partyName || t.defaultWalkInName,
        partySize: target.partySize || 1,
        tableLabel: target.label,
        zone: target.zone,
        durationMin,
        detail:
          nextStatus === 'clearing'
            ? t.logDetailMovedClearing
            : t.logDetailTurnReopened,
      });
    }

    let createdReservationId: string | null = null;

    // Record walk-in seating when moving directly to seated
    if (target.status !== 'seated' && nextStatus === 'seated') {
      const guestName = details?.partyName || t.defaultWalkInName;
      appendLog({
        type: 'seated',
        guestName,
        partySize: details?.partySize || Math.min(target.capacity, 2),
        tableLabel: target.label,
        zone: target.zone,
        detail: t.logDetailDirectWalkIn,
      });
      showToast(
        t.toastSeated(guestName, target.label, getZoneNameById(target.zone, zones, t))
      );
    } else if (target.status !== 'reserved' && nextStatus === 'reserved') {
      // Record table hold when moving directly to reserved AND sync with unified bookings board
      const timeStr = details?.reservedFor || '19:30';
      const guestName = details?.partyName || t.defaultReservedName;
      const partySize = details?.partySize || Math.min(target.capacity, 2);
      const notes = details?.notes || '';
      createdReservationId = `res-${currentNow}-${Math.random().toString(36).slice(2, 6)}`;
      setReservations((prev) => [
        ...prev,
        {
          id: createdReservationId as string,
          guestName,
          partySize,
          phone: '',
          timeStr,
          zonePref: target.zone,
          assignedTableId: target.id,
          notes,
        },
      ]);
      appendLog({
        type: 'reserved',
        guestName,
        partySize,
        tableLabel: target.label,
        zone: target.zone,
        detail: t.logDetailReservedTable(timeStr),
      });
      showToast(t.toastReserved(guestName, target.label, timeStr));
    } else if (target.status !== 'clearing' && nextStatus === 'clearing') {
      showToast(t.toastMarkedClearing(target.label));
    } else if (target.status !== 'open' && nextStatus === 'open') {
      showToast(t.toastMarkedOpen(target.label));
    }

    setTables((prev) =>
      prev.map((tb) => {
        if (tb.id !== tableId) return tb;
        if (nextStatus === 'open') {
          return {
            ...tb,
            status: 'open',
            seatedAt: null,
            clearingAt: null,
            reservedFor: undefined,
            reservationId: null,
            partyName: '',
            partySize: 0,
            notes: '',
          };
        }
        if (nextStatus === 'clearing') {
          return {
            ...tb,
            status: 'clearing',
            seatedAt: null,
            clearingAt: currentNow,
            reservedFor: undefined,
            reservationId: null,
            partyName: '',
            partySize: 0,
            notes: '',
          };
        }
        if (nextStatus === 'reserved') {
          return {
            ...tb,
            status: 'reserved',
            seatedAt: null,
            clearingAt: null,
            reservedFor: details?.reservedFor ?? tb.reservedFor ?? '19:30',
            reservationId: createdReservationId ?? tb.reservationId ?? null,
            partyName: details?.partyName ?? (tb.partyName || t.defaultReservedName),
            partySize:
              details?.partySize ?? (tb.partySize || Math.min(tb.capacity, 2)),
            notes: details?.notes ?? tb.notes,
          };
        }
        return {
          ...tb,
          status: 'seated',
          seatedAt: tb.status === 'seated' && tb.seatedAt ? tb.seatedAt : currentNow,
          clearingAt: null,
          reservedFor: undefined,
          reservationId: null,
          partyName: details?.partyName ?? (tb.partyName || t.defaultWalkInName),
          partySize:
            details?.partySize ?? (tb.partySize || Math.min(tb.capacity, 2)),
          notes: details?.notes ?? tb.notes,
        };
      })
    );
  };

  const handleCheckInReservedTable = (tableId: string) => {
    const target = tables.find((tb) => tb.id === tableId);
    if (!target || target.status !== 'reserved') return;

    const currentNow = Date.now();
    const resId = target.reservationId;
    const resTime = target.reservedFor || '19:30';

    setTables((prev) =>
      prev.map((tb) =>
        tb.id === tableId
          ? {
              ...tb,
              status: 'seated',
              seatedAt: currentNow,
              clearingAt: null,
              reservedFor: undefined,
              reservationId: null,
            }
          : tb
      )
    );

    if (resId) {
      setReservations((prev) => prev.filter((r) => r.id !== resId));
    }

    const guestName = target.partyName || t.defaultReservedName;
    appendLog({
      type: 'seated',
      guestName,
      partySize: target.partySize || Math.min(target.capacity, 2),
      tableLabel: target.label,
      zone: target.zone,
      detail: t.logDetailReservationCheckedIn(resTime),
    });
    showToast(t.toastCheckedIn(guestName, target.label));
  };

  const handleQuickCycleStatus = (tableId: string) => {
    const tb = tables.find((item) => item.id === tableId);
    if (!tb) return;
    if (tb.status === 'reserved') {
      handleCheckInReservedTable(tableId);
      return;
    }
    const next: TableStatus =
      tb.status === 'open'
        ? 'seated'
        : tb.status === 'seated'
          ? 'clearing'
          : 'open';
    handleSetTableStatus(tableId, next, {
      partyName: t.defaultWalkInName,
      partySize: Math.min(tb.capacity, 2),
      notes: '',
    });
  };

  const handlePlaceTable = (col: number, row: number, template: TableTemplate) => {
    const label = getNextTableLabel(currentZone, tables, zones);
    const newTable: FloorTable = {
      id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label,
      zone: currentZone,
      col,
      row,
      colSpan: template.colSpan,
      rowSpan: template.rowSpan,
      capacity: template.capacity,
      shape: template.shape,
      status: 'open',
      seatedAt: null,
      clearingAt: null,
      partyName: '',
      partySize: 0,
      notes: '',
      targetTurnMin: template.targetTurnMin,
    };
    setTables((prev) => [...prev, newTable]);
    setSelectedTableId(newTable.id);
  };

  const handleMoveTable = (tableId: string, col: number, row: number) => {
    setTables((prev) =>
      prev.map((tb) => (tb.id === tableId ? { ...tb, col, row } : tb))
    );
  };

  const handleSetBlockedCell = (col: number, row: number, shouldBlock: boolean) => {
    setBlockedCells((prev) => {
      const exists = prev.find(
        (b) => b.zone === currentZone && b.col === col && b.row === row
      );
      if (shouldBlock) {
        if (exists) return prev;
        return [
          ...prev,
          {
            id: `blk-${currentZone}-${col}-${row}-${Date.now()}`,
            zone: currentZone,
            col,
            row,
          },
        ];
      }
      if (!exists) return prev;
      return prev.filter((b) => b.id !== exists.id);
    });
  };

  const handleClearZoneBlockedCells = () => {
    setBlockedCells((prev) => prev.filter((b) => b.zone !== currentZone));
  };

  const handleRemoveFixture = (fixtureId: string) => {
    setFixtures((prev) => prev.filter((f) => f.id !== fixtureId));
  };

  const handleUpdateZone = (
    zoneId: ZoneId,
    patch: Partial<Pick<FloorZone, 'name' | 'tablePrefix'>>
  ) => {
    setZones((prev) =>
      prev.map((z) => (z.id === zoneId ? { ...z, ...patch } : z))
    );
  };

  const handleReorderZone = (zoneId: ZoneId, direction: 'up' | 'down') => {
    setZones((prev) => {
      const idx = prev.findIndex((z) => z.id === zoneId);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
  };

  const handleMoveZone = (zoneId: ZoneId, toIndex: number) => {
    setZones((prev) => {
      const fromIndex = prev.findIndex((z) => z.id === zoneId);
      if (fromIndex === -1 || toIndex < 0 || toIndex >= prev.length || fromIndex === toIndex) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const handleAddZone = (data: {
    name: string;
    tablePrefix: string;
    fixturePreset: FixturePreset;
  }) => {
    const newId: ZoneId = `zone-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 5)}`;
    const newZone: FloorZone = {
      id: newId,
      name: data.name,
      tablePrefix: data.tablePrefix || 'A',
    };
    const presetFixtures = createPresetFixturesForZone(newId, data.fixturePreset);
    setZones((prev) => [...prev, newZone]);
    if (presetFixtures.length > 0) {
      setFixtures((prev) => [...prev, ...presetFixtures]);
    }
    setActiveTab(newId);
    setSelectedTableId(null);
    setIsEditMode(true);
    setEditorTool('table');
    showToast(t.toastZoneAdded(data.name));
  };

  const handleDeleteZone = (zoneId: ZoneId) => {
    if (zones.length <= 1) return;
    const targetZone = zones.find((z) => z.id === zoneId);
    const remainingZones = zones.filter((z) => z.id !== zoneId);
    const removedTableIds = new Set(
      tables.filter((tb) => tb.zone === zoneId).map((tb) => tb.id)
    );

    setZones(remainingZones);
    setTables((prev) => prev.filter((tb) => tb.zone !== zoneId));
    setBlockedCells((prev) => prev.filter((b) => b.zone !== zoneId));
    setFixtures((prev) => prev.filter((f) => f.zone !== zoneId));
    setWaitlist((prev) =>
      prev.map((w) => (w.zonePref === zoneId ? { ...w, zonePref: 'any' } : w))
    );
    setReservations((prev) =>
      prev.map((r) => ({
        ...r,
        zonePref: r.zonePref === zoneId ? 'any' : r.zonePref,
        assignedTableId:
          r.assignedTableId && removedTableIds.has(r.assignedTableId)
            ? null
            : r.assignedTableId,
      }))
    );

    if (selectedTableId && removedTableIds.has(selectedTableId)) {
      setSelectedTableId(null);
    }
    if (activeTab === zoneId) {
      setActiveTab(remainingZones[0].id);
    }
    if (targetZone) {
      showToast(t.toastZoneRemoved(getZoneDisplayName(targetZone, t)));
    }
  };

  const handleUpdateTableMeta = (tableId: string, patch: Partial<FloorTable>) => {
    const current = tables.find((tb) => tb.id === tableId);
    setTables((prev) =>
      prev.map((tb) => (tb.id === tableId ? { ...tb, ...patch } : tb))
    );
    // Keep linked reservation in sync when editing a reserved table inline
    if (current?.status === 'reserved' && current.reservationId) {
      setReservations((prev) =>
        prev.map((r) =>
          r.id === current.reservationId
            ? {
                ...r,
                guestName: patch.partyName ?? r.guestName,
                partySize: patch.partySize ?? r.partySize,
                timeStr: patch.reservedFor ?? r.timeStr,
                notes: patch.notes ?? r.notes,
              }
            : r
        )
      );
    }
  };

  const handleDeleteTable = (tableId: string) => {
    const target = tables.find((tb) => tb.id === tableId);
    if (target?.reservationId) {
      setReservations((prev) =>
        prev.map((r) =>
          r.id === target.reservationId ? { ...r, assignedTableId: null } : r
        )
      );
    }
    setTables((prev) => prev.filter((tb) => tb.id !== tableId));
    if (selectedTableId === tableId) {
      setSelectedTableId(null);
    }
  };

  const handleStartSeatMode = (waitlistId: string) => {
    const entry = waitlist.find((w) => w.id === waitlistId);
    if (!entry) return;
    setIsEditMode(false);
    setAssigningReservationState(null);
    setSeatingWaitlistId(waitlistId);
    setSelectedTableId(null);
    focusZoneWithFit(entry.partySize, entry.zonePref);
  };

  const handleStartReservationAssign = (
    reservationId: string,
    mode: 'hold' | 'checkin'
  ) => {
    const entry = reservations.find((r) => r.id === reservationId);
    if (!entry) return;
    setIsEditMode(false);
    setSeatingWaitlistId(null);
    setAssigningReservationState({ id: reservationId, mode });
    setSelectedTableId(null);
    focusZoneWithFit(entry.partySize, entry.zonePref);
  };

  const handleSeatWaitlistAtTable = (waitlistId: string, tableId: string) => {
    const entry = waitlist.find((w) => w.id === waitlistId);
    const table = tables.find((tb) => tb.id === tableId);
    if (!entry || !table) return;

    const currentNow = Date.now();
    const waitedMin = formatElapsedMinutes(entry.addedAt, currentNow);

    setTables((prev) =>
      prev.map((tb) =>
        tb.id === tableId
          ? {
              ...tb,
              status: 'seated',
              seatedAt: currentNow,
              clearingAt: null,
              reservedFor: undefined,
              reservationId: null,
              partyName: entry.guestName,
              partySize: entry.partySize,
              notes: entry.notes,
            }
          : tb
      )
    );

    setWaitlist((prev) => prev.filter((w) => w.id !== waitlistId));
    setSeatingWaitlistId(null);
    setActiveTab(table.zone);
    setSelectedTableId(table.id);

    appendLog({
      type: 'seated',
      guestName: entry.guestName,
      partySize: entry.partySize,
      tableLabel: table.label,
      zone: table.zone,
      durationMin: waitedMin,
      detail: t.logDetailSeatedFromWaitlist(waitedMin),
    });
    showToast(
      t.toastSeated(entry.guestName, table.label, getZoneNameById(table.zone, zones, t))
    );
  };

  const handleAssignReservationToTable = (
    reservationId: string,
    tableId: string,
    mode: 'hold' | 'checkin'
  ) => {
    const res = reservations.find((r) => r.id === reservationId);
    const table = tables.find((tb) => tb.id === tableId);
    if (!res || !table) return;

    const currentNow = Date.now();
    const oldTableId = res.assignedTableId;

    if (mode === 'checkin') {
      setTables((prev) =>
        prev.map((tb) => {
          if (tb.id === tableId) {
            return {
              ...tb,
              status: 'seated',
              seatedAt: currentNow,
              clearingAt: null,
              reservedFor: undefined,
              reservationId: null,
              partyName: res.guestName,
              partySize: res.partySize,
              notes: res.notes,
            };
          }
          if (oldTableId && tb.id === oldTableId && tb.status === 'reserved') {
            return {
              ...tb,
              status: 'open',
              reservedFor: undefined,
              reservationId: null,
              partyName: '',
              partySize: 0,
              notes: '',
            };
          }
          return tb;
        })
      );
      setReservations((prev) => prev.filter((r) => r.id !== reservationId));
      setAssigningReservationState(null);
      setActiveTab(table.zone);
      setSelectedTableId(table.id);

      appendLog({
        type: 'seated',
        guestName: res.guestName,
        partySize: res.partySize,
        tableLabel: table.label,
        zone: table.zone,
        detail: t.logDetailReservationCheckedIn(res.timeStr),
      });
      showToast(t.toastCheckedIn(res.guestName, table.label));
      return;
    }

    // Hold mode: mark table reserved and link reservation
    setTables((prev) =>
      prev.map((tb) => {
        if (tb.id === tableId) {
          return {
            ...tb,
            status: 'reserved',
            seatedAt: null,
            clearingAt: null,
            reservedFor: res.timeStr,
            reservationId: res.id,
            partyName: res.guestName,
            partySize: res.partySize,
            notes: res.notes,
          };
        }
        if (
          oldTableId &&
          oldTableId !== tableId &&
          tb.id === oldTableId &&
          tb.status === 'reserved'
        ) {
          return {
            ...tb,
            status: 'open',
            reservedFor: undefined,
            reservationId: null,
            partyName: '',
            partySize: 0,
            notes: '',
          };
        }
        return tb;
      })
    );

    setReservations((prev) =>
      prev.map((r) =>
        r.id === reservationId ? { ...r, assignedTableId: tableId } : r
      )
    );
    setAssigningReservationState(null);
    setActiveTab(table.zone);
    setSelectedTableId(table.id);

    appendLog({
      type: 'reserved',
      guestName: res.guestName,
      partySize: res.partySize,
      tableLabel: table.label,
      zone: table.zone,
      detail: t.logDetailReservedTable(res.timeStr),
    });
    showToast(t.toastReserved(res.guestName, table.label, res.timeStr));
  };

  const handleCheckInReservation = (reservationId: string) => {
    const res = reservations.find((r) => r.id === reservationId);
    if (!res) return;
    if (res.assignedTableId) {
      handleAssignReservationToTable(reservationId, res.assignedTableId, 'checkin');
    } else {
      handleStartReservationAssign(reservationId, 'checkin');
    }
  };

  const handleSaveReservation = (data: {
    id?: string;
    guestName: string;
    partySize: number;
    phone: string;
    timeStr: string;
    zonePref: ZoneId | 'any';
    assignedTableId: string | null;
    notes: string;
  }) => {
    const resId =
      data.id ?? `res-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const prevEntry = data.id
      ? reservations.find((r) => r.id === data.id) ?? null
      : null;
    const prevTableId = prevEntry?.assignedTableId ?? null;
    const nextTableId = data.assignedTableId;

    if (data.id) {
      setReservations((prev) =>
        prev.map((r) =>
          r.id === data.id
            ? {
                ...r,
                guestName: data.guestName,
                partySize: data.partySize,
                phone: data.phone,
                timeStr: data.timeStr,
                zonePref: data.zonePref,
                assignedTableId: nextTableId,
                notes: data.notes,
              }
            : r
        )
      );
    } else {
      const newRes: ReservationEntry = {
        id: resId,
        guestName: data.guestName,
        partySize: data.partySize,
        phone: data.phone,
        timeStr: data.timeStr,
        zonePref: data.zonePref,
        assignedTableId: nextTableId,
        notes: data.notes,
      };
      setReservations((prev) => [...prev, newRes]);
    }

    // Sync table hold state if table assignment changed or updated
    if (prevTableId || nextTableId) {
      setTables((prev) =>
        prev.map((tb) => {
          if (nextTableId && tb.id === nextTableId) {
            return {
              ...tb,
              status: 'reserved',
              seatedAt: null,
              clearingAt: null,
              reservedFor: data.timeStr,
              reservationId: resId,
              partyName: data.guestName,
              partySize: data.partySize,
              notes: data.notes,
            };
          }
          if (
            prevTableId &&
            prevTableId !== nextTableId &&
            tb.id === prevTableId &&
            tb.status === 'reserved'
          ) {
            return {
              ...tb,
              status: 'open',
              reservedFor: undefined,
              reservationId: null,
              partyName: '',
              partySize: 0,
              notes: '',
            };
          }
          return tb;
        })
      );

      if (nextTableId && nextTableId !== prevTableId) {
        const heldTable = tables.find((tb) => tb.id === nextTableId);
        appendLog({
          type: 'reserved',
          guestName: data.guestName,
          partySize: data.partySize,
          tableLabel: heldTable?.label,
          zone: heldTable?.zone,
          detail: t.logDetailReservedTable(data.timeStr),
        });
      }
    }

    setEditingReservation(null);
  };

  const handleCancelReservation = (reservationId: string) => {
    const res = reservations.find((r) => r.id === reservationId);
    if (!res) return;

    if (res.assignedTableId) {
      setTables((prev) =>
        prev.map((tb) =>
          tb.id === res.assignedTableId && tb.status === 'reserved'
            ? {
                ...tb,
                status: 'open',
                reservedFor: undefined,
                reservationId: null,
                partyName: '',
                partySize: 0,
                notes: '',
              }
            : tb
        )
      );
    }

    setReservations((prev) => prev.filter((r) => r.id !== reservationId));
    if (assigningReservationState?.id === reservationId) {
      setAssigningReservationState(null);
    }

    appendLog({
      type: 'removed',
      guestName: res.guestName,
      partySize: res.partySize,
      detail: t.logDetailReservationCancelled(res.timeStr),
    });
  };

  const handleSaveWalkIn = (data: {
    id?: string;
    guestName: string;
    partySize: number;
    phone: string;
    quotedMin: number;
    zonePref: ZoneId | 'any';
    notes: string;
  }) => {
    if (data.id) {
      setWaitlist((prev) =>
        prev.map((w) =>
          w.id === data.id
            ? {
                ...w,
                guestName: data.guestName,
                partySize: data.partySize,
                phone: data.phone,
                quotedMin: data.quotedMin,
                zonePref: data.zonePref,
                notes: data.notes,
              }
            : w
        )
      );
    } else {
      const newEntry: WaitlistEntry = {
        id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        guestName: data.guestName,
        partySize: data.partySize,
        phone: data.phone,
        addedAt: Date.now(),
        quotedMin: data.quotedMin,
        zonePref: data.zonePref,
        notes: data.notes,
        notifiedAt: null,
      };
      setWaitlist((prev) => [...prev, newEntry]);
    }
    setEditingWaitlistEntry(null);
  };

  const handleToggleNotify = (waitlistId: string) => {
    const currentNow = Date.now();
    setWaitlist((prev) =>
      prev.map((w) =>
        w.id === waitlistId
          ? { ...w, notifiedAt: w.notifiedAt ? null : currentNow }
          : w
      )
    );
  };

  const handleRemoveWaitlistEntry = (waitlistId: string) => {
    const entry = waitlist.find((w) => w.id === waitlistId);
    if (!entry) return;
    const waitedMin = formatElapsedMinutes(entry.addedAt, Date.now());
    setWaitlist((prev) => prev.filter((w) => w.id !== waitlistId));
    if (seatingWaitlistId === waitlistId) {
      setSeatingWaitlistId(null);
    }
    appendLog({
      type: 'removed',
      guestName: entry.guestName,
      partySize: entry.partySize,
      durationMin: waitedMin,
      detail: t.logDetailRemovedFromWaitlist(waitedMin),
    });
  };

  const handleResetDemoData = () => {
    const freshNow = Date.now();
    const freshZones = createInitialZones();
    setZones(freshZones);
    setFixtures(createInitialFixtures());
    setTables(createInitialTables(freshNow));
    setWaitlist(createInitialWaitlist(freshNow));
    setReservations(createInitialReservations());
    setBlockedCells(createInitialBlockedCells());
    setShiftLog(createInitialShiftLog(freshNow));
    setSelectedTableId(null);
    setSeatingWaitlistId(null);
    setAssigningReservationState(null);
    setIsEditMode(false);
    setEditorTool('table');
    setStatusFilter('all');
    setActiveTab(freshZones[0].id);
  };

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#EEF1F5] lg:overflow-hidden">
      <TopBar
        zones={zones}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onOpenZoneManager={() => setIsZoneModalOpen(true)}
        onOpenAddWalkIn={() => {
          setEditingWaitlistEntry(null);
          setEditingReservation(null);
          setGuestModalInitialKind('walkin');
          setIsGuestModalOpen(true);
        }}
      />

      {/* Main Split Operational Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {activeTab === 'log' ? (
          <ShiftLogView
            logs={shiftLog}
            zones={zones}
            tables={tables}
            waitlist={waitlist}
            onResetDemoData={handleResetDemoData}
          />
        ) : (
          <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
            {/* Workspace Sub-Toolbar */}
            <div className="px-6 py-3 bg-white border-b border-[#DCE1E8] flex flex-wrap items-center justify-between gap-4 shrink-0">
              {/* Left: Room Title & Clean Unboxed Live Metrics */}
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 min-w-0">
                <h1 className="text-base font-bold text-[#161D28] tracking-tight whitespace-nowrap">
                  {getZoneNameById(currentZone, zones, t)}
                </h1>
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500 tabular-nums">
                  <span className="text-emerald-700 font-medium">
                    {zoneStats.open} {t.statusOpen}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-indigo-700 font-medium">
                    {zoneStats.reserved} {t.statusReserved}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#161D28] font-semibold">
                    {zoneStats.seated} {t.statusSeated}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-700 font-medium">
                    {zoneStats.clearing} {t.statusClearing}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {t.coversSummary(zoneStats.seatedCovers, zoneStats.totalCapacity)}
                  </span>
                </div>
              </div>

              {/* Right: Status Filter Segmented Group + Floor Editor Toggle */}
              <div className="flex items-center gap-3 shrink-0">
                <div
                  role="group"
                  aria-label={t.filterTablesAria}
                  className="inline-flex items-center p-0.5 bg-[#EEF1F5] rounded-lg"
                >
                  {(
                    [
                      { id: 'all', label: t.filterAll },
                      { id: 'open', label: t.statusOpen },
                      { id: 'reserved', label: t.statusReserved },
                      { id: 'seated', label: t.statusSeated },
                      { id: 'clearing', label: t.statusClearing },
                    ] as const
                  ).map((item) => {
                    const active = statusFilter === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setStatusFilter(item.id)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-all whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-white text-[#161D28] shadow-xs'
                            : 'text-slate-600 hover:text-[#161D28]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIsEditMode((prev) => !prev);
                    setSeatingWaitlistId(null);
                    setAssigningReservationState(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                    isEditMode
                      ? 'bg-[#161D28] text-white border-[#161D28] hover:bg-[#232D3D]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {isEditMode ? (
                    <>
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.doneEditing}</span>
                    </>
                  ) : (
                    <>
                      <PencilRuler className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.editFloor}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Relative Floor Canvas Wrapper so Floating TableInspector Causes Zero Layout Shift */}
            <div className="relative flex-1 flex flex-col min-h-0 overflow-hidden">
              <FloorGrid
                zone={currentZone}
                tables={zoneTables}
                allTables={tables}
                fixtures={fixtures}
                blockedCells={blockedCells}
                now={now}
                selectedTableId={selectedTableId}
                statusFilter={statusFilter}
                isEditMode={isEditMode}
                editorTool={editorTool}
                activeTemplate={activeTemplate}
                seatingWaitlistEntry={seatingWaitlistEntry}
                assigningReservation={assigningReservation}
                onSelectEditorTool={setEditorTool}
                onSelectTemplate={setActiveTemplate}
                onSelectTable={setSelectedTableId}
                onQuickCycleStatus={handleQuickCycleStatus}
                onPlaceTable={handlePlaceTable}
                onMoveTable={handleMoveTable}
                onSetBlockedCell={handleSetBlockedCell}
                onClearZoneBlockedCells={handleClearZoneBlockedCells}
                onRemoveFixture={handleRemoveFixture}
                onSeatWaitlistAtTable={handleSeatWaitlistAtTable}
                onAssignReservationToTable={handleAssignReservationToTable}
                onCancelAssignmentMode={() => {
                  setSeatingWaitlistId(null);
                  setAssigningReservationState(null);
                }}
              />

              {/* Floating Anchored Table Inspector Dock (Zero Layout Shift) */}
              <TableInspector
                table={selectedTable}
                zones={zones}
                allTables={tables}
                fixtures={fixtures}
                blockedCells={blockedCells}
                waitlist={waitlist}
                now={now}
                isEditMode={isEditMode}
                onClose={() => setSelectedTableId(null)}
                onSetStatus={handleSetTableStatus}
                onCheckInReservedTable={handleCheckInReservedTable}
                onUpdateTableMeta={handleUpdateTableMeta}
                onSeatWaitlistAtTable={handleSeatWaitlistAtTable}
                onDeleteTable={handleDeleteTable}
              />
            </div>
          </main>
        )}

        {/* Persistent Right-Side Unified Waitlist & Reservations Board */}
        <WaitlistPanel
          zones={zones}
          waitlist={waitlist}
          reservations={reservations}
          allTables={tables}
          now={now}
          seatingWaitlistId={seatingWaitlistId}
          assigningReservationId={assigningReservationState?.id ?? null}
          onStartSeatMode={handleStartSeatMode}
          onStartReservationAssign={handleStartReservationAssign}
          onCancelAssignmentMode={() => {
            setSeatingWaitlistId(null);
            setAssigningReservationState(null);
          }}
          onQuickSeat={handleSeatWaitlistAtTable}
          onCheckInReservation={handleCheckInReservation}
          onToggleNotify={handleToggleNotify}
          onEditEntry={(entry) => {
            setEditingReservation(null);
            setEditingWaitlistEntry(entry);
            setGuestModalInitialKind('walkin');
            setIsGuestModalOpen(true);
          }}
          onRemoveEntry={handleRemoveWaitlistEntry}
          onOpenAddGuest={(kind) => {
            setEditingWaitlistEntry(null);
            setEditingReservation(null);
            setGuestModalInitialKind(kind);
            setIsGuestModalOpen(true);
          }}
          onEditReservation={(entry) => {
            setEditingWaitlistEntry(null);
            setEditingReservation(entry);
            setGuestModalInitialKind('reservation');
            setIsGuestModalOpen(true);
          }}
          onCancelReservation={handleCancelReservation}
        />
      </div>

      {/* Unified Add / Edit Walk-In & Reservation Modal */}
      <AddWalkInModal
        isOpen={isGuestModalOpen}
        initialKind={guestModalInitialKind}
        editingEntry={editingWaitlistEntry}
        editingReservation={editingReservation}
        zones={zones}
        allTables={tables}
        waitlist={waitlist}
        now={now}
        onClose={() => {
          setIsGuestModalOpen(false);
          setEditingWaitlistEntry(null);
          setEditingReservation(null);
        }}
        onSaveWalkIn={handleSaveWalkIn}
        onSaveReservation={handleSaveReservation}
      />

      {/* Custom Dining Area / Zone Manager Modal */}
      <ZoneManagerModal
        isOpen={isZoneModalOpen}
        zones={zones}
        tables={tables}
        onClose={() => setIsZoneModalOpen(false)}
        onUpdateZone={handleUpdateZone}
        onReorderZone={handleReorderZone}
        onMoveZone={handleMoveZone}
        onAddZone={handleAddZone}
        onDeleteZone={handleDeleteZone}
      />

      {/* Non-blocking Action Confirmation Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-50"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#161D28] text-white text-xs font-medium shadow-lg border border-slate-700/80">
            <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}
    </div>
  );
}
