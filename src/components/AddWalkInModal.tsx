import React, { useEffect, useMemo, useState } from 'react';
import { estimateWaitMinutes } from '../data/initialData';
import { getZoneDisplayName, getZoneNameById, useI18n } from '../i18n';
import {
  FloorTable,
  FloorZone,
  ReservationEntry,
  WaitlistEntry,
  ZoneId,
} from '../types';
import { X } from 'lucide-react';

export type GuestEntryKind = 'walkin' | 'reservation';

interface AddWalkInModalProps {
  isOpen: boolean;
  initialKind: GuestEntryKind;
  editingEntry: WaitlistEntry | null;
  editingReservation: ReservationEntry | null;
  zones: FloorZone[];
  allTables: FloorTable[];
  waitlist: WaitlistEntry[];
  now: number;
  onClose: () => void;
  onSaveWalkIn: (data: {
    id?: string;
    guestName: string;
    partySize: number;
    phone: string;
    quotedMin: number;
    zonePref: ZoneId | 'any';
    notes: string;
  }) => void;
  onSaveReservation: (data: {
    id?: string;
    guestName: string;
    partySize: number;
    phone: string;
    timeStr: string;
    zonePref: ZoneId | 'any';
    assignedTableId: string | null;
    notes: string;
  }) => void;
}

const QUOTE_PRESETS = [5, 10, 15, 20, 30, 45, 60];
const TIME_PRESETS = ['18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00'];

export function AddWalkInModal({
  isOpen,
  initialKind,
  editingEntry,
  editingReservation,
  zones,
  allTables,
  waitlist,
  now,
  onClose,
  onSaveWalkIn,
  onSaveReservation,
}: AddWalkInModalProps) {
  const { locale, t } = useI18n();
  const [kind, setKind] = useState<GuestEntryKind>(initialKind);
  const [guestName, setGuestName] = useState('');
  const [partySize, setPartySize] = useState(2);
  const [phone, setPhone] = useState('');
  const [zonePref, setZonePref] = useState<ZoneId | 'any'>('any');
  const [quotedMin, setQuotedMin] = useState(15);
  const [quoteManuallySet, setQuoteManuallySet] = useState(false);
  const [timeStr, setTimeStr] = useState('19:30');
  const [assignedTableId, setAssignedTableId] = useState<string>('');
  const [notes, setNotes] = useState('');

  const isEditing = Boolean(editingEntry || editingReservation);

  const suggestedWait = useMemo(
    () => estimateWaitMinutes(partySize, zonePref, allTables, waitlist, now),
    [partySize, zonePref, allTables, waitlist, now]
  );

  const selectableTables = useMemo(() => {
    return allTables
      .filter(
        (tb) =>
          (tb.status === 'open' || tb.id === editingReservation?.assignedTableId) &&
          (zonePref === 'any' || tb.zone === zonePref) &&
          tb.capacity >= partySize
      )
      .sort((a, b) => {
        const diffA = a.capacity - partySize;
        const diffB = b.capacity - partySize;
        if (diffA !== diffB) return diffA - diffB;
        return a.label.localeCompare(b.label);
      });
  }, [allTables, editingReservation?.assignedTableId, zonePref, partySize]);

  useEffect(() => {
    if (!isOpen) return;
    if (editingReservation) {
      setKind('reservation');
      setGuestName(editingReservation.guestName);
      setPartySize(editingReservation.partySize);
      setPhone(editingReservation.phone);
      setZonePref(editingReservation.zonePref);
      setTimeStr(editingReservation.timeStr);
      setAssignedTableId(editingReservation.assignedTableId ?? '');
      setNotes(editingReservation.notes);
      setQuoteManuallySet(true);
    } else if (editingEntry) {
      setKind('walkin');
      setGuestName(editingEntry.guestName);
      setPartySize(editingEntry.partySize);
      setPhone(editingEntry.phone);
      setZonePref(editingEntry.zonePref);
      setQuotedMin(editingEntry.quotedMin);
      setQuoteManuallySet(true);
      setNotes(editingEntry.notes);
    } else {
      setKind(initialKind);
      setGuestName('');
      setPartySize(initialKind === 'reservation' ? 4 : 2);
      setPhone('');
      setZonePref('any');
      setQuoteManuallySet(false);
      setTimeStr('19:30');
      setAssignedTableId('');
      setNotes('');
    }
  }, [isOpen, initialKind, editingEntry, editingReservation]);

  useEffect(() => {
    if (isOpen && !isEditing && kind === 'walkin' && !quoteManuallySet) {
      setQuotedMin(suggestedWait);
    }
  }, [suggestedWait, isOpen, isEditing, kind, quoteManuallySet]);

  useEffect(() => {
    if (
      isOpen &&
      kind === 'reservation' &&
      assignedTableId &&
      !selectableTables.some((tb) => tb.id === assignedTableId)
    ) {
      setAssignedTableId('');
    }
  }, [isOpen, kind, assignedTableId, selectableTables]);

  if (!isOpen) return null;

  const handleAppendNote = (snippet: string) => {
    const sep = locale === 'zh-TW' ? '、' : ', ';
    setNotes((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return snippet;
      if (trimmed.toLowerCase().includes(snippet.toLowerCase())) return trimmed;
      return `${trimmed}${sep}${snippet}`;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) return;
    const clampedSize = Math.max(1, Math.min(20, partySize));

    if (kind === 'reservation') {
      onSaveReservation({
        id: editingReservation?.id,
        guestName: guestName.trim(),
        partySize: clampedSize,
        phone: phone.trim(),
        timeStr: timeStr || '19:30',
        zonePref,
        assignedTableId: assignedTableId || null,
        notes: notes.trim(),
      });
    } else {
      onSaveWalkIn({
        id: editingEntry?.id,
        guestName: guestName.trim(),
        partySize: clampedSize,
        phone: phone.trim(),
        quotedMin: Math.max(5, quotedMin),
        zonePref,
        notes: notes.trim(),
      });
    }
    onClose();
  };

  const modalTitle = editingReservation
    ? t.editReservationTitle
    : editingEntry
      ? t.editWalkInTitle
      : t.addGuestTitle;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="walkin-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#161D28]/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white border border-[#DCE1E8] rounded-xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#DCE1E8] flex items-center justify-between">
          <h2 id="walkin-modal-title" className="text-base font-bold text-[#161D28]">
            {modalTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeModalAria}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Unified Kind Switcher (when adding new guest) */}
          {!isEditing && (
            <div
              role="group"
              aria-label={t.queueTypeFilterAria}
              className="grid grid-cols-2 gap-1 p-1 bg-[#EEF1F5] rounded-lg"
            >
              <button
                type="button"
                onClick={() => setKind('walkin')}
                className={`py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                  kind === 'walkin'
                    ? 'bg-white text-[#161D28] shadow-xs'
                    : 'text-slate-600 hover:text-[#161D28]'
                }`}
              >
                {t.entryKindWalkIn}
              </button>
              <button
                type="button"
                onClick={() => setKind('reservation')}
                className={`py-1.5 text-xs font-semibold rounded-md transition-all cursor-pointer ${
                  kind === 'reservation'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-[#161D28]'
                }`}
              >
                {t.entryKindReservation}
              </button>
            </div>
          )}

          {/* Guest Name & Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="walkin-guest-name"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                {t.guestNameLabel}
              </label>
              <input
                id="walkin-guest-name"
                type="text"
                required
                autoFocus
                placeholder={t.guestNamePlaceholder}
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label
                htmlFor="walkin-phone"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                {t.phoneLabel}
              </label>
              <input
                id="walkin-phone"
                type="tel"
                placeholder={locale === 'zh-TW' ? '0912-345-678' : '(415) 555-0199'}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          {/* Party Size Quick Picker */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="walkin-party-size"
                className="text-xs font-medium text-slate-700"
              >
                {t.partySizeLabel}
              </label>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {t.guestUnit(partySize)}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPartySize(n)}
                  className={`flex-1 py-2 text-xs font-mono font-semibold rounded-lg border transition-colors tabular-nums cursor-pointer ${
                    partySize === n
                      ? 'bg-[#161D28] text-white border-[#161D28]'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {n}
                </button>
              ))}
              <input
                id="walkin-party-size"
                type="number"
                min={1}
                max={20}
                value={partySize}
                onChange={(e) => setPartySize(Math.max(1, Number(e.target.value)))}
                aria-label={t.customPartySizeAria}
                className="w-14 py-2 px-2 text-xs font-mono text-center tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          {/* Walk-In Specific: Quoted Wait Time OR Reservation Specific: Time & Table Hold */}
          {kind === 'walkin' ? (
            <>
              <div>
                <span className="block text-xs font-medium text-slate-700 mb-1.5">
                  {t.sectionPrefLabel}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setZonePref('any')}
                    className={`py-1.5 px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                      zonePref === 'any'
                        ? 'bg-[#161D28] text-white border-[#161D28]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {t.anyArea}
                  </button>
                  {zones.map((z) => (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => setZonePref(z.id)}
                      className={`py-1.5 px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                        zonePref === z.id
                          ? 'bg-[#161D28] text-white border-[#161D28]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {getZoneDisplayName(z, t)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-medium text-slate-700">
                    {t.quotedWaitLabel}
                  </span>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {t.floorEstimate(suggestedWait)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {QUOTE_PRESETS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setQuotedMin(m);
                        setQuoteManuallySet(true);
                      }}
                      className={`flex-1 py-1.5 text-xs font-mono font-medium rounded-lg border transition-colors tabular-nums cursor-pointer ${
                        quotedMin === m
                          ? 'bg-[#161D28] text-white border-[#161D28]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {t.shortMin(m)}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="res-time"
                    className="text-xs font-medium text-slate-700"
                  >
                    {t.reservationTimeLabel}
                  </label>
                  <input
                    id="res-time"
                    type="time"
                    required
                    value={timeStr}
                    onChange={(e) => setTimeStr(e.target.value)}
                    className="px-2 py-0.5 text-xs font-mono tabular-nums border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  {TIME_PRESETS.map((tm) => (
                    <button
                      key={tm}
                      type="button"
                      onClick={() => setTimeStr(tm)}
                      className={`flex-1 py-1.5 px-1.5 text-xs font-mono font-medium rounded-lg border transition-colors tabular-nums cursor-pointer whitespace-nowrap ${
                        timeStr === tm
                          ? 'bg-indigo-700 text-white border-indigo-700'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {tm}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="res-zone-pref"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    {t.sectionPrefLabel}
                  </label>
                  <select
                    id="res-zone-pref"
                    value={zonePref}
                    onChange={(e) => setZonePref(e.target.value as ZoneId | 'any')}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    <option value="any">{t.anyArea}</option>
                    {zones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {getZoneDisplayName(z, t)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="res-assigned-table"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    {t.assignedTableLabel}
                  </label>
                  <select
                    id="res-assigned-table"
                    value={assignedTableId}
                    onChange={(e) => setAssignedTableId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    <option value="">{t.unassignedTable}</option>
                    {selectableTables.map((tb) => (
                      <option key={tb.id} value={tb.id}>
                        {tb.label} · {getZoneNameById(tb.zone, zones, t)} (
                        {t.seatsOption(tb.capacity)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          {/* Notes */}
          <div>
            <label
              htmlFor="walkin-notes"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              {t.seatingNotesLabel}
            </label>
            <input
              id="walkin-notes"
              type="text"
              placeholder={t.seatingNotesPlaceholder}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {t.quickNotes.map((snippet) => (
                <button
                  key={snippet}
                  type="button"
                  onClick={() => handleAppendNote(snippet)}
                  className="px-2.5 py-1 text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
                >
                  + {snippet}
                </button>
              ))}
            </div>
          </div>

          {/* Submit Footer */}
          <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className={`px-4 py-2 text-sm font-medium text-white rounded-lg cursor-pointer transition-colors ${
                kind === 'reservation'
                  ? 'bg-indigo-700 hover:bg-indigo-800'
                  : 'bg-[#161D28] hover:bg-[#232D3D]'
              }`}
            >
              {isEditing
                ? t.saveChanges
                : kind === 'reservation'
                  ? t.saveReservation
                  : t.addToWaitlist}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
