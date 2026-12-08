export type ZoneId = string;

export type DefaultZoneKey = 'main' | 'patio' | 'bar';

export type NavTab = ZoneId | 'log';

export type TableStatus = 'open' | 'reserved' | 'seated' | 'clearing';

export type TableShape = 'round' | 'square' | 'rect' | 'booth';

export type PartySizeFilter = 'all' | '1-2' | '3-4' | '5-6' | '7+';

export type WaitlistSort = 'wait' | 'size' | 'quoted';

export type EditorTool = 'table' | 'blocked';

export type FixturePreset = 'blank' | 'dining' | 'bar';

export interface FloorZone {
  id: ZoneId;
  /** Custom user-provided name; empty string falls back to localized defaultKey */
  name: string;
  /** Table label prefix when placing new tables in this zone (e.g. "T", "2F-", "V") */
  tablePrefix: string;
  defaultKey?: DefaultZoneKey;
}

export interface FloorTable {
  id: string;
  label: string;
  zone: ZoneId;
  col: number; // 0-indexed column on 12-col grid
  row: number; // 0-indexed row on 8-row grid
  colSpan: number; // 1, 2, or 3 cells wide
  rowSpan: number; // 1 or 2 cells tall
  capacity: number;
  shape: TableShape;
  status: TableStatus;
  seatedAt: number | null; // epoch ms when seated
  clearingAt: number | null; // epoch ms when marked clearing
  reservedFor?: string; // e.g. "19:30"
  reservationId?: string | null;
  partyName: string;
  partySize: number;
  notes: string;
  targetTurnMin: number; // expected dining duration in minutes
}

export interface WaitlistEntry {
  id: string;
  guestName: string;
  partySize: number;
  phone: string;
  addedAt: number; // epoch ms
  quotedMin: number;
  zonePref: ZoneId | 'any';
  notes: string;
  notifiedAt: number | null;
}

export interface ReservationEntry {
  id: string;
  guestName: string;
  partySize: number;
  phone: string;
  timeStr: string; // "19:30" (24h HH:MM)
  zonePref: ZoneId | 'any';
  assignedTableId: string | null;
  notes: string;
}

export interface BlockedCell {
  id: string;
  zone: ZoneId;
  col: number;
  row: number;
}

export interface ShiftLogEntry {
  id: string;
  timestamp: number;
  type: 'seated' | 'reserved' | 'cleared' | 'removed';
  guestName: string;
  partySize: number;
  tableLabel?: string;
  zone?: ZoneId;
  durationMin?: number; // dining duration if cleared, or wait duration if seated
  detail: string;
}

export interface FloorFixture {
  id: string;
  zone: ZoneId;
  label: string;
  col: number;
  row: number;
  colSpan: number;
  rowSpan: number;
  kind: 'entry' | 'kitchen' | 'bar-counter' | 'window';
}

export interface TableTemplate {
  id: string;
  name: string;
  capacity: number;
  shape: TableShape;
  colSpan: number;
  rowSpan: number;
  targetTurnMin: number;
}

export const GRID_COLS = 12;
export const GRID_ROWS = 8;

export const TABLE_TEMPLATES: TableTemplate[] = [
  {
    id: '2-round',
    name: '2-Top Round',
    capacity: 2,
    shape: 'round',
    colSpan: 1,
    rowSpan: 1,
    targetTurnMin: 60,
  },
  {
    id: '4-square',
    name: '4-Top Square',
    capacity: 4,
    shape: 'square',
    colSpan: 2,
    rowSpan: 2,
    targetTurnMin: 75,
  },
  {
    id: '4-booth',
    name: '4-Top Booth',
    capacity: 4,
    shape: 'booth',
    colSpan: 2,
    rowSpan: 2,
    targetTurnMin: 75,
  },
  {
    id: '6-rect',
    name: '6-Top Rect',
    capacity: 6,
    shape: 'rect',
    colSpan: 3,
    rowSpan: 2,
    targetTurnMin: 90,
  },
  {
    id: '8-rect',
    name: '8-Top Banquet',
    capacity: 8,
    shape: 'rect',
    colSpan: 3,
    rowSpan: 2,
    targetTurnMin: 105,
  },
  {
    id: '2-square',
    name: '2-Top High-Top',
    capacity: 2,
    shape: 'square',
    colSpan: 1,
    rowSpan: 1,
    targetTurnMin: 50,
  },
];
