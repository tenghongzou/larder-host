import React, { createContext, useContext, useEffect, useState } from 'react';
import { DefaultZoneKey, FloorFixture, FloorZone, TableShape, ZoneId } from './types';

export type Locale = 'zh-TW' | 'en';

const LOCALE_STORAGE_KEY = 'larder-host-locale-v1';

export interface Translations {
  documentTitle: string;
  brand: string;
  navAriaLabel: string;
  zones: Record<DefaultZoneKey, string>;
  shiftLogTab: string;
  addWalkIn: string;
  switchLanguageAria: string;
  manageZones: string;

  // Toolbar & Filters
  filterTablesAria: string;
  filterAll: string;
  statusOpen: string;
  statusReserved: string;
  statusSeated: string;
  statusClearing: string;
  statusCheckDue: string;
  statusOverdue: string;
  shortDue: string;
  shortOver: string;
  coversSummary: (seated: number, total: number) => string;
  editFloor: string;
  doneEditing: string;

  // Floor Grid
  seatBannerPrefix: string;
  reserveBannerPrefix: string;
  guestUnit: (count: number) => string;
  cancel: string;
  clickGridToPlace: string;
  blockedZoneTool: string;
  blockedZoneHint: string;
  blockedZoneCellLabel: string;
  clearBlockedZones: string;
  dragToReposition: string;
  footprintPlace: string;
  footprintBlocked: string;
  bestFit: string;
  seatHere: string;
  holdHere: string;
  legendOpen: string;
  legendReserved: string;
  legendSeated: string;
  legendClearingOrDue: string;
  legendOverdue: string;
  legendBlocked: string;
  hintEditMode: string;
  hintServiceMode: string;
  tableAria: (label: string, capacity: number, status: string, partyName: string) => string;
  seatShort: (capacity: number) => string;

  // Fixtures
  fixtures: Record<string, string>;

  // Templates
  templates: Record<string, string>;

  // Table Inspector
  tableField: string;
  seatsField: string;
  seatsOption: (count: number) => string;
  styleField: string;
  shapes: Record<TableShape, string>;
  turnTargetField: string;
  minutesUnit: (m: number) => string;
  rotate: string;
  removeTable: string;
  closeTableEditorAria: string;
  closeInspectorAria: string;
  tableStatusAria: string;
  seatedAt: (time: string) => string;
  elapsedSuffix: (time: string) => string;
  clearingElapsed: (time: string) => string;
  walkInNamePlaceholder: string;
  partySizeAria: string;
  seatWalkIn: string;
  fromWaitlist: string;
  partyField: string;
  coversField: string;
  notesField: string;
  addNotePlaceholder: string;
  markClearing: string;
  clearAndReopen: string;
  clearingDescription: string;
  markTableOpen: string;
  defaultWalkInName: string;
  defaultReservedName: string;
  reservedForTime: (time: string) => string;
  reserveTimeField: string;
  holdTableQuick: string;
  checkInAndSeat: string;
  releaseReservation: string;

  // Waitlist & Reservations Panel
  waitlistAria: string;
  waitlistTitle: string;
  queueTypeFilterAria: string;
  waitlistTabLabel: string;
  reservationsTabLabel: string;
  addReservation: string;
  addGuestTitle: string;
  entryKindWalkIn: string;
  entryKindReservation: string;
  editReservationTitle: string;
  addReservationTitle: string;
  reservationTimeLabel: string;
  assignedTableLabel: string;
  unassignedTable: string;
  heldAtTable: (label: string) => string;
  holdTableAction: string;
  changeTableAction: string;
  checkInAction: string;
  emptyQueueTitle: string;
  emptyQueueDesc: string;
  emptyReservationsTitle: string;
  emptyReservationsDesc: string;
  searchReservationsPlaceholder: string;
  searchQueuePlaceholder: string;
  partiesCount: (count: number) => string;
  guestsCount: (count: number) => string;
  filterByPartySizeAria: string;
  searchWaitlistPlaceholder: string;
  searchWaitlistAria: string;
  sortWaitlistAria: string;
  sortLongestWait: string;
  sortQuoteDue: string;
  sortPartySize: string;
  emptyWaitlistTitle: string;
  emptyWaitlistDesc: string;
  emptyFilteredTitle: string;
  emptyFilteredDesc: string;
  resetFilters: string;
  quotedMin: (m: number) => string;
  overQuote: string;
  zonePrefSuffix: (zoneLabel: string) => string;
  pagedJustNow: string;
  pagedAgo: (m: number) => string;
  cancelSelect: string;
  seatAction: string;
  quickSeat: (tableLabel: string) => string;
  quickSeatTitle: (tableLabel: string, zoneLabel: string, capacity: number) => string;
  clearPagedTitle: string;
  markPagedTitle: string;
  editPartyTitle: string;
  removePartyTitle: string;
  sizeBracketLabels: Record<'all' | '1-2' | '3-4' | '5-6' | '7+', string>;

  // Add/Edit Walk-In & Reservation Modal
  editWalkInTitle: string;
  addWalkInTitle: string;
  closeModalAria: string;
  guestNameLabel: string;
  guestNamePlaceholder: string;
  phoneLabel: string;
  partySizeLabel: string;
  customPartySizeAria: string;
  sectionPrefLabel: string;
  anyArea: string;
  quotedWaitLabel: string;
  floorEstimate: (m: number) => string;
  seatingNotesLabel: string;
  seatingNotesPlaceholder: string;
  quickNotes: string[];
  saveChanges: string;
  addToWaitlist: string;
  saveReservation: string;

  // Shift Log View
  shiftLogTitle: string;
  shiftLogSubtitle: string;
  resetDemoService: string;
  confirmResetDemo: string;
  activeCovers: string;
  completedTurns: string;
  avgDiningTurn: string;
  avgSeatedWait: string;
  filterShiftLogAria: string;
  logFilterAll: string;
  logFilterSeated: string;
  logFilterReserved: string;
  logFilterCleared: string;
  logFilterRemoved: string;
  searchLogPlaceholder: string;
  searchLogAria: string;
  emptyLog: string;
  colTime: string;
  colEvent: string;
  colGuest: string;
  colCovers: string;
  colTable: string;
  colNotes: string;
  colDuration: string;
  eventSeated: string;
  eventReserved: string;
  eventTurned: string;
  eventRemoved: string;
  shortMin: (m: number) => string;

  // Dynamic Shift Log Details
  logDetailMovedClearing: string;
  logDetailTurnReopened: string;
  logDetailDirectWalkIn: string;
  logDetailReservedTable: (time: string) => string;
  logDetailReservationCheckedIn: (time: string) => string;
  logDetailReservationCancelled: (time: string) => string;
  logDetailSeatedFromWaitlist: (waitedMin: number) => string;
  logDetailRemovedFromWaitlist: (waitedMin: number) => string;

  // Action Confirmation Toasts
  toastSeated: (guest: string, table: string, zone: string) => string;
  toastReserved: (guest: string, table: string, time: string) => string;
  toastCheckedIn: (guest: string, table: string) => string;
  toastMarkedClearing: (table: string) => string;
  toastMarkedOpen: (table: string) => string;
  toastZoneAdded: (name: string) => string;
  toastZoneRemoved: (name: string) => string;

  // Custom Zone Manager Modal
  zoneManagerTitle: string;
  zoneManagerSubtitle: string;
  zoneNameCol: string;
  zonePrefixCol: string;
  zoneTablesCount: (count: number) => string;
  addNewZoneTitle: string;
  newZoneNamePlaceholder: string;
  newZonePrefixPlaceholder: string;
  zoneQuickSuggestions: string[];
  fixturePresetLabel: string;
  fixturePresetBlank: string;
  fixturePresetDining: string;
  fixturePresetBar: string;
  addZoneButton: string;
  deleteZoneWarning: (name: string, tableCount: number) => string;
  keepAtLeastOneZone: string;
  moveZoneUp: string;
  moveZoneDown: string;
  dragToReorderZones: string;
  deleteZoneAria: string;
  confirmDelete: string;
  removeFixtureAria: string;
  doneButton: string;
}

const zhTW: Translations = {
  documentTitle: 'Larder Host — 餐廳帶位平面圖與候位管理',
  brand: 'Larder Host',
  navAriaLabel: '餐廳區域導覽',
  zones: {
    main: '主用餐區',
    patio: '戶外露台',
    bar: '吧檯酒廊',
  },
  shiftLogTab: '營業紀錄',
  addWalkIn: '新增候位／訂位',
  switchLanguageAria: '切換介面語言',
  manageZones: '區域設定',

  filterTablesAria: '依桌位狀態篩選',
  filterAll: '全部',
  statusOpen: '空桌',
  statusReserved: '已預訂',
  statusSeated: '用餐中',
  statusClearing: '清理中',
  statusCheckDue: '待結帳',
  statusOverdue: '已超時',
  shortDue: '近時',
  shortOver: '超時',
  coversSummary: (seated, total) => `${seated} / ${total} 位入座`,
  editFloor: '編輯平面圖',
  doneEditing: '完成編輯',

  seatBannerPrefix: '請點選一張空桌安排入座：',
  reserveBannerPrefix: '請點選一張空桌預留訂位：',
  guestUnit: (count) => `${count} 位`,
  cancel: '取消',
  clickGridToPlace: '點選網格放置：',
  blockedZoneTool: '禁止放置區',
  blockedZoneHint: '點選或按住拖曳空格，批次劃設／清除禁止放置區（柱位、通道、靜止區）',
  blockedZoneCellLabel: '禁放',
  clearBlockedZones: '清除本區禁放格',
  dragToReposition: '拖曳桌位可移動位置',
  footprintPlace: '放置',
  footprintBlocked: '受阻',
  bestFit: '最適合',
  seatHere: '點此入座',
  holdHere: '預留此桌',
  legendOpen: '空桌',
  legendReserved: '已預訂',
  legendSeated: '用餐中',
  legendClearingOrDue: '清理中',
  legendOverdue: '近時／超時',
  legendBlocked: '禁止放置區',
  hintEditMode: '點選桌位編輯座位與桌型 · 切至「禁止放置區」可拖曳劃設',
  hintServiceMode: '點選桌位管理 · 雙擊快速切換 · 可直接拖曳候位或訂位至空桌',
  tableAria: (label, capacity, status, partyName) =>
    `桌號 ${label}，${capacity} 人座，${status}${partyName ? `，貴賓 ${partyName}` : ''}`,
  seatShort: (capacity) => `${capacity}人`,

  fixtures: {
    'fix-main-host': '帶位台',
    'fix-main-kitchen': '出餐口',
    'fix-main-window': '臨街窗景',
    'fix-patio-entry': '室內連通門',
    'fix-patio-planters': '庭院植栽與暖爐',
    'fix-bar-counter': '主吧檯',
    'fix-bar-entry': '大門入口',
  },

  templates: {
    '2-round': '2人圓桌',
    '4-square': '4人方桌',
    '4-booth': '4人沙發座',
    '6-rect': '6人長桌',
    '8-rect': '8人宴會桌',
    '2-square': '2人高腳桌',
  },

  tableField: '桌號',
  seatsField: '座位數',
  seatsOption: (count) => `${count} 人座`,
  styleField: '桌型',
  shapes: {
    round: '圓桌',
    square: '方桌',
    rect: '長桌',
    booth: '沙發卡座',
  },
  turnTargetField: '翻桌目標',
  minutesUnit: (m) => `${m} 分鐘`,
  rotate: '旋轉',
  removeTable: '移除桌位',
  closeTableEditorAria: '關閉桌位編輯',
  closeInspectorAria: '關閉桌位面板',
  tableStatusAria: '桌位狀態',
  seatedAt: (time) => `${time} 入座`,
  elapsedSuffix: (time) => `已用餐 ${time}`,
  clearingElapsed: (time) => `清理中 ${time}`,
  walkInNamePlaceholder: '貴賓姓氏（選填）',
  partySizeAria: '用餐人數',
  seatWalkIn: '直接入座',
  fromWaitlist: '候位快排：',
  partyField: '貴賓：',
  coversField: '人數：',
  notesField: '備註：',
  addNotePlaceholder: '新增備註…',
  markClearing: '設為清理中',
  clearAndReopen: '清桌並開放',
  clearingDescription: '目前正在清潔整理桌面，整理完成後請標記為空桌。',
  markTableOpen: '標記為空桌',
  defaultWalkInName: '現場客',
  defaultReservedName: '預訂貴賓',
  reservedForTime: (time) => `預訂 ${time}`,
  reserveTimeField: '預訂時間：',
  holdTableQuick: '設為預訂',
  checkInAndSeat: '貴賓報到入座',
  releaseReservation: '取消預留並開放',

  waitlistAria: '候位與預訂統一看板',
  waitlistTitle: '候位與預訂',
  queueTypeFilterAria: '篩選來客類型',
  waitlistTabLabel: '現場候位',
  reservationsTabLabel: '預訂',
  addReservation: '新增訂位',
  addGuestTitle: '新增候位／訂位',
  entryKindWalkIn: '現場候位',
  entryKindReservation: '預訂訂位',
  editReservationTitle: '編輯訂位資料',
  addReservationTitle: '新增餐廳訂位',
  reservationTimeLabel: '預訂時間',
  assignedTableLabel: '預留桌號（選填）',
  unassignedTable: '尚未排桌',
  heldAtTable: (label) => `已預留 ${label}`,
  holdTableAction: '預留桌位',
  changeTableAction: '更換桌位',
  checkInAction: '報到入座',
  emptyQueueTitle: '目前沒有候位或預訂',
  emptyQueueDesc: '新增現場候位或餐廳訂位即可在同一列表管理排桌與報到。',
  emptyReservationsTitle: '目前沒有即將到來的訂位',
  emptyReservationsDesc: '建立訂位紀錄以預先保留桌位並追蹤貴賓報到。',
  searchReservationsPlaceholder: '搜尋訂位貴賓、電話或備註…',
  searchQueuePlaceholder: '搜尋貴賓、電話、時間或備註…',
  partiesCount: (count) => `${count} 組`,
  guestsCount: (count) => `${count} 位`,
  filterByPartySizeAria: '依人數區間篩選',
  searchWaitlistPlaceholder: '搜尋貴賓或備註…',
  searchWaitlistAria: '搜尋候位名單',
  sortWaitlistAria: '排序候位名單',
  sortLongestWait: '等候最久',
  sortQuoteDue: '即將超時',
  sortPartySize: '人數優先',
  emptyWaitlistTitle: '目前沒有現場候位',
  emptyWaitlistDesc: '新增現場候位貴賓即可追蹤等候時間並快速配對空桌。',
  emptyFilteredTitle: '沒有符合篩選條件的名單',
  emptyFilteredDesc: '請切換其他人數區間或清除搜尋關鍵字。',
  resetFilters: '重設篩選',
  quotedMin: (m) => `預估 ${m}分`,
  overQuote: '已超時',
  zonePrefSuffix: (zoneLabel) => `偏好${zoneLabel}`,
  pagedJustNow: '剛通知',
  pagedAgo: (m) => `${m}分前已通知`,
  cancelSelect: '取消選桌',
  seatAction: '安排入座',
  quickSeat: (tableLabel) => `快排 ${tableLabel}`,
  quickSeatTitle: (tableLabel, zoneLabel, capacity) =>
    `直接安排入座 ${tableLabel}（${zoneLabel}，${capacity} 人座）`,
  clearPagedTitle: '取消已通知標記',
  markPagedTitle: '標記已通知／叫號',
  editPartyTitle: '編輯資料',
  removePartyTitle: '移除紀錄',
  sizeBracketLabels: {
    all: '全部',
    '1-2': '1–2',
    '3-4': '3–4',
    '5-6': '5–6',
    '7+': '7+',
  },

  editWalkInTitle: '編輯候位資料',
  addWalkInTitle: '新增現場候位',
  closeModalAria: '關閉視窗',
  guestNameLabel: '貴賓姓名／稱呼',
  guestNamePlaceholder: '例如：陳先生、林小姐',
  phoneLabel: '聯絡電話（選填）',
  partySizeLabel: '用餐人數',
  customPartySizeAria: '自訂用餐人數',
  sectionPrefLabel: '座位區偏好',
  anyArea: '不限區域',
  quotedWaitLabel: '預估等候時間',
  floorEstimate: (m) => `現場桌況建議：約 ${m} 分鐘`,
  seatingNotesLabel: '座位備註',
  seatingNotesPlaceholder: '兒童椅、慶生、過敏或特殊需求…',
  quickNotes: ['偏好沙發座', '需要兒童椅', '慶生', '飲食過敏', '靠窗'],
  saveChanges: '儲存變更',
  addToWaitlist: '加入候位',
  saveReservation: '確認訂位',

  shiftLogTitle: '營業紀錄與翻桌報表',
  shiftLogSubtitle: '依時間順序追蹤各區貴賓預訂、入座、完成翻桌與候位異動紀錄。',
  resetDemoService: '重設示範資料',
  confirmResetDemo: '確定重設全部資料？',
  activeCovers: '目前用餐人數',
  completedTurns: '已完成翻桌',
  avgDiningTurn: '平均用餐時間',
  avgSeatedWait: '平均候位時間',
  filterShiftLogAria: '依事件類型篩選紀錄',
  logFilterAll: '全部事件',
  logFilterSeated: '已入座',
  logFilterReserved: '預訂保留',
  logFilterCleared: '完成翻桌',
  logFilterRemoved: '已取消',
  searchLogPlaceholder: '搜尋貴賓或桌號…',
  searchLogAria: '搜尋營業紀錄',
  emptyLog: '目前沒有符合條件的營業紀錄。',
  colTime: '時間',
  colEvent: '事件',
  colGuest: '貴賓',
  colCovers: '人數',
  colTable: '桌號',
  colNotes: '備註',
  colDuration: '時長',
  eventSeated: '已入座',
  eventReserved: '已預訂',
  eventTurned: '已翻桌',
  eventRemoved: '已取消',
  shortMin: (m) => `${m}分`,

  logDetailMovedClearing: '用餐完畢，轉為清理中',
  logDetailTurnReopened: '完成翻桌 · 桌位已重新開放',
  logDetailDirectWalkIn: '現場客直接安排入座',
  logDetailReservedTable: (time) => `保留桌位給 ${time} 訂位貴賓`,
  logDetailReservationCheckedIn: (time) => `${time} 訂位貴賓報到入座`,
  logDetailReservationCancelled: (time) => `取消 ${time} 訂位`,
  logDetailSeatedFromWaitlist: (waitedMin) => `候位 ${waitedMin} 分鐘後入座`,
  logDetailRemovedFromWaitlist: (waitedMin) => `等候 ${waitedMin} 分鐘後取消候位`,

  toastSeated: (guest, table, zone) => `已安排 ${guest} 入座 ${table}（${zone}）`,
  toastReserved: (guest, table, time) => `已為 ${guest}（${time}）預留 ${table}`,
  toastCheckedIn: (guest, table) => `${guest} 已報到入座 ${table}`,
  toastMarkedClearing: (table) => `${table} 已轉為清理中`,
  toastMarkedOpen: (table) => `${table} 已整理完成並開放`,
  toastZoneAdded: (name) => `已新增區域「${name}」`,
  toastZoneRemoved: (name) => `已刪除區域「${name}」`,

  zoneManagerTitle: '自訂餐廳區域',
  zoneManagerSubtitle:
    '依店內實際格局自由新增、重新命名、調整順序或刪除區域，並可設定各區自動桌號前綴。',
  zoneNameCol: '區域名稱',
  zonePrefixCol: '桌號前綴',
  zoneTablesCount: (count) => `${count} 桌`,
  addNewZoneTitle: '新增自訂區域',
  newZoneNamePlaceholder: '例如：一樓主區、2F 窗邊、VIP 包廂',
  newZonePrefixPlaceholder: '例如：A、V、2F-',
  zoneQuickSuggestions: [
    '一樓內用區',
    '二樓座位區',
    '包廂區',
    '窗邊區',
    '吧檯區',
    '戶外區',
  ],
  fixturePresetLabel: '起始固定設施',
  fixturePresetBlank: '空白平面圖',
  fixturePresetDining: '標準室內（帶位台＋出餐口）',
  fixturePresetBar: '吧檯格局（主吧檯＋入口）',
  addZoneButton: '新增區域',
  deleteZoneWarning: (name, tableCount) =>
    `確定刪除「${name}」？此區目前有 ${tableCount} 張桌位，刪除後桌位與禁放區將一併移除。`,
  keepAtLeastOneZone: '至少需保留一個區域',
  moveZoneUp: '上移區域',
  moveZoneDown: '下移區域',
  dragToReorderZones: '按住拖曳調整順序',
  deleteZoneAria: '刪除此區域',
  confirmDelete: '確認刪除',
  removeFixtureAria: '移除此固定設施',
  doneButton: '完成',
};

const en: Translations = {
  documentTitle: 'Larder Host — Dining Room Floor Map & Waitlist',
  brand: 'Larder Host',
  navAriaLabel: 'Dining room sections',
  zones: {
    main: 'Main Dining',
    patio: 'Patio',
    bar: 'Bar & Lounge',
  },
  shiftLogTab: 'Shift Log',
  addWalkIn: 'Add Guest',
  switchLanguageAria: 'Switch language',
  manageZones: 'Manage Areas',

  filterTablesAria: 'Filter tables by status',
  filterAll: 'All',
  statusOpen: 'Open',
  statusReserved: 'Reserved',
  statusSeated: 'Seated',
  statusClearing: 'Clearing',
  statusCheckDue: 'Check due',
  statusOverdue: 'Overdue',
  shortDue: 'Due',
  shortOver: 'Over',
  coversSummary: (seated, total) => `${seated} / ${total} Covers`,
  editFloor: 'Edit Floor',
  doneEditing: 'Done Editing',

  seatBannerPrefix: 'Select an open table to seat',
  reserveBannerPrefix: 'Select an open table to hold for',
  guestUnit: (count) => `${count} ${count === 1 ? 'guest' : 'guests'}`,
  cancel: 'Cancel',
  clickGridToPlace: 'Click grid to place:',
  blockedZoneTool: 'No-Placement Zone',
  blockedZoneHint: 'Click or drag empty cells to paint or clear restricted zones (pillars, aisles)',
  blockedZoneCellLabel: 'Blocked',
  clearBlockedZones: 'Clear Zone Blocks',
  dragToReposition: 'Drag tables to move',
  footprintPlace: 'Place',
  footprintBlocked: 'Blocked',
  bestFit: 'Best fit',
  seatHere: 'Seat here',
  holdHere: 'Hold table',
  legendOpen: 'Open',
  legendReserved: 'Reserved',
  legendSeated: 'Seated',
  legendClearingOrDue: 'Clearing',
  legendOverdue: 'Due / Overdue',
  legendBlocked: 'No-placement',
  hintEditMode: 'Select a table to edit · Drag with No-Placement Zone to block cells',
  hintServiceMode:
    'Click table to manage · Double-click to cycle · Drag waitlist or bookings onto open tables',
  tableAria: (label, capacity, status, partyName) =>
    `Table ${label}, ${capacity} seats, ${status}${partyName ? `, ${partyName}` : ''}`,
  seatShort: (capacity) => `${capacity}p`,

  fixtures: {
    'fix-main-host': 'Host Stand',
    'fix-main-kitchen': 'Kitchen Pass',
    'fix-main-window': 'Street Windows',
    'fix-patio-entry': 'Dining Room Doors',
    'fix-patio-planters': 'Courtyard Wall & Heaters',
    'fix-bar-counter': 'Main Bar Counter',
    'fix-bar-entry': 'Front Entry',
  },

  templates: {
    '2-round': '2-Top Round',
    '4-square': '4-Top Square',
    '4-booth': '4-Top Booth',
    '6-rect': '6-Top Rect',
    '8-rect': '8-Top Banquet',
    '2-square': '2-Top High-Top',
  },

  tableField: 'Table',
  seatsField: 'Seats',
  seatsOption: (count) => `${count} seats`,
  styleField: 'Style',
  shapes: {
    round: 'Round',
    square: 'Square',
    rect: 'Rectangle',
    booth: 'Booth',
  },
  turnTargetField: 'Turn target',
  minutesUnit: (m) => `${m} min`,
  rotate: 'Rotate',
  removeTable: 'Remove Table',
  closeTableEditorAria: 'Close table editor',
  closeInspectorAria: 'Close inspector',
  tableStatusAria: 'Table status',
  seatedAt: (time) => `Seated ${time}`,
  elapsedSuffix: (time) => `${time} elapsed`,
  clearingElapsed: (time) => `Clearing ${time}`,
  walkInNamePlaceholder: 'Walk-in name (optional)',
  partySizeAria: 'Party size',
  seatWalkIn: 'Seat Walk-In',
  fromWaitlist: 'From waitlist:',
  partyField: 'Party:',
  coversField: 'Covers:',
  notesField: 'Notes:',
  addNotePlaceholder: 'Add note...',
  markClearing: 'Mark Clearing',
  clearAndReopen: 'Clear & Reopen',
  clearingDescription:
    'Table is currently being bussed and reset. Mark open once ready for the next party.',
  markTableOpen: 'Mark Table Open',
  defaultWalkInName: 'Walk-in',
  defaultReservedName: 'Reserved Guest',
  reservedForTime: (time) => `Reserved ${time}`,
  reserveTimeField: 'Time:',
  holdTableQuick: 'Hold Reserved',
  checkInAndSeat: 'Check In & Seat',
  releaseReservation: 'Release to Open',

  waitlistAria: 'Unified waitlist and reservations board',
  waitlistTitle: 'Waitlist & Bookings',
  queueTypeFilterAria: 'Filter by guest type',
  waitlistTabLabel: 'Walk-In',
  reservationsTabLabel: 'Reserved',
  addReservation: 'Add Booking',
  addGuestTitle: 'Add Walk-In or Booking',
  entryKindWalkIn: 'Walk-In Waitlist',
  entryKindReservation: 'Reservation',
  editReservationTitle: 'Edit Reservation',
  addReservationTitle: 'New Reservation',
  reservationTimeLabel: 'Reservation Time',
  assignedTableLabel: 'Hold Table (optional)',
  unassignedTable: 'Unassigned',
  heldAtTable: (label) => `Held at ${label}`,
  holdTableAction: 'Hold Table',
  changeTableAction: 'Move Hold',
  checkInAction: 'Check In',
  emptyQueueTitle: 'No walk-ins or reservations',
  emptyQueueDesc: 'Add walk-in parties or upcoming bookings to manage them together.',
  emptyReservationsTitle: 'No upcoming reservations',
  emptyReservationsDesc: 'Add reservations to hold tables ahead of time and check guests in.',
  searchReservationsPlaceholder: 'Search guest, phone, or note...',
  searchQueuePlaceholder: 'Search guest, phone, time, or note...',
  partiesCount: (count) => `${count} ${count === 1 ? 'party' : 'parties'}`,
  guestsCount: (count) => `${count} ${count === 1 ? 'guest' : 'guests'}`,
  filterByPartySizeAria: 'Filter by party size',
  searchWaitlistPlaceholder: 'Search guest or note...',
  searchWaitlistAria: 'Search waitlist',
  sortWaitlistAria: 'Sort waitlist',
  sortLongestWait: 'Longest wait',
  sortQuoteDue: 'Quote due',
  sortPartySize: 'Party size',
  emptyWaitlistTitle: 'No walk-in parties waiting',
  emptyWaitlistDesc:
    'Add walk-in guests to track wait times and match them to open tables.',
  emptyFilteredTitle: 'No parties match this filter',
  emptyFilteredDesc: 'Try another party size bracket or clear your search query.',
  resetFilters: 'Reset Filters',
  quotedMin: (m) => `Quoted ${m}m`,
  overQuote: 'Over quote',
  zonePrefSuffix: (zoneLabel) => `${zoneLabel} pref`,
  pagedJustNow: 'Paged just now',
  pagedAgo: (m) => `Paged ${m}m ago`,
  cancelSelect: 'Cancel Select',
  seatAction: 'Seat',
  quickSeat: (tableLabel) => `Quick ${tableLabel}`,
  quickSeatTitle: (tableLabel, zoneLabel, capacity) =>
    `Seat directly at ${tableLabel} (${zoneLabel}, ${capacity} seats)`,
  clearPagedTitle: 'Clear paged status',
  markPagedTitle: 'Mark guest notified / paged',
  editPartyTitle: 'Edit details',
  removePartyTitle: 'Remove entry',
  sizeBracketLabels: {
    all: 'All',
    '1-2': '1–2',
    '3-4': '3–4',
    '5-6': '5–6',
    '7+': '7+',
  },

  editWalkInTitle: 'Edit Walk-In Party',
  addWalkInTitle: 'Add Walk-In Party',
  closeModalAria: 'Close modal',
  guestNameLabel: 'Guest Name',
  guestNamePlaceholder: 'e.g. Jordan Lee',
  phoneLabel: 'Phone (optional)',
  partySizeLabel: 'Party Size',
  customPartySizeAria: 'Custom party size',
  sectionPrefLabel: 'Section Preference',
  anyArea: 'Any Area',
  quotedWaitLabel: 'Quoted Wait',
  floorEstimate: (m) => `Floor estimate: ~${m}m`,
  seatingNotesLabel: 'Seating Notes',
  seatingNotesPlaceholder: 'High chair, celebration, dietary notes...',
  quickNotes: ['Booth pref', 'High chair', 'Birthday', 'Allergy', 'Window'],
  saveChanges: 'Save Changes',
  addToWaitlist: 'Add to Waitlist',
  saveReservation: 'Save Reservation',

  shiftLogTitle: 'Shift Activity & Turn Ledger',
  shiftLogSubtitle:
    'Chronological record of reservations, seated parties, completed table turns, and waitlist updates across all dining areas.',
  resetDemoService: 'Reset Demo Service',
  confirmResetDemo: 'Confirm Reset All?',
  activeCovers: 'Active Covers',
  completedTurns: 'Completed Turns',
  avgDiningTurn: 'Avg Dining Turn',
  avgSeatedWait: 'Avg Seated Wait',
  filterShiftLogAria: 'Filter shift log by event type',
  logFilterAll: 'All Events',
  logFilterSeated: 'Seated',
  logFilterReserved: 'Reserved',
  logFilterCleared: 'Turns Completed',
  logFilterRemoved: 'Removed',
  searchLogPlaceholder: 'Search guest or table...',
  searchLogAria: 'Search shift log',
  emptyLog: 'No shift activity matches the current filter.',
  colTime: 'Time',
  colEvent: 'Event',
  colGuest: 'Guest',
  colCovers: 'Covers',
  colTable: 'Table',
  colNotes: 'Notes',
  colDuration: 'Duration',
  eventSeated: 'Seated',
  eventReserved: 'Reserved',
  eventTurned: 'Turned',
  eventRemoved: 'Removed',
  shortMin: (m) => `${m}m`,

  logDetailMovedClearing: 'Moved to clearing after dining',
  logDetailTurnReopened: 'Turn completed · table reopened',
  logDetailDirectWalkIn: 'Walk-in seated directly on floor',
  logDetailReservedTable: (time) => `Table held for ${time} reservation`,
  logDetailReservationCheckedIn: (time) => `${time} reservation checked in`,
  logDetailReservationCancelled: (time) => `${time} reservation cancelled`,
  logDetailSeatedFromWaitlist: (waitedMin) => `Seated from waitlist after ${waitedMin}m wait`,
  logDetailRemovedFromWaitlist: (waitedMin) => `Removed from waitlist after ${waitedMin}m`,

  toastSeated: (guest, table, zone) => `Seated ${guest} at ${table} (${zone})`,
  toastReserved: (guest, table, time) => `Held ${table} for ${guest} (${time})`,
  toastCheckedIn: (guest, table) => `Checked in ${guest} at ${table}`,
  toastMarkedClearing: (table) => `${table} marked for clearing`,
  toastMarkedOpen: (table) => `${table} reset and open`,
  toastZoneAdded: (name) => `Added area "${name}"`,
  toastZoneRemoved: (name) => `Removed area "${name}"`,

  zoneManagerTitle: 'Configure Dining Areas',
  zoneManagerSubtitle:
    'Add, rename, reorder, or remove areas to match your actual restaurant layout and customize table prefixes.',
  zoneNameCol: 'Area Name',
  zonePrefixCol: 'Table Prefix',
  zoneTablesCount: (count) => `${count} ${count === 1 ? 'table' : 'tables'}`,
  addNewZoneTitle: 'Add New Area',
  newZoneNamePlaceholder: 'e.g. 1F Main, 2F Window, Private Room',
  newZonePrefixPlaceholder: 'e.g. A, V, 2F-',
  zoneQuickSuggestions: [
    '1F Main',
    '2F Upstairs',
    'Private Room',
    'Window',
    'Counter Bar',
    'Terrace',
  ],
  fixturePresetLabel: 'Starting Fixtures',
  fixturePresetBlank: 'Blank Floor',
  fixturePresetDining: 'Standard (Host + Kitchen)',
  fixturePresetBar: 'Bar Layout (Counter + Entry)',
  addZoneButton: 'Add Area',
  deleteZoneWarning: (name, tableCount) =>
    `Delete "${name}"? Its ${tableCount} ${tableCount === 1 ? 'table' : 'tables'} and blocked cells will also be removed.`,
  keepAtLeastOneZone: 'At least one area is required',
  moveZoneUp: 'Move area up',
  moveZoneDown: 'Move area down',
  dragToReorderZones: 'Drag to reorder',
  deleteZoneAria: 'Delete area',
  confirmDelete: 'Confirm Delete',
  removeFixtureAria: 'Remove fixture',
  doneButton: 'Done',
};

const DICTIONARIES: Record<Locale, Translations> = {
  'zh-TW': zhTW,
  en,
};

const SEEDED_ZH_TW_MAP: Record<string, string> = {
  'Anniversary dessert': '週年紀念甜點',
  'Sparkling water': '氣泡水',
  'Check dropped': '已送上帳單',
  'Nut allergy (1 guest)': '堅果過敏（1位）',
  'Wine pairing': '餐酒搭配',
  'Near heater': '靠近暖爐',
  'Cocktails & small plates': '調酒與小點',
  'Booth preferred': '偏好沙發座',
  'First available': '有空位即可',
  'Birthday celebration': '慶生聚餐',
  'High-top ok': '可接受高腳桌',
  'High chair needed': '需要兒童椅',
  'Celebrating graduation': '畢業慶祝',
  'Birthday cake in fridge': '生日蛋糕寄放冰箱',
  'Quiet corner preferred': '偏好安靜角落',
  'Anniversary dinner': '週年晚餐',
  'Wine list ready': '預先準備酒單',
  'Seated from waitlist after 12m wait': '候位 12 分鐘後入座',
  'Walk-in seated directly at bar high-top': '現場客直接安排吧檯高腳桌',
  'Turn completed · table reopened': '完成翻桌 · 桌位已重新開放',
  'Cancelled from waitlist after 18m': '等候 18 分鐘後取消候位',
};

interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  t: Translations;
  translateSeededText: (text: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function loadInitialLocale(): Locale {
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === 'zh-TW' || saved === 'en') {
      return saved;
    }
  } catch {
    // Ignore storage access issues
  }
  return 'zh-TW';
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useState<Locale>(() => loadInitialLocale());

  useEffect(() => {
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Ignore storage quota issues
    }
    document.documentElement.lang = locale;
    document.title = DICTIONARIES[locale].documentTitle;
  }, [locale]);

  const toggleLocale = () => {
    setLocale((prev) => (prev === 'zh-TW' ? 'en' : 'zh-TW'));
  };

  const translateSeededText = (text: string): string => {
    if (locale === 'zh-TW' && SEEDED_ZH_TW_MAP[text]) {
      return SEEDED_ZH_TW_MAP[text];
    }
    return text;
  };

  return (
    <I18nContext.Provider
      value={{
        locale,
        setLocale,
        toggleLocale,
        t: DICTIONARIES[locale],
        translateSeededText,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return ctx;
}

export function getZoneDisplayName(zone: FloorZone, t: Translations): string {
  if (zone.name.trim()) return zone.name.trim();
  if (zone.defaultKey && t.zones[zone.defaultKey]) {
    return t.zones[zone.defaultKey];
  }
  return zone.id;
}

export function getZoneNameById(
  zoneId: ZoneId,
  zones: FloorZone[],
  t: Translations
): string {
  const found = zones.find((z) => z.id === zoneId);
  if (found) return getZoneDisplayName(found, t);
  if (zoneId === 'main' || zoneId === 'patio' || zoneId === 'bar') {
    return t.zones[zoneId];
  }
  return zoneId;
}

const FIXTURE_LABEL_ZH_MAP: Record<string, string> = {
  'Host Stand': '帶位台',
  'Kitchen Pass': '出餐口',
  'Street Windows': '臨街窗景',
  'Dining Room Doors': '室內連通門',
  'Courtyard Wall & Heaters': '庭院植栽與暖爐',
  'Main Bar Counter': '主吧檯',
  'Front Entry': '大門入口',
};

export function getFixtureLabel(
  fixture: FloorFixture,
  locale: Locale,
  t: Translations
): string {
  if (t.fixtures[fixture.id]) return t.fixtures[fixture.id];
  if (locale === 'zh-TW' && FIXTURE_LABEL_ZH_MAP[fixture.label]) {
    return FIXTURE_LABEL_ZH_MAP[fixture.label];
  }
  return fixture.label;
}
