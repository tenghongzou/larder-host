import React, { useState } from 'react';
import { getZoneDisplayName, useI18n } from '../i18n';
import { FixturePreset, FloorTable, FloorZone, ZoneId } from '../types';
import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2, X } from 'lucide-react';

interface ZoneManagerModalProps {
  isOpen: boolean;
  zones: FloorZone[];
  tables: FloorTable[];
  onClose: () => void;
  onUpdateZone: (
    zoneId: ZoneId,
    patch: Partial<Pick<FloorZone, 'name' | 'tablePrefix'>>
  ) => void;
  onReorderZone: (zoneId: ZoneId, direction: 'up' | 'down') => void;
  onMoveZone: (zoneId: ZoneId, toIndex: number) => void;
  onAddZone: (data: {
    name: string;
    tablePrefix: string;
    fixturePreset: FixturePreset;
  }) => void;
  onDeleteZone: (zoneId: ZoneId) => void;
}

const DEFAULT_PREFIXES = ['A', 'B', 'C', 'D', 'V', 'S', 'G', 'M'];

function suggestPrefix(existingZones: FloorZone[], name: string): string {
  const trimmed = name.trim();
  if (/^1[fF]|一樓/.test(trimmed)) return '1F-';
  if (/^2[fF]|二樓/.test(trimmed)) return '2F-';
  if (/包廂|private|vip/i.test(trimmed)) return 'V';
  if (/吧檯|bar|counter/i.test(trimmed)) return 'B';
  if (/戶外|露台|騎樓|patio|terrace/i.test(trimmed)) return 'P';
  if (/窗|window/i.test(trimmed)) return 'W';
  const used = new Set(existingZones.map((z) => z.tablePrefix.toUpperCase()));
  return DEFAULT_PREFIXES.find((p) => !used.has(p)) ?? 'Z';
}

export function ZoneManagerModal({
  isOpen,
  zones,
  tables,
  onClose,
  onUpdateZone,
  onReorderZone,
  onMoveZone,
  onAddZone,
  onDeleteZone,
}: ZoneManagerModalProps) {
  const { t } = useI18n();
  const [newName, setNewName] = useState('');
  const [newPrefix, setNewPrefix] = useState('');
  const [prefixTouched, setPrefixTouched] = useState(false);
  const [fixturePreset, setFixturePreset] = useState<FixturePreset>('blank');
  const [confirmDeleteId, setConfirmDeleteId] = useState<ZoneId | null>(null);

  const [draggingZoneId, setDraggingZoneId] = useState<ZoneId | null>(null);
  const [dropIndicator, setDropIndicator] = useState<{
    targetId: ZoneId;
    position: 'before' | 'after';
  } | null>(null);
  const [nameDrafts, setNameDrafts] = useState<Record<ZoneId, string>>({});

  if (!isOpen) return null;

  const tableCountByZone = new Map<ZoneId, number>();
  for (const tb of tables) {
    tableCountByZone.set(tb.zone, (tableCountByZone.get(tb.zone) ?? 0) + 1);
  }

  const handleNewNameChange = (val: string) => {
    setNewName(val);
    if (!prefixTouched) {
      setNewPrefix(suggestPrefix(zones, val));
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = newName.trim();
    if (!cleanedName) return;
    const cleanedPrefix = (
      newPrefix.trim() || suggestPrefix(zones, cleanedName)
    )
      .toUpperCase()
      .slice(0, 4);

    onAddZone({
      name: cleanedName,
      tablePrefix: cleanedPrefix,
      fixturePreset,
    });
    setNewName('');
    setNewPrefix('');
    setPrefixTouched(false);
    setFixturePreset('blank');
  };

  const handleRowMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const isInteractiveChild = Boolean(target.closest('input, button[data-no-drag]'));
    e.currentTarget.draggable = !isInteractiveChild;
  };

  const handleRowDragStart = (e: React.DragEvent<HTMLDivElement>, zoneId: ZoneId) => {
    setDraggingZoneId(zoneId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('application/x-larder-zone', zoneId);
    e.dataTransfer.setData('text/plain', zoneId);
  };

  const handleRowDragOver = (e: React.DragEvent<HTMLDivElement>, targetId: ZoneId) => {
    if (!draggingZoneId || draggingZoneId === targetId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const rect = e.currentTarget.getBoundingClientRect();
    const position: 'before' | 'after' =
      e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';

    if (
      !dropIndicator ||
      dropIndicator.targetId !== targetId ||
      dropIndicator.position !== position
    ) {
      setDropIndicator({ targetId, position });
    }
  };

  const handleRowDrop = (e: React.DragEvent<HTMLDivElement>, targetId: ZoneId) => {
    e.preventDefault();
    const draggedId =
      e.dataTransfer.getData('application/x-larder-zone') || draggingZoneId;
    if (!draggedId || draggedId === targetId) {
      setDraggingZoneId(null);
      setDropIndicator(null);
      return;
    }

    const fromIndex = zones.findIndex((z) => z.id === draggedId);
    const targetIndex = zones.findIndex((z) => z.id === targetId);
    if (fromIndex !== -1 && targetIndex !== -1) {
      const rect = e.currentTarget.getBoundingClientRect();
      const dropAfter = e.clientY >= rect.top + rect.height / 2;
      let insertIndex = dropAfter ? targetIndex + 1 : targetIndex;
      if (fromIndex < insertIndex) {
        insertIndex -= 1;
      }
      if (insertIndex !== fromIndex) {
        onMoveZone(draggedId, insertIndex);
      }
    }

    setDraggingZoneId(null);
    setDropIndicator(null);
  };

  const handleRowDragEnd = (e: React.DragEvent<HTMLDivElement>) => {
    e.currentTarget.draggable = false;
    setDraggingZoneId(null);
    setDropIndicator(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="zone-manager-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#161D28]/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white border border-[#DCE1E8] rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-[#DCE1E8] flex items-start justify-between gap-4 shrink-0">
          <div>
            <h2 id="zone-manager-title" className="text-base font-bold text-[#161D28]">
              {t.zoneManagerTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 leading-relaxed">
              {t.zoneManagerSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeModalAria}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* Existing Zones List (Supports Mouse Drag-and-Drop Reordering) */}
          <div>
            <div className="flex items-center justify-between px-1 pb-1.5 text-[11px] font-medium text-slate-500">
              <div className="flex items-center gap-2">
                <span>{t.zoneNameCol}</span>
                <span className="text-slate-400 font-normal">
                  · {t.dragToReorderZones}
                </span>
              </div>
              <span className="pr-24">{t.zonePrefixCol}</span>
            </div>

            <div className="space-y-2">
              {zones.map((zone, idx) => {
                const displayName = getZoneDisplayName(zone, t);
                const count = tableCountByZone.get(zone.id) ?? 0;
                const isOnlyZone = zones.length <= 1;
                const isConfirming = confirmDeleteId === zone.id;
                const isDragging = draggingZoneId === zone.id;
                const showDropBefore =
                  dropIndicator?.targetId === zone.id &&
                  dropIndicator.position === 'before';
                const showDropAfter =
                  dropIndicator?.targetId === zone.id &&
                  dropIndicator.position === 'after';

                return (
                  <div
                    key={zone.id}
                    onMouseDown={handleRowMouseDown}
                    onDragStart={(e) => handleRowDragStart(e, zone.id)}
                    onDragOver={(e) => handleRowDragOver(e, zone.id)}
                    onDrop={(e) => handleRowDrop(e, zone.id)}
                    onDragEnd={handleRowDragEnd}
                    className={`relative rounded-lg border p-2.5 transition-all select-none ${
                      isDragging
                        ? 'opacity-40 border-dashed border-slate-400 bg-slate-100 cursor-grabbing'
                        : 'border-[#DCE1E8] bg-[#F8FAFC] hover:border-slate-300 cursor-grab'
                    }`}
                  >
                    {/* Crisp Top Insertion Indicator */}
                    {showDropBefore && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-[5px] left-1 right-1 h-0.5 bg-[#161D28] rounded-full z-10 flex items-center justify-between"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#161D28] -ml-0.5" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#161D28] -mr-0.5" />
                      </div>
                    )}

                    {/* Crisp Bottom Insertion Indicator */}
                    {showDropAfter && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-[5px] left-1 right-1 h-0.5 bg-[#161D28] rounded-full z-10 flex items-center justify-between"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#161D28] -ml-0.5" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#161D28] -mr-0.5" />
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      {/* Drag Grip Handle */}
                      <span
                        title={t.dragToReorderZones}
                        aria-hidden="true"
                        className="p-0.5 text-slate-400 hover:text-[#161D28] cursor-grab active:cursor-grabbing shrink-0"
                      >
                        <GripVertical className="w-4 h-4" />
                      </span>

                      {/* Keyboard/Click Reorder Arrows */}
                      <div className="flex flex-col gap-0.5 shrink-0">
                        <button
                          type="button"
                          data-no-drag="true"
                          disabled={idx === 0}
                          onClick={() => onReorderZone(zone.id, 'up')}
                          aria-label={t.moveZoneUp}
                          className="p-0.5 text-slate-400 hover:text-[#161D28] disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          data-no-drag="true"
                          disabled={idx === zones.length - 1}
                          onClick={() => onReorderZone(zone.id, 'down')}
                          aria-label={t.moveZoneDown}
                          className="p-0.5 text-slate-400 hover:text-[#161D28] disabled:opacity-25 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Zone Name Input */}
                      <input
                        type="text"
                        aria-label={t.zoneNameCol}
                        value={
                          nameDrafts[zone.id] !== undefined
                            ? nameDrafts[zone.id]
                            : displayName
                        }
                        maxLength={24}
                        onFocus={() => {
                          setNameDrafts((prev) => ({
                            ...prev,
                            [zone.id]: displayName,
                          }));
                        }}
                        onChange={(e) => {
                          const val = e.target.value;
                          setNameDrafts((prev) => ({ ...prev, [zone.id]: val }));
                          if (val.trim()) {
                            onUpdateZone(zone.id, { name: val });
                          }
                        }}
                        onBlur={() => {
                          const draft = nameDrafts[zone.id];
                          if (draft !== undefined && draft.trim()) {
                            onUpdateZone(zone.id, { name: draft.trim() });
                          }
                          setNameDrafts((prev) => {
                            const next = { ...prev };
                            delete next[zone.id];
                            return next;
                          });
                        }}
                        className="flex-1 min-w-0 px-2.5 py-1.5 text-sm font-medium text-[#161D28] bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#161D28] select-text cursor-text"
                      />

                      {/* Table Prefix Input */}
                      <input
                        type="text"
                        aria-label={t.zonePrefixCol}
                        value={zone.tablePrefix}
                        maxLength={4}
                        onChange={(e) =>
                          onUpdateZone(zone.id, {
                            tablePrefix: e.target.value.toUpperCase(),
                          })
                        }
                        className="w-16 px-2 py-1.5 text-xs font-mono font-semibold text-center text-[#161D28] bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-[#161D28] uppercase select-text cursor-text"
                      />

                      {/* Table count */}
                      <span className="w-12 text-right text-xs text-slate-500 font-mono tabular-nums shrink-0">
                        {t.zoneTablesCount(count)}
                      </span>

                      {/* Delete Trigger */}
                      <button
                        type="button"
                        data-no-drag="true"
                        disabled={isOnlyZone}
                        title={isOnlyZone ? t.keepAtLeastOneZone : t.deleteZoneAria}
                        aria-label={`${t.deleteZoneAria}: ${displayName}`}
                        onClick={() => {
                          if (count === 0) {
                            onDeleteZone(zone.id);
                          } else {
                            setConfirmDeleteId(isConfirming ? null : zone.id);
                          }
                        }}
                        className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-md disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Inline Delete Confirmation (when zone still contains tables) */}
                    {isConfirming && (
                      <div className="mt-2.5 pt-2.5 border-t border-rose-200/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-rose-800">
                          {t.deleteZoneWarning(displayName, count)}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            data-no-drag="true"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1 text-slate-600 bg-white border border-slate-200 rounded hover:bg-slate-50 cursor-pointer"
                          >
                            {t.cancel}
                          </button>
                          <button
                            type="button"
                            data-no-drag="true"
                            onClick={() => {
                              onDeleteZone(zone.id);
                              setConfirmDeleteId(null);
                            }}
                            className="px-2.5 py-1 font-medium text-white bg-rose-600 rounded hover:bg-rose-700 cursor-pointer"
                          >
                            {t.confirmDelete}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Add New Custom Zone Form */}
          <form
            onSubmit={handleAddSubmit}
            className="pt-4 border-t border-[#DCE1E8] space-y-3"
          >
            <h3 className="text-xs font-semibold text-[#161D28]">
              {t.addNewZoneTitle}
            </h3>

            {/* Quick Suggestion Chips */}
            <div className="flex flex-wrap gap-1.5">
              {t.zoneQuickSuggestions.map((label) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    setNewName(label);
                    setNewPrefix(suggestPrefix(zones, label));
                    setPrefixTouched(false);
                  }}
                  className="px-2.5 py-1 text-xs text-slate-600 bg-[#EEF1F5] hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
                >
                  + {label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-[1fr_92px] gap-2.5">
              <div>
                <label
                  htmlFor="new-zone-name"
                  className="block text-[11px] font-medium text-slate-600 mb-1"
                >
                  {t.zoneNameCol}
                </label>
                <input
                  id="new-zone-name"
                  type="text"
                  maxLength={24}
                  placeholder={t.newZoneNamePlaceholder}
                  value={newName}
                  onChange={(e) => handleNewNameChange(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#161D28]"
                />
              </div>
              <div>
                <label
                  htmlFor="new-zone-prefix"
                  className="block text-[11px] font-medium text-slate-600 mb-1"
                >
                  {t.zonePrefixCol}
                </label>
                <input
                  id="new-zone-prefix"
                  type="text"
                  maxLength={4}
                  placeholder={t.newZonePrefixPlaceholder}
                  value={newPrefix}
                  onChange={(e) => {
                    setNewPrefix(e.target.value.toUpperCase());
                    setPrefixTouched(true);
                  }}
                  className="w-full px-2.5 py-2 text-sm font-mono font-semibold text-center border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#161D28] uppercase"
                />
              </div>
            </div>

            <div>
              <span className="block text-[11px] font-medium text-slate-600 mb-1.5">
                {t.fixturePresetLabel}
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'blank', label: t.fixturePresetBlank },
                    { id: 'dining', label: t.fixturePresetDining },
                    { id: 'bar', label: t.fixturePresetBar },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFixturePreset(opt.id)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer text-center ${
                      fixturePreset === opt.id
                        ? 'bg-[#161D28] text-white border-[#161D28]'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-1 flex items-center justify-between gap-2">
              <button
                type="submit"
                disabled={!newName.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#161D28] rounded-lg hover:bg-[#232D3D] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                {t.addZoneButton}
              </button>

              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
              >
                {t.doneButton}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
