/** Offline SVG vector map and route leg verification workspace view. */
import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Compass,
  HelpCircle,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  BUNDLED_CITY_PRESETS,
  BUNDLED_LANDMASSES,
  MAP_VIEWPORTS,
  calculateHaversineKm,
} from '../data/bundledMapData';
import { createId } from '../storage/workspaceStorage';
import {
  RouteStop,
  TRANSIT_MODES,
  TransitMode,
  Trip,
  VerificationStatus,
} from '../types/travel';

interface MapsAndRoutesViewProps {
  trip: Trip | null;
  stops: RouteStop[];
  onAddStop: (stop: RouteStop) => void;
  onUpdateStop: (stop: RouteStop) => void;
  onDeleteStop: (stopId: string) => void;
  onReorderStops: (tripId: string, reordered: RouteStop[]) => void;
}

const SVG_WIDTH = 860;
const SVG_HEIGHT = 440;

export function MapsAndRoutesView({
  trip,
  stops,
  onAddStop,
  onUpdateStop,
  onDeleteStop,
  onReorderStops,
}: MapsAndRoutesViewProps) {
  const [viewportId, setViewportId] = useState<string>('auto');
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  // Add Stop Form state
  const [name, setName] = useState('');
  const [region, setRegion] = useState('');
  const [lat, setLat] = useState('35.0116');
  const [lng, setLng] = useState('135.7681');
  const [distanceKm, setDistanceKm] = useState('0');
  const [durationMin, setDurationMin] = useState('0');
  const [transitMode, setTransitMode] = useState<TransitMode>('Train');
  const [verification, setVerification] = useState<VerificationStatus>('estimated');
  const [notes, setNotes] = useState('');

  const orderedStops = useMemo(
    () => [...stops].sort((a, b) => a.order - b.order),
    [stops]
  );

  const bounds = useMemo(() => {
    if (viewportId !== 'auto') {
      const preset = MAP_VIEWPORTS.find((v) => v.id === viewportId);
      if (preset) return preset;
    }
    if (orderedStops.length === 0) {
      return MAP_VIEWPORTS[0];
    }
    const lats = orderedStops.map((s) => s.lat);
    const lngs = orderedStops.map((s) => s.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);

    const padLat = Math.max(2.2, (maxLat - minLat) * 0.45);
    const padLng = Math.max(3.5, (maxLng - minLng) * 0.45);
    return {
      id: 'auto',
      label: 'Fit Route',
      minLat: Math.max(-60, minLat - padLat),
      maxLat: Math.min(78, maxLat + padLat),
      minLng: Math.max(-175, minLng - padLng),
      maxLng: Math.min(180, maxLng + padLng),
    };
  }, [viewportId, orderedStops]);

  if (!trip) {
    return (
      <div className="bg-white border border-[#E3DACB] rounded-xl p-10 text-center text-sm text-[#4D5953]">
        Select or create a trip to map locations and organize route stops offline.
      </div>
    );
  }

  const project = (pointLat: number, pointLng: number) => {
    const x = ((pointLng - bounds.minLng) / Math.max(0.1, bounds.maxLng - bounds.minLng)) * SVG_WIDTH;
    const y =
      SVG_HEIGHT -
      ((pointLat - bounds.minLat) / Math.max(0.1, bounds.maxLat - bounds.minLat)) * SVG_HEIGHT;
    return { x, y };
  };

  const totalKm = orderedStops.reduce((s, st) => s + (st.distanceFromPrevKm || 0), 0);
  const verifiedKm = orderedStops
    .filter((st) => st.verification === 'verified')
    .reduce((s, st) => s + (st.distanceFromPrevKm || 0), 0);
  const estimatedKm = orderedStops
    .filter((st) => st.verification === 'estimated')
    .reduce((s, st) => s + (st.distanceFromPrevKm || 0), 0);
  const totalMin = orderedStops.reduce((s, st) => s + (st.durationFromPrevMin || 0), 0);

  const handleSelectCityPreset = (presetName: string) => {
    const city = BUNDLED_CITY_PRESETS.find((c) => c.name === presetName);
    if (!city) return;
    setName(city.name);
    setRegion(`${city.region}, ${city.country}`);
    setLat(String(city.lat));
    setLng(String(city.lng));
    const prevStop = orderedStops[orderedStops.length - 1];
    if (prevStop) {
      const straightLine = calculateHaversineKm(prevStop.lat, prevStop.lng, city.lat, city.lng);
      setDistanceKm(String(straightLine));
      setVerification('estimated');
    }
  };

  const handleAddStopSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddStop({
      id: createId('stop'),
      tripId: trip.id,
      order: orderedStops.length,
      name: name.trim(),
      region: region.trim(),
      lat: Number(lat) || 0,
      lng: Number(lng) || 0,
      distanceFromPrevKm: Math.max(0, Number(distanceKm) || 0),
      durationFromPrevMin: Math.max(0, Number(durationMin) || 0),
      transitMode,
      verification,
      notes: notes.trim(),
    });
    setName('');
    setRegion('');
    setDistanceKm('0');
    setDurationMin('0');
    setNotes('');
    setShowAddForm(false);
  };

  const handleMoveStop = (stopId: string, dir: -1 | 1) => {
    const idx = orderedStops.findIndex((s) => s.id === stopId);
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= orderedStops.length) return;
    const copy = [...orderedStops];
    const [moved] = copy.splice(idx, 1);
    copy.splice(swapIdx, 0, moved);
    onReorderStops(
      trip.id,
      copy.map((st, order) => ({
        ...st,
        order,
        distanceFromPrevKm: order === 0 ? 0 : st.distanceFromPrevKm,
        durationFromPrevMin: order === 0 ? 0 : st.durationFromPrevMin,
      }))
    );
  };

  const formatDuration = (mins: number) => {
    if (mins <= 0) return '—';
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#74807A]">{trip.title} · Locally Bundled Vector Map</p>
          <h1 className="text-2xl font-semibold text-[#1C2420] mt-0.5">Maps & Routes</h1>
          <p className="text-xs text-[#74807A] mt-1">
            Plot offline route stops, record manually entered distances, and clearly separate
            verified timetables from estimates.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1F4E3D] hover:bg-[#15382B] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Route Stop
        </button>
      </div>

      {/* Explicit Verified vs Estimated Distance Summary */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-[#E3DACB] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#EFE8DC]">
        <div className="p-4">
          <p className="text-xs text-[#74807A]">Total Entered Distance</p>
          <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-[#1C2420]">
            {totalKm.toFixed(1)} km
          </p>
          <p className="text-[11px] text-[#74807A] mt-0.5">
            Across {orderedStops.length} ordered stops
          </p>
        </div>

        <div className="p-4">
          <p className="text-xs text-[#1F4E3D] font-medium inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Verified Distance
          </p>
          <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-[#1F4E3D]">
            {verifiedKm.toFixed(1)} km
          </p>
          <p className="text-[11px] text-[#74807A] mt-0.5">Confirmed tickets or measured legs</p>
        </div>

        <div className="p-4">
          <p className="text-xs text-[#C46243] font-medium inline-flex items-center gap-1">
            <HelpCircle className="w-3.5 h-3.5" />
            Estimated Distance
          </p>
          <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-[#C46243]">
            {estimatedKm.toFixed(1)} km
          </p>
          <p className="text-[11px] text-[#74807A] mt-0.5">Approximate — verify before travel</p>
        </div>

        <div className="p-4">
          <p className="text-xs text-[#74807A]">Entered Transit Time</p>
          <p className="mt-1 text-xl font-semibold font-mono tabular-nums text-[#7D6D8F]">
            {formatDuration(totalMin)}
          </p>
          <p className="text-[11px] text-[#74807A] mt-0.5">Sum of user-entered leg durations</p>
        </div>
      </section>

      {/* Add Route Stop Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddStopSubmit}
          className="bg-white border border-[#1F4E3D]/40 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#EFE8DC]">
            <h2 className="text-lg font-semibold text-[#1C2420]">Add Trip Location & Route Leg</h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="p-1 text-[#74807A] hover:text-[#1C2420] cursor-pointer"
              aria-label="Close form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#4D5953]">
              Quick-select from Locally Bundled Coordinates (optional)
            </label>
            <select
              defaultValue=""
              onChange={(e) => handleSelectCityPreset(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#FAF6F0] border border-[#DFD5C5] rounded-lg"
            >
              <option value="">Choose a bundled location or enter coordinates manually...</option>
              {BUNDLED_CITY_PRESETS.map((city) => (
                <option key={city.name} value={city.name}>
                  {city.name} — {city.region}, {city.country} ({city.lat}, {city.lng})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Stop Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Salerno Harbor"
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Region</label>
              <input
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="Campania"
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Transit Mode</label>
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
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Latitude</label>
              <input
                type="number"
                step="0.0001"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#DFD5C5] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Longitude</label>
              <input
                type="number"
                step="0.0001"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#DFD5C5] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">
                Distance from Previous (km)
              </label>
              <input
                type="number"
                min={0}
                step="0.1"
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#DFD5C5] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">
                Transit Duration (min)
              </label>
              <input
                type="number"
                min={0}
                value={durationMin}
                onChange={(e) => setDurationMin(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#DFD5C5] rounded-lg"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#4D5953] mb-1">
                Information Confidence
              </label>
              <select
                value={verification}
                onChange={(e) => setVerification(e.target.value as VerificationStatus)}
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              >
                <option value="verified">Verified — confirmed timetable, ticket, or odometer</option>
                <option value="estimated">Estimated — approximate planning distance/time</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Route Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Platform note, ferry pier, or transfer reminder..."
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-[#EFE8DC]">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 text-xs font-medium text-[#4D5953] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-medium text-white bg-[#1F4E3D] hover:bg-[#15382B] rounded-lg cursor-pointer"
            >
              Add Stop to Route
            </button>
          </div>
        </form>
      )}

      {/* Interactive Offline SVG Map Canvas */}
      <section className="bg-white border border-[#E3DACB] rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#EFE8DC] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewportId('auto')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                viewportId === 'auto'
                  ? 'bg-[#1F4E3D] text-white'
                  : 'text-[#4D5953] hover:bg-[#FAF6F0]'
              }`}
            >
              Fit Route
            </button>
            {MAP_VIEWPORTS.map((vp) => (
              <button
                key={vp.id}
                type="button"
                onClick={() => setViewportId(vp.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  viewportId === vp.id
                    ? 'bg-[#1F4E3D] text-white'
                    : 'text-[#4D5953] hover:bg-[#FAF6F0]'
                }`}
              >
                {vp.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4 text-[11px] text-[#4D5953]">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-5 border-t-2 border-[#1F4E3D]" />
              Verified leg
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-5 border-t-2 border-dashed border-[#C46243]" />
              Estimated leg
            </span>
          </div>
        </div>

        <div className="bg-[#EFE9DF] relative overflow-hidden">
          <svg
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            className="w-full h-auto block select-none"
            role="img"
            aria-label={`Offline route map for ${trip.title}`}
          >
            {/* Subtle cartographic grid lines */}
            {[0.2, 0.4, 0.6, 0.8].map((t) => (
              <g key={t} stroke="#DDD4C5" strokeWidth="0.75">
                <line x1={0} y1={SVG_HEIGHT * t} x2={SVG_WIDTH} y2={SVG_HEIGHT * t} />
                <line x1={SVG_WIDTH * t} y1={0} x2={SVG_WIDTH * t} y2={SVG_HEIGHT} />
              </g>
            ))}

            {/* Bundled Vector Landmasses */}
            {BUNDLED_LANDMASSES.map((land) => {
              const pts = land.coords
                .map(([cLng, cLat]) => {
                  const p = project(cLat, cLng);
                  return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                })
                .join(' ');
              return (
                <polygon
                  key={land.id}
                  points={pts}
                  fill="#FAF6F0"
                  stroke="#D3C8B6"
                  strokeWidth="1"
                />
              );
            })}

            {/* Route Legs */}
            {orderedStops.map((stop, idx) => {
              if (idx === 0) return null;
              const prev = orderedStops[idx - 1];
              const p1 = project(prev.lat, prev.lng);
              const p2 = project(stop.lat, stop.lng);
              const midX = (p1.x + p2.x) / 2;
              const midY = (p1.y + p2.y) / 2;
              const isVerified = stop.verification === 'verified';
              return (
                <g key={`leg-${stop.id}`}>
                  <line
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke={isVerified ? '#1F4E3D' : '#C46243'}
                    strokeWidth="2.5"
                    strokeDasharray={isVerified ? undefined : '6 5'}
                  />
                  {stop.distanceFromPrevKm > 0 && (
                    <g transform={`translate(${midX}, ${midY - 8})`}>
                      <rect
                        x="-36"
                        y="-10"
                        width="72"
                        height="18"
                        rx="4"
                        fill="#FFFFFF"
                        stroke={isVerified ? '#1F4E3D' : '#C46243'}
                        strokeWidth="0.8"
                      />
                      <text
                        textAnchor="middle"
                        y="2"
                        fontSize="9.5"
                        fontFamily="IBM Plex Mono, monospace"
                        fill={isVerified ? '#1F4E3D' : '#A24A2E'}
                      >
                        {stop.distanceFromPrevKm} km
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Stop Markers */}
            {orderedStops.map((stop, idx) => {
              const p = project(stop.lat, stop.lng);
              const selected = selectedStopId === stop.id;
              const isVerified = stop.verification === 'verified';
              return (
                <g
                  key={stop.id}
                  transform={`translate(${p.x}, ${p.y})`}
                  onClick={() => setSelectedStopId(stop.id)}
                  className="cursor-pointer"
                >
                  <circle
                    r={selected ? 13 : 10}
                    fill={isVerified ? '#1F4E3D' : '#C46243'}
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />
                  <text
                    textAnchor="middle"
                    y="3.5"
                    fontSize="10"
                    fontWeight="600"
                    fontFamily="IBM Plex Mono, monospace"
                    fill="#FFFFFF"
                  >
                    {idx + 1}
                  </text>
                  <text
                    x="14"
                    y="4"
                    fontSize="11"
                    fontWeight="600"
                    fill="#1C2420"
                    stroke="#FAF6F0"
                    strokeWidth="3"
                    paintOrder="stroke"
                  >
                    {stop.name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      {/* Ordered Route Stops Table */}
      <section className="bg-white border border-[#E3DACB] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EFE8DC] flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#1C2420]">Route Stops & Entered Distances</h2>
            <p className="text-xs text-[#74807A]">
              Reorder stops or toggle any leg between Verified and Estimated.
            </p>
          </div>
          <Compass className="w-4 h-4 text-[#74807A]" />
        </div>

        {orderedStops.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#4D5953]">
            No route stops mapped yet. Click "Add Route Stop" to plot your journey offline.
          </div>
        ) : (
          <div className="divide-y divide-[#EFE8DC]">
            {orderedStops.map((stop, idx) => {
              const isVerified = stop.verification === 'verified';
              return (
                <div
                  key={stop.id}
                  className={`p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                    selectedStopId === stop.id ? 'bg-[#E9F1ED]/40' : ''
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center font-mono text-xs font-semibold text-white shrink-0 ${
                        isVerified ? 'bg-[#1F4E3D]' : 'bg-[#C46243]'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <h3 className="text-sm font-semibold text-[#1C2420]">{stop.name}</h3>
                        {stop.region && (
                          <span className="text-xs text-[#74807A]">· {stop.region}</span>
                        )}
                        <span className="font-mono text-[11px] tabular-nums text-[#74807A]">
                          ({stop.lat.toFixed(3)}, {stop.lng.toFixed(3)})
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        {idx === 0 ? (
                          <span className="text-[#4D5953]">Origin point</span>
                        ) : (
                          <>
                            <span className="font-mono tabular-nums text-[#1C2420]">
                              {stop.distanceFromPrevKm} km via {stop.transitMode}
                            </span>
                            <span className="text-[#74807A]">·</span>
                            <span className="font-mono tabular-nums text-[#4D5953]">
                              {formatDuration(stop.durationFromPrevMin)}
                            </span>
                          </>
                        )}
                        <span className="text-[#74807A]">·</span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateStop({
                              ...stop,
                              verification: isVerified ? 'estimated' : 'verified',
                            })
                          }
                          className={`inline-flex items-center gap-1 font-medium cursor-pointer ${
                            isVerified ? 'text-[#1F4E3D]' : 'text-[#C46243]'
                          }`}
                          title="Click to switch between Verified and Estimated"
                        >
                          {isVerified ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                            </>
                          ) : (
                            <>
                              <HelpCircle className="w-3.5 h-3.5" /> Estimated
                            </>
                          )}
                        </button>
                      </div>

                      {stop.notes && <p className="text-xs text-[#74807A]">{stop.notes}</p>}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveStop(stop.id, -1)}
                      aria-label="Move stop earlier"
                      className="p-1.5 text-[#74807A] hover:text-[#1C2420] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === orderedStops.length - 1}
                      onClick={() => handleMoveStop(stop.id, 1)}
                      aria-label="Move stop later"
                      className="p-1.5 text-[#74807A] hover:text-[#1C2420] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteStop(stop.id)}
                      aria-label={`Remove ${stop.name}`}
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
    </div>
  );
}
// MapsAndRoutesView: primary logic & state handlers [part 2/6]
// MapsAndRoutesView: edge cases, helpers & integration [part 3/6]
// MapsAndRoutesView: UI bindings & interactions [part 4/6]
// MapsAndRoutesView: advanced features & exports [part 5/6]
// MapsAndRoutesView: final layout & polish [part 6/6]
