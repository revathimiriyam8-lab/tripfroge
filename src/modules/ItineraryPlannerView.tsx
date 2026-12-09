/** Day-by-day itinerary planner with drag-and-drop timeline ordering. */
import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Clock,
  GripVertical,
  MapPin,
  Pencil,
  Plus,
  Route,
  Trash2,
  X,
} from 'lucide-react';
import {
  createId,
  formatDateRange,
  getDateForTripDay,
  getTripDayCount,
} from '../storage/workspaceStorage';
import {
  ItineraryItem,
  TRANSIT_MODES,
  TransitMode,
  Trip,
} from '../types/travel';

interface ItineraryPlannerViewProps {
  trip: Trip | null;
  items: ItineraryItem[];
  onAddItem: (item: ItineraryItem) => void;
  onUpdateItem: (item: ItineraryItem) => void;
  onDeleteItem: (itemId: string) => void;
  onReorderItems: (tripId: string, updatedItems: ItineraryItem[]) => void;
}

export function ItineraryPlannerView({
  trip,
  items,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onReorderItems,
}: ItineraryPlannerViewProps) {
  const [selectedDay, setSelectedDay] = useState<number | 'all'>('all');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<string | null>(null);

  // Form state
  const [dayIndex, setDayIndex] = useState(1);
  const [itemType, setItemType] = useState<'activity' | 'segment'>('activity');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('11:00');
  const [transitMode, setTransitMode] = useState<TransitMode>('Train');
  const [transitReference, setTransitReference] = useState('');
  const [notes, setNotes] = useState('');

  if (!trip) {
    return (
      <div className="bg-white border border-[#E3DACB] rounded-xl p-10 text-center text-sm text-[#4D5953]">
        Select or create a trip first to build its day-by-day itinerary.
      </div>
    );
  }

  const totalDays = getTripDayCount(trip.startDate, trip.endDate);
  const dayNumbers = Array.from({ length: totalDays }, (_, i) => i + 1);
  const visibleDays = selectedDay === 'all' ? dayNumbers : [selectedDay];

  const getItemsForDay = (day: number) =>
    items
      .filter((i) => i.dayIndex === day)
      .sort((a, b) => a.order - b.order);

  const openAddForm = (day: number, type: 'activity' | 'segment' = 'activity') => {
    setEditingId(null);
    setDayIndex(day);
    setItemType(type);
    setTitle('');
    setLocation('');
    setStartTime('09:30');
    setEndTime('11:30');
    setTransitMode('Train');
    setTransitReference('');
    setNotes('');
    setShowForm(true);
  };

  const openEditForm = (item: ItineraryItem) => {
    setEditingId(item.id);
    setDayIndex(item.dayIndex);
    setItemType(item.itemType);
    setTitle(item.title);
    setLocation(item.location);
    setStartTime(item.startTime);
    setEndTime(item.endTime);
    setTransitMode(item.transitMode ?? 'Train');
    setTransitReference(item.transitReference ?? '');
    setNotes(item.notes);
    setShowForm(true);
  };

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;

    const existing = editingId ? items.find((i) => i.id === editingId) : null;
    const targetDayCount = items.filter((i) => i.dayIndex === dayIndex).length;

    const record: ItineraryItem = {
      id: existing ? existing.id : createId('itin'),
      tripId: trip.id,
      dayIndex,
      order: existing && existing.dayIndex === dayIndex ? existing.order : targetDayCount,
      itemType,
      title: title.trim(),
      location: location.trim(),
      startTime,
      endTime,
      notes: notes.trim(),
      transitMode: itemType === 'segment' ? transitMode : undefined,
      transitReference: itemType === 'segment' ? transitReference.trim() : undefined,
    };

    if (existing) {
      onUpdateItem(record);
    } else {
      onAddItem(record);
    }
    setShowForm(false);
  };

  const renormalizeOrders = (nextItems: ItineraryItem[]) => {
    const byDay = new Map<number, ItineraryItem[]>();
    for (const item of nextItems) {
      const list = byDay.get(item.dayIndex) ?? [];
      list.push(item);
      byDay.set(item.dayIndex, list);
    }
    const normalized: ItineraryItem[] = [];
    for (const [, list] of byDay.entries()) {
      list
        .sort((a, b) => a.order - b.order)
        .forEach((item, idx) => {
          normalized.push({ ...item, order: idx });
        });
    }
    onReorderItems(trip.id, normalized);
  };

  const moveItemWithinDay = (itemId: string, direction: -1 | 1) => {
    const current = items.find((i) => i.id === itemId);
    if (!current) return;
    const dayList = getItemsForDay(current.dayIndex);
    const idx = dayList.findIndex((i) => i.id === itemId);
    const swapIdx = idx + direction;
    if (swapIdx < 0 || swapIdx >= dayList.length) return;

    const reorderedDay = [...dayList];
    const [moved] = reorderedDay.splice(idx, 1);
    reorderedDay.splice(swapIdx, 0, moved);

    const updatedDay = reorderedDay.map((it, order) => ({ ...it, order }));
    const others = items.filter((i) => i.dayIndex !== current.dayIndex);
    onReorderItems(trip.id, [...others, ...updatedDay]);
  };

  const handleDropOnItem = (targetItem: ItineraryItem) => {
    if (!draggedId || draggedId === targetItem.id) {
      setDraggedId(null);
      setDragOverTarget(null);
      return;
    }
    const sourceItem = items.find((i) => i.id === draggedId);
    if (!sourceItem) return;

    const remaining = items.filter((i) => i.id !== draggedId);
    const targetDayList = remaining
      .filter((i) => i.dayIndex === targetItem.dayIndex)
      .sort((a, b) => a.order - b.order);

    const insertIdx = targetDayList.findIndex((i) => i.id === targetItem.id);
    const movedItem: ItineraryItem = {
      ...sourceItem,
      dayIndex: targetItem.dayIndex,
    };
    targetDayList.splice(insertIdx >= 0 ? insertIdx : targetDayList.length, 0, movedItem);

    const updatedTargetDay = targetDayList.map((it, idx) => ({ ...it, order: idx }));
    const otherDays = remaining.filter((i) => i.dayIndex !== targetItem.dayIndex);
    renormalizeOrders([...otherDays, ...updatedTargetDay]);
    setDraggedId(null);
    setDragOverTarget(null);
  };

  const handleDropOnDayContainer = (targetDay: number) => {
    if (!draggedId) return;
    const sourceItem = items.find((i) => i.id === draggedId);
    if (!sourceItem) return;

    const remaining = items.filter((i) => i.id !== draggedId);
    const targetDayList = remaining
      .filter((i) => i.dayIndex === targetDay)
      .sort((a, b) => a.order - b.order);

    targetDayList.push({ ...sourceItem, dayIndex: targetDay, order: targetDayList.length });
    const updatedTargetDay = targetDayList.map((it, idx) => ({ ...it, order: idx }));
    const otherDays = remaining.filter((i) => i.dayIndex !== targetDay);
    renormalizeOrders([...otherDays, ...updatedTargetDay]);
    setDraggedId(null);
    setDragOverTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#74807A]">
            {trip.destinationName} · {formatDateRange(trip.startDate, trip.endDate)}
          </p>
          <h1 className="text-2xl font-semibold text-[#1C2420] mt-0.5">
            Itinerary Planner — {trip.title}
          </h1>
          <p className="text-xs text-[#74807A] mt-1">
            Drag items by the handle to reorder within a day or drop onto another day section.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => openAddForm(selectedDay === 'all' ? 1 : selectedDay, 'segment')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1C2420] bg-[#F2EBE0] hover:bg-[#E7DEC9] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Route className="w-3.5 h-3.5 text-[#C46243]" />
            Add Travel Segment
          </button>
          <button
            type="button"
            onClick={() => openAddForm(selectedDay === 'all' ? 1 : selectedDay, 'activity')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1F4E3D] hover:bg-[#15382B] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Activity
          </button>
        </div>
      </div>

      {/* Day Filter Bar (Interactive drop targets too!) */}
      <div className="bg-white border border-[#E3DACB] rounded-xl p-2 flex items-center gap-1.5 overflow-x-auto">
        <button
          type="button"
          onClick={() => setSelectedDay('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            selectedDay === 'all'
              ? 'bg-[#1F4E3D] text-white'
              : 'text-[#4D5953] hover:bg-[#FAF6F0]'
          }`}
        >
          All {totalDays} Days
        </button>
        {dayNumbers.map((day) => {
          const count = items.filter((i) => i.dayIndex === day).length;
          const isDropHover = dragOverTarget === `tab-${day}`;
          return (
            <button
              key={day}
              type="button"
              onClick={() => setSelectedDay(day)}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverTarget(`tab-${day}`);
              }}
              onDragLeave={() => setDragOverTarget(null)}
              onDrop={(e) => {
                e.preventDefault();
                handleDropOnDayContainer(day);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isDropHover
                  ? 'bg-[#F9ECE7] text-[#A24A2E] ring-1 ring-[#C46243]'
                  : selectedDay === day
                  ? 'bg-[#1F4E3D] text-white'
                  : 'text-[#4D5953] hover:bg-[#FAF6F0]'
              }`}
            >
              Day {day} · {getDateForTripDay(trip.startDate, day)} ({count})
            </button>
          );
        })}
      </div>

      {/* Add / Edit Activity or Travel Segment Form */}
      {showForm && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#1F4E3D]/40 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#EFE8DC]">
            <h2 className="text-lg font-semibold text-[#1C2420]">
              {editingId ? 'Edit Schedule Item' : 'Add to Schedule'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1 text-[#74807A] hover:text-[#1C2420] cursor-pointer"
              aria-label="Close form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Entry Type</label>
              <select
                value={itemType}
                onChange={(e) => setItemType(e.target.value as 'activity' | 'segment')}
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              >
                <option value="activity">Activity / Sight</option>
                <option value="segment">Travel Segment</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Trip Day</label>
              <select
                value={dayIndex}
                onChange={(e) => setDayIndex(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              >
                {dayNumbers.map((d) => (
                  <option key={d} value={d}>
                    Day {d} ({getDateForTripDay(trip.startDate, d)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Start Time</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#DFD5C5] rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">End Time</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#DFD5C5] rounded-lg"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  itemType === 'segment'
                    ? 'e.g., Shinkansen Hikari to Okayama'
                    : 'e.g., Morning Architecture Walk'
                }
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#4D5953] mb-1">
                Location / Route
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={
                  itemType === 'segment'
                    ? 'Kyoto Station → Okayama Station'
                    : 'Neighborhood, address, or landmark'
                }
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              />
            </div>

            {itemType === 'segment' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#4D5953] mb-1">
                    Transit Mode
                  </label>
                  <select
                    value={transitMode}
                    onChange={(e) => setTransitMode(e.target.value as TransitMode)}
                    className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
                  >
                    {TRANSIT_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4D5953] mb-1">
                    Line / Carrier Reference
                  </label>
                  <input
                    type="text"
                    value={transitReference}
                    onChange={(e) => setTransitReference(e.target.value)}
                    placeholder="e.g., FR 9519 / Ferry #12"
                    className="w-full px-3 py-2 text-sm font-mono border border-[#DFD5C5] rounded-lg"
                  />
                </div>
              </>
            )}

            <div className={itemType === 'segment' ? 'md:col-span-2' : 'md:col-span-4'}>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Reservation tips, ticket pickup instructions, walking directions..."
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-[#EFE8DC]">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs font-medium text-[#4D5953] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-medium text-white bg-[#1F4E3D] hover:bg-[#15382B] rounded-lg cursor-pointer"
            >
              {editingId ? 'Update Item' : 'Add to Itinerary'}
            </button>
          </div>
        </form>
      )}

      {/* Day-by-Day Timelines */}
      <div className="space-y-6">
        {visibleDays.map((day) => {
          const dayItems = getItemsForDay(day);
          const isDayDropTarget = dragOverTarget === `day-${day}`;
          return (
            <section
              key={day}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverTarget !== `day-${day}`) setDragOverTarget(`day-${day}`);
              }}
              onDragLeave={() => setDragOverTarget(null)}
              onDrop={(e) => {
                e.preventDefault();
                handleDropOnDayContainer(day);
              }}
              className={`bg-white border rounded-xl transition-colors ${
                isDayDropTarget ? 'border-[#C46243] bg-[#F9ECE7]/30' : 'border-[#E3DACB]'
              }`}
            >
              <div className="px-5 py-4 border-b border-[#EFE8DC] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-baseline gap-3">
                  <h2 className="text-lg font-semibold text-[#1C2420]">Day {day}</h2>
                  <span className="font-mono text-xs tabular-nums text-[#74807A]">
                    {getDateForTripDay(trip.startDate, day)}
                  </span>
                  <span className="text-xs text-[#74807A]">
                    · {dayItems.length} {dayItems.length === 1 ? 'item' : 'items'}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => openAddForm(day, 'activity')}
                    className="font-medium text-[#1F4E3D] hover:underline cursor-pointer"
                  >
                    + Activity
                  </button>
                  <button
                    type="button"
                    onClick={() => openAddForm(day, 'segment')}
                    className="font-medium text-[#C46243] hover:underline cursor-pointer"
                  >
                    + Travel Segment
                  </button>
                </div>
              </div>

              {dayItems.length === 0 ? (
                <div className="px-5 py-7 text-center text-xs text-[#74807A]">
                  Open day — drag an item here or add your first activity or travel segment.
                </div>
              ) : (
                <div className="divide-y divide-[#EFE8DC]">
                  {dayItems.map((item, idx) => {
                    const isSegment = item.itemType === 'segment';
                    const isOver = dragOverTarget === `item-${item.id}`;
                    return (
                      <div
                        key={item.id}
                        draggable
                        onDragStart={(e) => {
                          setDraggedId(item.id);
                          e.dataTransfer.effectAllowed = 'move';
                        }}
                        onDragEnd={() => {
                          setDraggedId(null);
                          setDragOverTarget(null);
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setDragOverTarget(`item-${item.id}`);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleDropOnItem(item);
                        }}
                        className={`px-5 py-4 flex items-start gap-4 transition-colors ${
                          draggedId === item.id
                            ? 'opacity-45 bg-[#FAF6F0]'
                            : isOver
                            ? 'bg-[#E9F1ED]/60'
                            : isSegment
                            ? 'bg-[#FAF6F0]/75'
                            : 'bg-white hover:bg-[#FAF6F0]/40'
                        }`}
                      >
                        {/* Drag Handle */}
                        <div
                          className="pt-1 text-[#A49B8E] hover:text-[#1C2420] cursor-grab active:cursor-grabbing shrink-0"
                          title="Drag to reorder"
                        >
                          <GripVertical className="w-4 h-4" />
                        </div>

                        {/* Time Column */}
                        <div className="w-28 shrink-0 pt-0.5">
                          <div className="font-mono text-xs tabular-nums font-medium text-[#1C2420] flex items-center gap-1">
                            <Clock className="w-3 h-3 text-[#74807A] shrink-0" />
                            <span>
                              {item.startTime}
                              {item.endTime ? `–${item.endTime}` : ''}
                            </span>
                          </div>
                          <p
                            className={`text-[11px] mt-1 font-medium ${
                              isSegment ? 'text-[#C46243]' : 'text-[#1F4E3D]'
                            }`}
                          >
                            {isSegment ? `${item.transitMode || 'Transit'} segment` : 'Activity'}
                          </p>
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <h3 className="text-sm font-semibold text-[#1C2420]">{item.title}</h3>
                            {isSegment && item.transitReference && (
                              <span className="font-mono text-xs text-[#7D6D8F]">
                                · {item.transitReference}
                              </span>
                            )}
                          </div>
                          {item.location && (
                            <p className="text-xs text-[#4D5953] flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-[#74807A] shrink-0" />
                              <span>{item.location}</span>
                            </p>
                          )}
                          {item.notes && (
                            <p className="text-xs text-[#74807A] leading-relaxed">{item.notes}</p>
                          )}
                        </div>

                        {/* Reorder + Edit/Delete Controls */}
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveItemWithinDay(item.id, -1)}
                            aria-label="Move item up"
                            className="p-1.5 text-[#74807A] hover:text-[#1C2420] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === dayItems.length - 1}
                            onClick={() => moveItemWithinDay(item.id, 1)}
                            aria-label="Move item down"
                            className="p-1.5 text-[#74807A] hover:text-[#1C2420] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditForm(item)}
                            aria-label="Edit item"
                            className="p-1.5 text-[#74807A] hover:text-[#1F4E3D] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteItem(item.id)}
                            aria-label="Delete item"
                            className="p-1.5 text-[#74807A] hover:text-[#A24A2E] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
// ItineraryPlannerView: primary logic & state handlers [part 2/5]
// ItineraryPlannerView: edge cases, helpers & integration [part 3/5]
// ItineraryPlannerView: UI bindings & interactions [part 4/5]
// ItineraryPlannerView: advanced features & exports [part 5/5]
