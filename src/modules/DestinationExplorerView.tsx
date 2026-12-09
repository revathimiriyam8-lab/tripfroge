/** Destination explorer view for saved places and personal collections. */
import React, { useState } from 'react';
import { FolderPlus, MapPin, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { LocalMediaImage } from '../components/LocalMediaImage';
import { BUNDLED_IMAGES } from '../data/seedData';
import { saveLocalFile } from '../storage/indexedDb';
import { createId } from '../storage/workspaceStorage';
import {
  DESTINATION_CATEGORIES,
  Destination,
  DestinationCategory,
  WorkspaceState,
} from '../types/travel';

interface DestinationExplorerViewProps {
  state: WorkspaceState;
  onAddDestination: (dest: Destination) => void;
  onUpdateDestination: (dest: Destination) => void;
  onDeleteDestination: (destId: string) => void;
  onAddCollection: (name: string) => void;
  onStartTripFromDestination: (destId: string) => void;
}

export function DestinationExplorerView({
  state,
  onAddDestination,
  onUpdateDestination,
  onDeleteDestination,
  onAddCollection,
  onStartTripFromDestination,
}: DestinationExplorerViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [collectionFilter, setCollectionFilter] = useState<string>('All');
  const [newCollectionName, setNewCollectionName] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [country, setCountry] = useState('');
  const [region, setRegion] = useState('');
  const [category, setCategory] = useState<DestinationCategory>('Historic Cities');
  const [bestSeason, setBestSeason] = useState('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [lat, setLat] = useState('41.9028');
  const [lng, setLng] = useState('12.4964');
  const [selectedCollections, setSelectedCollections] = useState<string[]>([]);
  const [imageUrl, setImageUrl] = useState<string>(BUNDLED_IMAGES.lisbon);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const openNewForm = () => {
    setEditingId(null);
    setName('');
    setCountry('');
    setRegion('');
    setCategory('Historic Cities');
    setBestSeason('Spring & Autumn');
    setDescription('');
    setNotes('');
    setLat('41.9028');
    setLng('12.4964');
    setSelectedCollections(
      state.destinationCollections[0] ? [state.destinationCollections[0]] : []
    );
    setImageUrl(BUNDLED_IMAGES.lisbon);
    setUploadNotice(null);
    setShowForm(true);
  };

  const openEditForm = (dest: Destination) => {
    setEditingId(dest.id);
    setName(dest.name);
    setCountry(dest.country);
    setRegion(dest.region);
    setCategory(dest.category);
    setBestSeason(dest.bestSeason);
    setDescription(dest.description);
    setNotes(dest.notes);
    setLat(String(dest.coordinates.lat));
    setLng(String(dest.coordinates.lng));
    setSelectedCollections([...dest.collections]);
    setImageUrl(dest.imageUrl);
    setUploadNotice(null);
    setShowForm(true);
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const saved = await saveLocalFile(file);
    setImageUrl(`idb://${saved.id}`);
    setUploadNotice(`Saved local image "${file.name}" to IndexedDB.`);
    event.target.value = '';
  };

  const toggleCollectionSelection = (col: string) => {
    setSelectedCollections((prev) =>
      prev.includes(col) ? prev.filter((c) => c !== col) : [...prev, col]
    );
  };

  const handleSaveDestination = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !country.trim()) return;

    const record: Destination = {
      id: editingId ?? createId('dest'),
      name: name.trim(),
      country: country.trim(),
      region: region.trim(),
      category,
      description: description.trim(),
      bestSeason: bestSeason.trim() || 'Year-round',
      collections: selectedCollections,
      imageUrl,
      coordinates: {
        lat: Number(lat) || 0,
        lng: Number(lng) || 0,
      },
      notes: notes.trim(),
      savedAt: new Date().toISOString(),
    };

    if (editingId) {
      onUpdateDestination(record);
    } else {
      onAddDestination(record);
    }
    setShowForm(false);
  };

  const handleCreateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newCollectionName.trim();
    if (!cleaned) return;
    onAddCollection(cleaned);
    setNewCollectionName('');
  };

  const filtered = state.destinations.filter((dest) => {
    const matchesSearch =
      !search.trim() ||
      `${dest.name} ${dest.country} ${dest.region} ${dest.description}`
        .toLowerCase()
        .includes(search.toLowerCase());
    const matchesCategory = categoryFilter === 'All' || dest.category === categoryFilter;
    const matchesCollection =
      collectionFilter === 'All' || dest.collections.includes(collectionFilter);
    return matchesSearch && matchesCategory && matchesCollection;
  });

  return (
    <div className="space-y-7">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#1C2420]">Destination Explorer</h1>
          <p className="text-xs text-[#74807A] mt-1">
            Curate personal place dossiers, store local photography in IndexedDB, and organize
            destination lists.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewForm}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1F4E3D] hover:bg-[#15382B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Save Destination
        </button>
      </div>

      {/* Filter Toolbar & Personal List Creator */}
      <div className="bg-white border border-[#E3DACB] rounded-xl p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#74807A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search destinations, regions, or notes..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#FAF6F0] border border-[#DFD5C5] rounded-lg text-[#1C2420]"
            />
          </div>
          <div className="md:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#FAF6F0] border border-[#DFD5C5] rounded-lg text-[#1C2420]"
            >
              <option value="All">All categories</option>
              {DESTINATION_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <form onSubmit={handleCreateCollection} className="md:col-span-4 flex gap-2">
            <input
              type="text"
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
              placeholder="New personal list name..."
              className="flex-1 min-w-0 px-3 py-2 text-sm bg-white border border-[#DFD5C5] rounded-lg text-[#1C2420]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium bg-[#F2EBE0] hover:bg-[#E7DEC9] text-[#1C2420] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              Add List
            </button>
          </form>
        </div>

        {/* Interactive Collection Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#EFE8DC]">
          <button
            type="button"
            onClick={() => setCollectionFilter('All')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              collectionFilter === 'All'
                ? 'bg-[#1F4E3D] text-white'
                : 'text-[#4D5953] hover:bg-[#F2EBE0]'
            }`}
          >
            All Saved ({state.destinations.length})
          </button>
          {state.destinationCollections.map((col) => {
            const count = state.destinations.filter((d) => d.collections.includes(col)).length;
            return (
              <button
                key={col}
                type="button"
                onClick={() => setCollectionFilter(col)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  collectionFilter === col
                    ? 'bg-[#1F4E3D] text-white'
                    : 'text-[#4D5953] hover:bg-[#F2EBE0]'
                }`}
              >
                {col} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Add / Edit Destination Panel */}
      {showForm && (
        <form
          onSubmit={handleSaveDestination}
          className="bg-white border border-[#1F4E3D]/40 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#EFE8DC]">
            <h2 className="text-lg font-semibold text-[#1C2420]">
              {editingId ? 'Edit Saved Destination' : 'Save New Destination'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1 text-[#74807A] hover:text-[#1C2420] cursor-pointer"
              aria-label="Close destination form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Place Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Oaxaca City"
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Country *</label>
              <input
                type="text"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="Mexico"
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Region</label>
              <input
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="Central Valleys"
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DestinationCategory)}
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              >
                {DESTINATION_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Best Season</label>
              <input
                type="text"
                value={bestSeason}
                onChange={(e) => setBestSeason(e.target.value)}
                placeholder="October – March"
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-[#4D5953] mb-1">Latitude</label>
                <input
                  type="number"
                  step="0.0001"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-[#DFD5C5] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4D5953] mb-1">Longitude</label>
                <input
                  type="number"
                  step="0.0001"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-[#DFD5C5] rounded-lg"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Description</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Neighborhoods, architectural highlights, atmosphere..."
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">
                Personal Planning Notes
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Transport tips, restaurants to bookmark, booking lead times..."
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              />
            </div>
          </div>

          {/* Local Image Storage & Personal Lists */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-[#EFE8DC]">
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#4D5953]">Destination Photography</p>
              <div className="flex items-center gap-3">
                <div className="w-24 h-16 rounded-lg overflow-hidden border border-[#E3DACB] shrink-0">
                  <LocalMediaImage
                    src={imageUrl}
                    alt={name || 'Destination preview'}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1F4E3D] bg-[#E9F1ED] hover:bg-[#DCE9E3] rounded-lg cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    Upload Local Image
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="sr-only"
                    />
                  </label>
                  <p className="text-[11px] text-[#74807A]">
                    {uploadNotice || 'Stored privately in browser IndexedDB.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-[#4D5953]">Assign to Personal Lists</p>
              <div className="flex flex-wrap gap-2">
                {state.destinationCollections.map((col) => {
                  const active = selectedCollections.includes(col);
                  return (
                    <button
                      key={col}
                      type="button"
                      onClick={() => toggleCollectionSelection(col)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#EFEBF4] border-[#7D6D8F] text-[#4B3F59]'
                          : 'bg-white border-[#DFD5C5] text-[#4D5953] hover:bg-[#FAF6F0]'
                      }`}
                    >
                      {active ? '✓ ' : ''}
                      {col}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-[#EFE8DC]">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs font-medium text-[#4D5953] hover:text-[#1C2420] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-medium text-white bg-[#1F4E3D] hover:bg-[#15382B] rounded-lg cursor-pointer"
            >
              {editingId ? 'Save Changes' : 'Save Destination'}
            </button>
          </div>
        </form>
      )}

      {/* Destination Cards Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E3DACB] rounded-xl p-10 text-center text-sm text-[#4D5953]">
          No destinations match your current filters. Try clearing your search or save a new place.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filtered.map((dest) => (
            <article
              key={dest.id}
              className="bg-white border border-[#E3DACB] rounded-xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[4/3] relative bg-[#F2EBE0] overflow-hidden">
                  <LocalMediaImage
                    src={dest.imageUrl}
                    alt={dest.name}
                    fallbackLabel={dest.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 via-black/25 to-transparent pointer-events-none" />
                  <div className="absolute bottom-3 left-4 right-4 text-white text-xs flex items-center justify-between">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {dest.country}
                      {dest.region ? `, ${dest.region}` : ''}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-white/85">
                      {dest.coordinates.lat.toFixed(2)}, {dest.coordinates.lng.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="p-5 space-y-2.5">
                  <div className="text-xs text-[#74807A]">
                    <span>{dest.category}</span>
                    <span aria-hidden="true"> · </span>
                    <span>Best: {dest.bestSeason}</span>
                  </div>
                  <h2 className="text-lg font-semibold text-[#1C2420]">{dest.name}</h2>
                  <p className="text-xs text-[#4D5953] leading-relaxed">{dest.description}</p>
                  {dest.notes && (
                    <p className="text-xs text-[#7D6D8F] pt-1">Note: {dest.notes}</p>
                  )}
                  {dest.collections.length > 0 && (
                    <p className="text-[11px] text-[#74807A] pt-1">
                      Lists: {dest.collections.join(' · ')}
                    </p>
                  )}
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-[#EFE8DC] flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => onStartTripFromDestination(dest.id)}
                  className="font-medium text-[#1F4E3D] hover:underline whitespace-nowrap cursor-pointer"
                >
                  Plan trip here
                </button>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => openEditForm(dest)}
                    className="text-[#4D5953] hover:text-[#1C2420] cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteDestination(dest.id)}
                    className="text-[#74807A] hover:text-[#A24A2E] inline-flex items-center gap-1 cursor-pointer"
                    aria-label={`Delete ${dest.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
// DestinationExplorerView: primary logic & state handlers [part 2/4]
// DestinationExplorerView: edge cases, helpers & integration [part 3/4]
// DestinationExplorerView: UI bindings & interactions [part 4/4]
