import {
  BlockedCell,
  FixturePreset,
  FloorFixture,
  FloorTable,
  FloorZone,
  GRID_COLS,
  GRID_ROWS,
  ReservationEntry,
  ShiftLogEntry,
  WaitlistEntry,
  ZoneId,
} from '../types';

const MIN = 60 * 1000;

export function createInitialZones(): FloorZone[] {
  return [
    { id: 'main', name: '', tablePrefix: 'T', defaultKey: 'main' },
    { id: 'patio', name: '', tablePrefix: 'P', defaultKey: 'patio' },
    { id: 'bar', name: '', tablePrefix: 'B', defaultKey: 'bar' },
  ];
}

export const FLOOR_FIXTURES: FloorFixture[] = [
  // Main Dining
  {
    id: 'fix-main-host',
    zone: 'main',
    label: 'Host Stand',
    col: 0,
    row: 7,
    colSpan: 3,
    rowSpan: 1,
    kind: 'entry',
  },
  {
    id: 'fix-main-kitchen',
    zone: 'main',
    label: 'Kitchen Pass',
    col: 9,
    row: 0,
    colSpan: 3,
    rowSpan: 1,
    kind: 'kitchen',
  },
  {
    id: 'fix-main-window',
    zone: 'main',
    label: 'Street Windows',
    col: 0,
    row: 0,
    colSpan: 6,
    rowSpan: 1,
    kind: 'window',
  },
  // Patio
  {
    id: 'fix-patio-entry',
    zone: 'patio',
    label: 'Dining Room Doors',
    col: 0,
    row: 7,
    colSpan: 4,
    rowSpan: 1,
    kind: 'entry',
  },
  {
    id: 'fix-patio-planters',
    zone: 'patio',
    label: 'Courtyard Wall & Heaters',
    col: 0,
    row: 0,
    colSpan: 12,
    rowSpan: 1,
    kind: 'window',
  },
  // Bar & Lounge
  {
    id: 'fix-bar-counter',
    zone: 'bar',
    label: 'Main Bar Counter',
    col: 0,
    row: 0,
    colSpan: 8,
    rowSpan: 2,
    kind: 'bar-counter',
  },
  {
    id: 'fix-bar-entry',
    zone: 'bar',
    label: 'Front Entry',
    col: 9,
    row: 7,
    colSpan: 3,
    rowSpan: 1,
    kind: 'entry',
  },
];

export function createInitialFixtures(): FloorFixture[] {
  return FLOOR_FIXTURES.map((f) => ({ ...f }));
}

export function createPresetFixturesForZone(
  zoneId: ZoneId,
  preset: FixturePreset
): FloorFixture[] {
  if (preset === 'blank') return [];
  const uid = `${Date.now().toString(36)}`;
  if (preset === 'bar') {
    return [
      {
        id: `fix-${zoneId}-bar-${uid}`,
        zone: zoneId,
        label: 'Main Bar Counter',
        col: 0,
        row: 0,
        colSpan: 8,
        rowSpan: 2,
        kind: 'bar-counter',
      },
      {
        id: `fix-${zoneId}-entry-${uid}`,
        zone: zoneId,
        label: 'Front Entry',
        col: 9,
        row: 7,
        colSpan: 3,
        rowSpan: 1,
        kind: 'entry',
      },
    ];
  }
  return [
    {
      id: `fix-${zoneId}-host-${uid}`,
      zone: zoneId,
      label: 'Host Stand',
      col: 0,
      row: 7,
      colSpan: 3,
      rowSpan: 1,
      kind: 'entry',
    },
    {
      id: `fix-${zoneId}-kitchen-${uid}`,
      zone: zoneId,
      label: 'Kitchen Pass',
      col: 9,
      row: 0,
      colSpan: 3,
      rowSpan: 1,
      kind: 'kitchen',
    },
  ];
}

export function createInitialTables(now: number): FloorTable[] {
  return [
    // MAIN DINING (12x8 grid; row 0 has window/kitchen fixtures, row 7 cols 0-2 has host stand)
    {
      id: 't-m1',
      label: 'T1',
      zone: 'main',
      col: 0,
      row: 1,
      colSpan: 2,
      rowSpan: 2,
      capacity: 4,
      shape: 'booth',
      status: 'seated',
      seatedAt: now - 54 * MIN - 18000,
      clearingAt: null,
      partyName: 'Ramirez',
      partySize: 4,
      notes: 'Anniversary dessert',
      targetTurnMin: 75,
    },
    {
      id: 't-m2',
      label: 'T2',
      zone: 'main',
      col: 0,
      row: 4,
      colSpan: 2,
      rowSpan: 2,
      capacity: 4,
      shape: 'booth',
      status: 'open',
      seatedAt: null,
      clearingAt: null,
      partyName: '',
      partySize: 0,
      notes: '',
      targetTurnMin: 75,
    },
    {
      id: 't-m3',
      label: 'T3',
      zone: 'main',
      col: 3,
      row: 1,
      colSpan: 1,
      rowSpan: 1,
      capacity: 2,
      shape: 'round',
      status: 'open',
      seatedAt: null,
      clearingAt: null,
      partyName: '',
      partySize: 0,
      notes: '',
      targetTurnMin: 60,
    },
    {
      id: 't-m4',
      label: 'T4',
      zone: 'main',
      col: 5,
      row: 1,
      colSpan: 1,
      rowSpan: 1,
      capacity: 2,
      shape: 'round',
      status: 'seated',
      seatedAt: now - 23 * MIN - 42000,
      clearingAt: null,
      partyName: 'Okafor',
      partySize: 2,
      notes: 'Sparkling water',
      targetTurnMin: 60,
    },
    {
      id: 't-m5',
      label: 'T5',
      zone: 'main',
      col: 3,
      row: 3,
      colSpan: 2,
      rowSpan: 2,
      capacity: 4,
      shape: 'square',
      status: 'seated',
      seatedAt: now - 82 * MIN - 11000,
      clearingAt: null,
      partyName: 'Keller',
      partySize: 3,
      notes: 'Check dropped',
      targetTurnMin: 75,
    },
    {
      id: 't-m6',
      label: 'T6',
      zone: 'main',
      col: 6,
      row: 3,
      colSpan: 2,
      rowSpan: 2,
      capacity: 4,
      shape: 'square',
      status: 'clearing',
      seatedAt: null,
      clearingAt: now - 3 * MIN - 25000,
      partyName: '',
      partySize: 0,
      notes: '',
      targetTurnMin: 75,
    },
    {
      id: 't-m7',
      label: 'T7',
      zone: 'main',
      col: 3,
      row: 6,
      colSpan: 2,
      rowSpan: 2,
      capacity: 4,
      shape: 'square',
      status: 'seated',
      seatedAt: now - 14 * MIN - 5000,
      clearingAt: null,
      partyName: 'Chen',
      partySize: 4,
      notes: 'Nut allergy (1 guest)',
      targetTurnMin: 75,
    },
    {
      id: 't-m8',
      label: 'T8',
      zone: 'main',
      col: 6,
      row: 6,
      colSpan: 1,
      rowSpan: 1,
      capacity: 2,
      shape: 'round',
      status: 'open',
      seatedAt: null,
      clearingAt: null,
      partyName: '',
      partySize: 0,
      notes: '',
      targetTurnMin: 60,
    },
    {
      id: 't-m9',
      label: 'T9',
      zone: 'main',
      col: 9,
      row: 2,
      colSpan: 3,
      rowSpan: 2,
      capacity: 6,
      shape: 'rect',
      status: 'seated',
      seatedAt: now - 41 * MIN - 30000,
      clearingAt: null,
      partyName: 'Patel',
      partySize: 6,
      notes: 'Wine pairing',
      targetTurnMin: 90,
    },
    {
      id: 't-m10',
      label: 'T10',
      zone: 'main',
      col: 9,
      row: 5,
      colSpan: 3,
      rowSpan: 2,
      capacity: 8,
      shape: 'rect',
      status: 'reserved',
      seatedAt: null,
      clearingAt: null,
      reservedFor: '19:45',
      reservationId: 'res-1',
      partyName: 'Lin Family',
      partySize: 6,
      notes: 'Birthday cake in fridge',
      targetTurnMin: 105,
    },

    // PATIO
    {
      id: 't-p1',
      label: 'P1',
      zone: 'patio',
      col: 1,
      row: 2,
      colSpan: 2,
      rowSpan: 2,
      capacity: 4,
      shape: 'square',
      status: 'seated',
      seatedAt: now - 31 * MIN - 9000,
      clearingAt: null,
      partyName: 'Moreau',
      partySize: 4,
      notes: 'Near heater',
      targetTurnMin: 75,
    },
    {
      id: 't-p2',
      label: 'P2',
      zone: 'patio',
      col: 4,
      row: 2,
      colSpan: 1,
      rowSpan: 1,
      capacity: 2,
      shape: 'round',
      status: 'open',
      seatedAt: null,
      clearingAt: null,
      partyName: '',
      partySize: 0,
      notes: '',
      targetTurnMin: 60,
    },
    {
      id: 't-p3',
      label: 'P3',
      zone: 'patio',
      col: 6,
      row: 2,
      colSpan: 1,
      rowSpan: 1,
      capacity: 2,
      shape: 'round',
      status: 'clearing',
      seatedAt: null,
      clearingAt: now - 4 * MIN - 48000,
      partyName: '',
      partySize: 0,
      notes: '',
      targetTurnMin: 60,
    },
    {
      id: 't-p4',
      label: 'P4',
      zone: 'patio',
      col: 8,
      row: 2,
      colSpan: 3,
      rowSpan: 2,
      capacity: 6,
      shape: 'rect',
      status: 'open',
      seatedAt: null,
      clearingAt: null,
      partyName: '',
      partySize: 0,
      notes: '',
      targetTurnMin: 90,
    },
    {
      id: 't-p5',
      label: 'P5',
      zone: 'patio',
      col: 4,
      row: 5,
      colSpan: 2,
      rowSpan: 2,
      capacity: 4,
      shape: 'square',
      status: 'seated',
      seatedAt: now - 66 * MIN - 14000,
      clearingAt: null,
      partyName: 'Sato',
      partySize: 3,
      notes: '',
      targetTurnMin: 75,
    },

    // BAR & LOUNGE
    {
      id: 't-b1',
      label: 'B1',
      zone: 'bar',
      col: 1,
      row: 3,
      colSpan: 1,
      rowSpan: 1,
      capacity: 2,
      shape: 'square',
      status: 'seated',
      seatedAt: now - 19 * MIN - 50000,
      clearingAt: null,
      partyName: 'Diaz',
      partySize: 2,
      notes: 'Cocktails & small plates',
      targetTurnMin: 50,
    },
    {
      id: 't-b2',
      label: 'B2',
      zone: 'bar',
      col: 3,
      row: 3,
      colSpan: 1,
      rowSpan: 1,
      capacity: 2,
      shape: 'square',
      status: 'open',
      seatedAt: null,
      clearingAt: null,
      partyName: '',
      partySize: 0,
      notes: '',
      targetTurnMin: 50,
    },
    {
      id: 't-b3',
      label: 'B3',
      zone: 'bar',
      col: 5,
      row: 3,
      colSpan: 2,
      rowSpan: 2,
      capacity: 4,
      shape: 'booth',
      status: 'seated',
      seatedAt: now - 47 * MIN - 21000,
      clearingAt: null,
      partyName: 'Lindqvist',
      partySize: 4,
      notes: '',
      targetTurnMin: 70,
    },
    {
      id: 't-b4',
      label: 'B4',
      zone: 'bar',
      col: 9,
      row: 2,
      colSpan: 2,
      rowSpan: 2,
      capacity: 4,
      shape: 'square',
      status: 'open',
      seatedAt: null,
      clearingAt: null,
      partyName: '',
      partySize: 0,
      notes: '',
      targetTurnMin: 70,
    },
    {
      id: 't-b5',
      label: 'B5',
      zone: 'bar',
      col: 2,
      row: 5,
      colSpan: 2,
      rowSpan: 2,
      capacity: 4,
      shape: 'round',
      status: 'open',
      seatedAt: null,
      clearingAt: null,
      partyName: '',
      partySize: 0,
      notes: '',
      targetTurnMin: 70,
    },
  ];
}

export function createInitialWaitlist(now: number): WaitlistEntry[] {
  return [
    {
      id: 'w-1',
      guestName: 'Hannah Brooks',
      partySize: 4,
      phone: '(415) 555-0184',
      addedAt: now - 22 * MIN - 14000,
      quotedMin: 20,
      zonePref: 'main',
      notes: 'Booth preferred',
      notifiedAt: now - 2 * MIN,
    },
    {
      id: 'w-2',
      guestName: 'Devon Alvarez',
      partySize: 2,
      phone: '(415) 555-0139',
      addedAt: now - 16 * MIN - 40000,
      quotedMin: 15,
      zonePref: 'any',
      notes: 'First available',
      notifiedAt: null,
    },
    {
      id: 'w-3',
      guestName: 'Priya Subramanian',
      partySize: 6,
      phone: '(415) 555-0192',
      addedAt: now - 14 * MIN - 5000,
      quotedMin: 30,
      zonePref: 'patio',
      notes: 'Birthday celebration',
      notifiedAt: null,
    },
    {
      id: 'w-4',
      guestName: 'Marcus Vance',
      partySize: 2,
      phone: '(415) 555-0147',
      addedAt: now - 9 * MIN - 28000,
      quotedMin: 15,
      zonePref: 'bar',
      notes: 'High-top ok',
      notifiedAt: null,
    },
    {
      id: 'w-5',
      guestName: 'Claire & Sam Ito',
      partySize: 3,
      phone: '(415) 555-0171',
      addedAt: now - 6 * MIN - 11000,
      quotedMin: 20,
      zonePref: 'main',
      notes: 'High chair needed',
      notifiedAt: null,
    },
    {
      id: 'w-6',
      guestName: 'David Goldstein',
      partySize: 8,
      phone: '(415) 555-0163',
      addedAt: now - 4 * MIN - 35000,
      quotedMin: 35,
      zonePref: 'main',
      notes: 'Celebrating graduation',
      notifiedAt: null,
    },
  ];
}

export function createInitialShiftLog(now: number): ShiftLogEntry[] {
  return [
    {
      id: 'log-1',
      timestamp: now - 14 * MIN,
      type: 'seated',
      guestName: 'Chen',
      partySize: 4,
      tableLabel: 'T7',
      zone: 'main',
      durationMin: 12,
      detail: 'Seated from waitlist after 12m wait',
    },
    {
      id: 'log-2',
      timestamp: now - 19 * MIN,
      type: 'seated',
      guestName: 'Diaz',
      partySize: 2,
      tableLabel: 'B1',
      zone: 'bar',
      durationMin: 6,
      detail: 'Walk-in seated directly at bar high-top',
    },
    {
      id: 'log-3',
      timestamp: now - 28 * MIN,
      type: 'cleared',
      guestName: 'Novak',
      partySize: 4,
      tableLabel: 'T2',
      zone: 'main',
      durationMin: 68,
      detail: 'Turn completed · table reopened',
    },
    {
      id: 'log-4',
      timestamp: now - 42 * MIN,
      type: 'cleared',
      guestName: 'Hernandez',
      partySize: 2,
      tableLabel: 'T8',
      zone: 'main',
      durationMin: 52,
      detail: 'Turn completed · table reopened',
    },
    {
      id: 'log-5',
      timestamp: now - 51 * MIN,
      type: 'removed',
      guestName: 'B. Thornton',
      partySize: 3,
      detail: 'Cancelled from waitlist after 18m',
    },
  ];
}

export function formatElapsedMMSS(startMs: number | null, nowMs: number): string {
  if (!startMs) return '00:00';
  const totalSec = Math.max(0, Math.floor((nowMs - startMs) / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatElapsedMinutes(startMs: number | null, nowMs: number): number {
  if (!startMs) return 0;
  return Math.max(0, Math.floor((nowMs - startMs) / 60000));
}

export function formatClockTime(ts: number, locale: string = 'en'): string {
  return new Date(ts).toLocaleTimeString(locale === 'zh-TW' ? 'zh-TW' : 'en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function createInitialReservations(): ReservationEntry[] {
  return [
    {
      id: 'res-1',
      guestName: 'Lin Family',
      partySize: 6,
      phone: '0918-240-112',
      timeStr: '19:45',
      zonePref: 'main',
      assignedTableId: 't-m10',
      notes: 'Birthday cake in fridge',
    },
    {
      id: 'res-2',
      guestName: 'Evelyn Wu',
      partySize: 4,
      phone: '0932-881-504',
      timeStr: '20:00',
      zonePref: 'main',
      assignedTableId: null,
      notes: 'Quiet corner preferred',
    },
    {
      id: 'res-3',
      guestName: 'Takahashi',
      partySize: 2,
      phone: '0955-719-330',
      timeStr: '20:15',
      zonePref: 'patio',
      assignedTableId: null,
      notes: 'Anniversary dinner',
    },
    {
      id: 'res-4',
      guestName: 'Claire Novak',
      partySize: 4,
      phone: '0920-614-908',
      timeStr: '20:30',
      zonePref: 'bar',
      assignedTableId: null,
      notes: 'Wine list ready',
    },
  ];
}

export function createInitialBlockedCells(): BlockedCell[] {
  return [
    // Main Dining structural pillar & service aisle
    { id: 'blk-m-2-2', zone: 'main', col: 2, row: 2 },
    { id: 'blk-m-2-3', zone: 'main', col: 2, row: 3 },
    { id: 'blk-m-8-1', zone: 'main', col: 8, row: 1 },
    { id: 'blk-m-8-2', zone: 'main', col: 8, row: 2 },
    // Patio central planter
    { id: 'blk-p-7-4', zone: 'patio', col: 7, row: 4 },
    { id: 'blk-p-7-5', zone: 'patio', col: 7, row: 5 },
    // Bar service walkway
    { id: 'blk-b-8-0', zone: 'bar', col: 8, row: 0 },
    { id: 'blk-b-8-1', zone: 'bar', col: 8, row: 1 },
  ];
}

export function isCellOccupiedByFixtureOrTable(
  zone: ZoneId,
  col: number,
  row: number,
  tables: FloorTable[],
  fixtures: FloorFixture[] = FLOOR_FIXTURES
): boolean {
  for (const fix of fixtures) {
    if (fix.zone !== zone) continue;
    if (
      col >= fix.col &&
      col < fix.col + fix.colSpan &&
      row >= fix.row &&
      row < fix.row + fix.rowSpan
    ) {
      return true;
    }
  }

  for (const t of tables) {
    if (t.zone !== zone) continue;
    if (
      col >= t.col &&
      col < t.col + t.colSpan &&
      row >= t.row &&
      row < t.row + t.rowSpan
    ) {
      return true;
    }
  }

  return false;
}

export function canPlaceTable(
  zone: ZoneId,
  col: number,
  row: number,
  colSpan: number,
  rowSpan: number,
  tables: FloorTable[],
  blockedCells: BlockedCell[] = [],
  ignoreTableId?: string,
  fixtures: FloorFixture[] = FLOOR_FIXTURES
): boolean {
  if (col < 0 || row < 0 || col + colSpan > GRID_COLS || row + rowSpan > GRID_ROWS) {
    return false;
  }

  // Check collision against architectural fixtures
  for (const fix of fixtures) {
    if (fix.zone !== zone) continue;
    const overlap =
      col < fix.col + fix.colSpan &&
      col + colSpan > fix.col &&
      row < fix.row + fix.rowSpan &&
      row + rowSpan > fix.row;
    if (overlap) return false;
  }

  // Check collision against blocked / no-placement cells
  for (const blk of blockedCells) {
    if (blk.zone !== zone) continue;
    const overlap =
      col <= blk.col &&
      col + colSpan > blk.col &&
      row <= blk.row &&
      row + rowSpan > blk.row;
    if (overlap) return false;
  }

  // Check collision against other tables in same zone
  for (const t of tables) {
    if (t.zone !== zone || t.id === ignoreTableId) continue;
    const overlap =
      col < t.col + t.colSpan &&
      col + colSpan > t.col &&
      row < t.row + t.rowSpan &&
      row + rowSpan > t.row;
    if (overlap) return false;
  }

  return true;
}

export function estimateWaitMinutes(
  partySize: number,
  zonePref: ZoneId | 'any',
  tables: FloorTable[],
  waitlist: WaitlistEntry[],
  nowMs: number
): number {
  const matchingTables = tables.filter(
    (t) =>
      (zonePref === 'any' || t.zone === zonePref) &&
      t.capacity >= partySize &&
      t.capacity <= partySize + 2
  );

  const openNow = matchingTables.filter((t) => t.status === 'open').length;
  const aheadInQueue = waitlist.filter(
    (w) =>
      (zonePref === 'any' || w.zonePref === 'any' || w.zonePref === zonePref) &&
      Math.abs(w.partySize - partySize) <= 1
  ).length;

  if (openNow > aheadInQueue) {
    return 5;
  }

  const clearingCount = matchingTables.filter((t) => t.status === 'clearing').length;
  if (openNow + clearingCount > aheadInQueue) {
    return 10;
  }

  // Look at seated tables closest to finishing their turn
  const remainingMins = matchingTables
    .filter((t) => t.status === 'seated' && t.seatedAt)
    .map((t) => {
      const elapsed = formatElapsedMinutes(t.seatedAt, nowMs);
      return Math.max(8, t.targetTurnMin - elapsed);
    })
    .sort((a, b) => a - b);

  const queueIndex = Math.max(0, aheadInQueue - openNow - clearingCount);
  if (remainingMins[queueIndex] !== undefined) {
    return Math.ceil(remainingMins[queueIndex] / 5) * 5;
  }

  return Math.min(60, 15 + (aheadInQueue + 1) * 10);
}

export function getNextTableLabel(
  zone: ZoneId,
  tables: FloorTable[],
  zones: FloorZone[] = []
): string {
  const zoneObj = zones.find((z) => z.id === zone);
  const rawPrefix =
    zoneObj?.tablePrefix.trim() ||
    (zone === 'main' ? 'T' : zone === 'patio' ? 'P' : zone === 'bar' ? 'B' : 'A');
  const prefix = rawPrefix.toUpperCase();
  const existing = new Set(tables.filter((t) => t.zone === zone).map((t) => t.label));
  let num = 1;
  while (existing.has(`${prefix}${num}`)) {
    num += 1;
  }
  return `${prefix}${num}`;
}
