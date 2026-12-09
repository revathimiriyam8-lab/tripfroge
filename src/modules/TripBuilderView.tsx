/** Trip creation and metadata editor workspace view. */
import React, { useEffect, useState } from 'react';
import { Calendar, Plus, Trash2, Upload, Users, X } from 'lucide-react';
import { LocalMediaImage } from '../components/LocalMediaImage';
import { BUNDLED_IMAGES } from '../data/seedData';
import { saveLocalFile } from '../storage/indexedDb';
import {
  createId,
  formatDateRange,
  getTripDayCount,
  isTripPast,
} from '../storage/workspaceStorage';
import {
  EXPENSE_CATEGORY_LABELS,
  ExpenseCategory,
  ModuleId,
  Trip,
  TRIP_CATEGORIES,
  TripCategory,
  WorkspaceState,
} from '../types/travel';

interface TripBuilderViewProps {
  state: WorkspaceState;
  editingTripId: string | null;
  prefillDestinationId?: string | null;
  onSaveTrip: (trip: Trip, isNew: boolean) => void;
  onDeleteTrip: (tripId: string) => void;
  onSelectForEdit: (tripId: string | null) => void;
  onOpenTripModule: (tripId: string, module: ModuleId) => void;
}

const COVER_PRESETS = [
  { label: 'Kyoto Temple', url: BUNDLED_IMAGES.kyoto },
  { label: 'Amalfi Coast', url: BUNDLED_IMAGES.amalfi },
  { label: 'Scottish Highlands', url: BUNDLED_IMAGES.scotland },
  { label: 'Lisbon Alfama', url: BUNDLED_IMAGES.lisbon },
  { label: 'Swiss Alps', url: BUNDLED_IMAGES.alps },
];

function createBlankForm(): Omit<Trip, 'id' | 'createdAt' | 'updatedAt'> {
  const start = new Date();
  start.setDate(start.getDate() + 45);
  const end = new Date(start);
  end.setDate(end.getDate() + 5);
  return {
    title: '',
    destinationName: '',
    country: '',
    region: '',
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
    travelers: ['Elena Vance'],
    description: '',
    category: 'Cultural',
    coverImageUrl: BUNDLED_IMAGES.lisbon,
    baseCurrency: 'USD',
    budgetTargets: {
      transportation: 900,
      accommodation: 1200,
      food: 500,
      activity: 250,
      miscellaneous: 150,
    },
  };
}

export function TripBuilderView({
  state,
  editingTripId,
  prefillDestinationId,
  onSaveTrip,
  onDeleteTrip,
  onSelectForEdit,
  onOpenTripModule,
}: TripBuilderViewProps) {
  const existingTrip = editingTripId
    ? state.trips.find((t) => t.id === editingTripId) ?? null
    : null;

  const [form, setForm] = useState<Omit<Trip, 'id' | 'createdAt' | 'updatedAt'>>(() =>
    existingTrip
      ? {
          title: existingTrip.title,
          destinationName: existingTrip.destinationName,
          country: existingTrip.country,
          region: existingTrip.region,
          startDate: existingTrip.startDate,
          endDate: existingTrip.endDate,
          travelers: [...existingTrip.travelers],
          description: existingTrip.description,
          category: existingTrip.category,
          coverImageUrl: existingTrip.coverImageUrl,
          baseCurrency: existingTrip.baseCurrency,
          budgetTargets: { ...existingTrip.budgetTargets },
        }
      : createBlankForm()
  );

  const [travelerInput, setTravelerInput] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (existingTrip) {
      setForm({
        title: existingTrip.title,
        destinationName: existingTrip.destinationName,
        country: existingTrip.country,
        region: existingTrip.region,
        startDate: existingTrip.startDate,
        endDate: existingTrip.endDate,
        travelers: [...existingTrip.travelers],
        description: existingTrip.description,
        category: existingTrip.category,
        coverImageUrl: existingTrip.coverImageUrl,
        baseCurrency: existingTrip.baseCurrency,
        budgetTargets: { ...existingTrip.budgetTargets },
      });
    } else if (prefillDestinationId) {
      const dest = state.destinations.find((d) => d.id === prefillDestinationId);
      const blank = createBlankForm();
      if (dest) {
        setForm({
          ...blank,
          title: `${dest.name} Journey`,
          destinationName: dest.name,
          country: dest.country,
          region: dest.region,
          description: dest.description,
          coverImageUrl: dest.imageUrl,
        });
      } else {
        setForm(blank);
      }
    } else {
      setForm(createBlankForm());
    }
    setStatusMessage(null);
    setConfirmDeleteId(null);
  }, [existingTrip?.id, prefillDestinationId]);

  const handleSelectSavedDestination = (destId: string) => {
    const dest = state.destinations.find((d) => d.id === destId);
    if (!dest) return;
    setForm((prev) => ({
      ...prev,
      destinationName: dest.name,
      country: dest.country,
      region: dest.region,
      coverImageUrl: dest.imageUrl,
      title: prev.title.trim() ? prev.title : `${dest.name} Itinerary`,
      description: prev.description.trim() ? prev.description : dest.description,
    }));
  };

  const handleAddTraveler = () => {
    const name = travelerInput.trim();
    if (!name || form.travelers.includes(name)) return;
    setForm((prev) => ({ ...prev, travelers: [...prev.travelers, name] }));
    setTravelerInput('');
  };

  const handleRemoveTraveler = (name: string) => {
    setForm((prev) => ({
      ...prev,
      travelers: prev.travelers.filter((t) => t !== name),
    }));
  };

  const handleCoverUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const saved = await saveLocalFile(file);
    setForm((prev) => ({ ...prev, coverImageUrl: `idb://${saved.id}` }));
    setStatusMessage(`Stored "${file.name}" locally in IndexedDB.`);
    event.target.value = '';
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.title.trim() || !form.destinationName.trim()) {
      setStatusMessage('Please enter both a trip title and a destination.');
      return;
    }
    if (form.endDate < form.startDate) {
      setStatusMessage('End date must be on or after the start date.');
      return;
    }

    const now = new Date().toISOString();
    const tripToSave: Trip = existingTrip
      ? {
          ...existingTrip,
          ...form,
          title: form.title.trim(),
          destinationName: form.destinationName.trim(),
          country: form.country.trim() || 'Unspecified',
          region: form.region.trim(),
          updatedAt: now,
        }
      : {
          id: createId('trip'),
          ...form,
          title: form.title.trim(),
          destinationName: form.destinationName.trim(),
          country: form.country.trim() || 'Unspecified',
          region: form.region.trim(),
          createdAt: now,
          updatedAt: now,
        };

    onSaveTrip(tripToSave, !existingTrip);
    setStatusMessage(
      existingTrip ? 'Trip details updated and saved locally.' : 'New trip created and saved locally.'
    );
  };

  const dayCount = getTripDayCount(form.startDate, form.endDate);
  const totalBudget = (Object.values(form.budgetTargets) as number[]).reduce(
    (sum, n) => sum + (Number(n) || 0),
    0
  );

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
      <aside className="xl:col-span-4 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#1C2420]">Your Trips</h2>
            <p className="text-xs text-[#74807A]">Select a trip to edit or build a new one.</p>
          </div>
          <button
            type="button"
            onClick={() => onSelectForEdit(null)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !existingTrip
                ? 'bg-[#1F4E3D] text-white'
                : 'bg-[#F2EBE0] text-[#1C2420] hover:bg-[#E7DEC9]'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            New Trip
          </button>
        </div>

        <div className="bg-white border border-[#E3DACB] rounded-xl divide-y divide-[#EFE8DC]">
          {state.trips.map((trip) => {
            const active = existingTrip?.id === trip.id;
            return (
              <div
                key={trip.id}
                className={`p-4 transition-colors ${active ? 'bg-[#E9F1ED]/55' : 'hover:bg-[#FAF6F0]'}`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-14 h-11 rounded-md overflow-hidden shrink-0 bg-[#F2EBE0]">
                    <LocalMediaImage
                      src={trip.coverImageUrl}
                      alt={trip.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onSelectForEdit(trip.id)}
                      className="text-sm font-medium text-[#1C2420] hover:text-[#1F4E3D] text-left truncate block w-full cursor-pointer"
                    >
                      {trip.title}
                    </button>
                    <p className="text-xs text-[#74807A] mt-0.5 truncate">
                      {trip.destinationName} · {isTripPast(trip) ? 'Past' : 'Upcoming'}
                    </p>
                    <p className="font-mono text-[11px] tabular-nums text-[#4D5953] mt-0.5">
                      {formatDateRange(trip.startDate, trip.endDate)}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => onOpenTripModule(trip.id, 'itinerary')}
                    className="text-[#1F4E3D] font-medium hover:underline cursor-pointer"
                  >
                    Open Itinerary
                  </button>
                  {confirmDeleteId === trip.id ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteTrip(trip.id);
                          setConfirmDeleteId(null);
                        }}
                        className="text-[#A24A2E] font-medium hover:underline cursor-pointer"
                      >
                        Confirm delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-[#74807A] hover:text-[#1C2420] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(trip.id)}
                      className="inline-flex items-center gap-1 text-[#74807A] hover:text-[#A24A2E] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      <form
        onSubmit={handleSubmit}
        className="xl:col-span-8 bg-white border border-[#E3DACB] rounded-xl p-6 lg:p-8 space-y-7"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#EFE8DC]">
          <div>
            <h1 className="text-2xl font-semibold text-[#1C2420]">
              {existingTrip ? 'Edit Trip Blueprint' : 'Create a New Trip'}
            </h1>
            <p className="text-xs text-[#74807A] mt-1">
              Dates automatically generate daily slots in the Itinerary Planner.
            </p>
          </div>
          <div className="text-right font-mono text-xs tabular-nums text-[#4D5953]">
            <div className="text-[#1F4E3D] font-medium">{dayCount} planned days</div>
            <div>
              Budget target: {form.baseCurrency} {totalBudget.toLocaleString()}
            </div>
          </div>
        </div>

        {statusMessage && (
          <div className="px-4 py-3 rounded-lg bg-[#E9F1ED] text-[#1F4E3D] text-xs font-medium">
            {statusMessage}
          </div>
        )}

        <div className="space-y-2">
          <label className="block text-xs font-medium text-[#4D5953]">
            Quick-fill from Saved Destinations (optional)
          </label>
          <select
            defaultValue=""
            onChange={(e) => handleSelectSavedDestination(e.target.value)}
            className="w-full px-3.5 py-2.5 text-sm bg-[#FAF6F0] border border-[#DFD5C5] rounded-lg text-[#1C2420]"
          >
            <option value="">Choose a saved destination to populate fields...</option>
            {state.destinations.map((dest) => (
              <option key={dest.id} value={dest.id}>
                {dest.name} — {dest.country} ({dest.category})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-[#4D5953] mb-1.5">Trip Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g., Lisbon & Alentejo Spring Architecture"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DFD5C5] rounded-lg text-[#1C2420]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4D5953] mb-1.5">
              Primary Destination *
            </label>
            <input
              type="text"
              required
              value={form.destinationName}
              onChange={(e) => setForm({ ...form, destinationName: e.target.value })}
              placeholder="e.g., Lisbon & Sintra"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DFD5C5] rounded-lg text-[#1C2420]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1.5">Country</label>
              <input
                type="text"
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                placeholder="Portugal"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DFD5C5] rounded-lg text-[#1C2420]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1.5">Region</label>
              <input
                type="text"
                value={form.region}
                onChange={(e) => setForm({ ...form, region: e.target.value })}
                placeholder="Lisbon Coast"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DFD5C5] rounded-lg text-[#1C2420]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4D5953] mb-1.5">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#74807A]" />
                Start Date *
              </span>
            </label>
            <input
              type="date"
              required
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-[#DFD5C5] rounded-lg text-[#1C2420]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4D5953] mb-1.5">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#74807A]" />
                End Date *
              </span>
            </label>
            <input
              type="date"
              required
              min={form.startDate}
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-[#DFD5C5] rounded-lg text-[#1C2420]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4D5953] mb-1.5">
              Travel Category
            </label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as TripCategory })}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DFD5C5] rounded-lg text-[#1C2420]"
            >
              {TRIP_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#4D5953] mb-1.5">
              Primary Budget Currency
            </label>
            <select
              value={form.baseCurrency}
              onChange={(e) => setForm({ ...form, baseCurrency: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-[#DFD5C5] rounded-lg text-[#1C2420]"
            >
              {state.currencyRates.map((rate) => (
                <option key={rate.code} value={rate.code}>
                  {rate.code} — {rate.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-2.5">
          <label className="block text-xs font-medium text-[#4D5953]">
            <span className="inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#74807A]" />
              Travelers ({form.travelers.length})
            </span>
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={travelerInput}
              onChange={(e) => setTravelerInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddTraveler();
                }
              }}
              placeholder="Add traveler full name..."
              className="flex-1 px-3.5 py-2 text-sm bg-white border border-[#DFD5C5] rounded-lg text-[#1C2420]"
            />
            <button
              type="button"
              onClick={handleAddTraveler}
              className="px-4 py-2 text-xs font-medium bg-[#F2EBE0] hover:bg-[#E7DEC9] text-[#1C2420] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Add Traveler
            </button>
          </div>
          {form.travelers.length > 0 && (
            <div className="flex flex-wrap gap-x-4 gap-y-2 pt-1 text-xs text-[#1C2420]">
              {form.travelers.map((name) => (
                <span key={name} className="inline-flex items-center gap-1.5 border-b border-[#DFD5C5] pb-0.5">
                  <span>{name}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTraveler(name)}
                    aria-label={`Remove ${name}`}
                    className="text-[#74807A] hover:text-[#A24A2E] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-[#4D5953] mb-1.5">
            Trip Description & Goals
          </label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe pacing, themes, neighborhoods, or seasonal highlights..."
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DFD5C5] rounded-lg text-[#1C2420] resize-y"
          />
        </div>

        <div className="space-y-3 pt-2 border-t border-[#EFE8DC]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[#4D5953]">Trip Cover Image</p>
              <p className="text-[11px] text-[#74807A]">
                Pick a locally bundled photograph or upload your own local image to IndexedDB.
              </p>
            </div>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1F4E3D] bg-[#E9F1ED] hover:bg-[#DCE9E3] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0">
              <Upload className="w-3.5 h-3.5" />
              Upload Local Photo
              <input
                type="file"
                accept="image/*"
                onChange={handleCoverUpload}
                className="sr-only"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {COVER_PRESETS.map((preset) => {
              const selected = form.coverImageUrl === preset.url;
              return (
                <button
                  key={preset.url}
                  type="button"
                  onClick={() => setForm({ ...form, coverImageUrl: preset.url })}
                  className={`group text-left rounded-lg overflow-hidden border transition-all cursor-pointer ${
                    selected
                      ? 'border-[#1F4E3D] ring-2 ring-[#1F4E3D]/25'
                      : 'border-[#E3DACB] hover:border-[#B9AC98]'
                  }`}
                >
                  <div className="aspect-[4/3] bg-[#F2EBE0]">
                    <LocalMediaImage
                      src={preset.url}
                      alt={preset.label}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="px-2 py-1.5 text-[11px] font-medium text-[#4D5953] truncate">
                    {preset.label}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-[#EFE8DC]">
          <p className="text-xs font-medium text-[#4D5953]">
            Planned Budget Allocations ({form.baseCurrency})
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {(Object.keys(EXPENSE_CATEGORY_LABELS) as ExpenseCategory[]).map((cat) => (
              <div key={cat}>
                <label className="block text-[11px] text-[#74807A] mb-1 truncate">
                  {EXPENSE_CATEGORY_LABELS[cat]}
                </label>
                <input
                  type="number"
                  min={0}
                  step="10"
                  value={form.budgetTargets[cat]}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      budgetTargets: {
                        ...form.budgetTargets,
                        [cat]: Math.max(0, Number(e.target.value) || 0),
                      },
                    })
                  }
                  className="w-full px-2.5 py-2 text-sm font-mono tabular-nums bg-white border border-[#DFD5C5] rounded-lg text-[#1C2420]"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-[#EFE8DC]">
          {existingTrip && (
            <button
              type="button"
              onClick={() => onSelectForEdit(null)}
              className="px-4 py-2 text-sm font-medium text-[#4D5953] hover:text-[#1C2420] cursor-pointer"
            >
              Start Fresh Trip
            </button>
          )}
          <button
            type="submit"
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#1F4E3D] hover:bg-[#15382B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {existingTrip ? 'Save Trip Changes' : 'Create Trip'}
          </button>
        </div>
      </form>
    </div>
  );
}
// TripBuilderView: primary logic & state handlers [part 2/5]
// TripBuilderView: edge cases, helpers & integration [part 3/5]
// TripBuilderView: UI bindings & interactions [part 4/5]
// TripBuilderView: advanced features & exports [part 5/5]
