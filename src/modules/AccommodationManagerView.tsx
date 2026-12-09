/** Accommodation manager workspace view for lodging reservations. */
import React, { useState } from 'react';
import {
  Building2,
  Calendar,
  Check,
  Copy,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  convertCurrency,
  createId,
  formatMoney,
  getNightsCount,
} from '../storage/workspaceStorage';
import {
  Accommodation,
  CurrencyRate,
  Expense,
  PROPERTY_TYPES,
  PropertyType,
  Trip,
} from '../types/travel';

interface AccommodationManagerViewProps {
  trip: Trip | null;
  accommodations: Accommodation[];
  currencyRates: CurrencyRate[];
  onAddAccommodation: (acc: Accommodation) => void;
  onUpdateAccommodation: (acc: Accommodation) => void;
  onDeleteAccommodation: (accId: string) => void;
  onSyncToBudget: (expense: Expense) => void;
}

export function AccommodationManagerView({
  trip,
  accommodations,
  currencyRates,
  onAddAccommodation,
  onUpdateAccommodation,
  onDeleteAccommodation,
  onSyncToBudget,
}: AccommodationManagerViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [syncedId, setSyncedId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [propertyType, setPropertyType] = useState<PropertyType>('Hotel');
  const [checkIn, setCheckIn] = useState(trip?.startDate || '');
  const [checkOut, setCheckOut] = useState(trip?.endDate || '');
  const [bookingReference, setBookingReference] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [cost, setCost] = useState('');
  const [currency, setCurrency] = useState(trip?.baseCurrency || 'USD');
  const [notes, setNotes] = useState('');

  if (!trip) {
    return (
      <div className="bg-white border border-[#E3DACB] rounded-xl p-10 text-center text-sm text-[#4D5953]">
        Select or create a trip first to save hotel and lodging details.
      </div>
    );
  }

  const totalNights = accommodations.reduce(
    (sum, a) => sum + getNightsCount(a.checkIn, a.checkOut),
    0
  );
  const totalCostBase = accommodations.reduce(
    (sum, a) => sum + convertCurrency(a.cost, a.currency, trip.baseCurrency, currencyRates),
    0
  );

  const openNew = () => {
    setEditingId(null);
    setName('');
    setPropertyType('Boutique Inn');
    setCheckIn(trip.startDate);
    setCheckOut(trip.endDate);
    setBookingReference('');
    setAddress('');
    setPhone('');
    setEmail('');
    setCost('');
    setCurrency(trip.baseCurrency);
    setNotes('');
    setShowForm(true);
  };

  const openEdit = (acc: Accommodation) => {
    setEditingId(acc.id);
    setName(acc.name);
    setPropertyType(acc.propertyType);
    setCheckIn(acc.checkIn);
    setCheckOut(acc.checkOut);
    setBookingReference(acc.bookingReference);
    setAddress(acc.address);
    setPhone(acc.phone);
    setEmail(acc.email);
    setCost(String(acc.cost));
    setCurrency(acc.currency);
    setNotes(acc.notes);
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const record: Accommodation = {
      id: editingId ?? createId('acc'),
      tripId: trip.id,
      name: name.trim(),
      propertyType,
      checkIn,
      checkOut,
      bookingReference: bookingReference.trim(),
      address: address.trim(),
      phone: phone.trim(),
      email: email.trim(),
      cost: Math.max(0, Number(cost) || 0),
      currency,
      notes: notes.trim(),
    };
    if (editingId) {
      onUpdateAccommodation(record);
    } else {
      onAddAccommodation(record);
    }
    setShowForm(false);
  };

  const handleCopyRef = (id: string, ref: string) => {
    if (!ref) return;
    navigator.clipboard?.writeText(ref).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
  };

  const handleLogToBudget = (acc: Accommodation) => {
    const nights = getNightsCount(acc.checkIn, acc.checkOut);
    onSyncToBudget({
      id: createId('exp'),
      tripId: trip.id,
      category: 'accommodation',
      title: `${acc.name} (${nights} ${nights === 1 ? 'night' : 'nights'})`,
      amount: acc.cost,
      currency: acc.currency,
      date: acc.checkIn || new Date().toISOString().slice(0, 10),
      paid: false,
      notes: acc.bookingReference ? `Booking ref: ${acc.bookingReference}` : acc.address,
    });
    setSyncedId(acc.id);
    setTimeout(() => setSyncedId((curr) => (curr === acc.id ? null : curr)), 2400);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#74807A]">{trip.title}</p>
          <h1 className="text-2xl font-semibold text-[#1C2420] mt-0.5">Accommodation Manager</h1>
          <p className="text-xs text-[#74807A] mt-1">
            Organize stays, check-in dates, booking references, addresses, and contact records.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1F4E3D] hover:bg-[#15382B] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Accommodation
        </button>
      </div>

      {/* Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 bg-white border border-[#E3DACB] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#EFE8DC]">
        <div className="p-5">
          <p className="text-xs text-[#74807A]">Booked Properties</p>
          <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[#1C2420]">
            {accommodations.length}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#74807A]">Total Nights Covered</p>
          <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[#1F4E3D]">
            {totalNights}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#74807A]">Total Stay Cost ({trip.baseCurrency})</p>
          <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-[#C46243]">
            {formatMoney(totalCostBase, trip.baseCurrency, currencyRates)}
          </p>
        </div>
      </section>

      {/* Add / Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#1F4E3D]/40 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#EFE8DC]">
            <h2 className="text-lg font-semibold text-[#1C2420]">
              {editingId ? 'Edit Accommodation' : 'Add Stay Details'}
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

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-[#4D5953] mb-1">
                Property Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Hotel Villa Cimbrone"
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Property Type</label>
              <select
                value={propertyType}
                onChange={(e) => setPropertyType(e.target.value as PropertyType)}
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              >
                {PROPERTY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Check-in Date</label>
              <input
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#DFD5C5] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">
                Check-out Date
              </label>
              <input
                type="date"
                value={checkOut}
                min={checkIn}
                onChange={(e) => setCheckOut(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#DFD5C5] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">
                Booking Reference
              </label>
              <input
                type="text"
                value={bookingReference}
                onChange={(e) => setBookingReference(e.target.value)}
                placeholder="e.g., HTL-82394"
                className="w-full px-3 py-2 text-sm font-mono border border-[#DFD5C5] rounded-lg"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Full Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street address, postal code, city"
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+81 75-555-0194"
                className="w-full px-3 py-2 text-sm font-mono border border-[#DFD5C5] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="desk@hotel.example"
                className="w-full px-3 py-2 text-sm border border-[#DFD5C5] rounded-lg"
              />
            </div>
            <div className="grid grid-cols-5 gap-2">
              <div className="col-span-3">
                <label className="block text-xs font-medium text-[#4D5953] mb-1">Total Cost</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={cost}
                  onChange={(e) => setCost(e.target.value)}
                  placeholder="480"
                  className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-[#DFD5C5] rounded-lg"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-medium text-[#4D5953] mb-1">Currency</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full px-2 py-2 text-sm font-mono border border-[#DFD5C5] rounded-lg"
                >
                  {currencyRates.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.code}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-[#4D5953] mb-1">
                Check-in & Property Notes
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Check-in window, luggage drop, breakfast details, cancellation cutoff..."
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
              {editingId ? 'Save Changes' : 'Save Accommodation'}
            </button>
          </div>
        </form>
      )}

      {/* Accommodations List */}
      {accommodations.length === 0 ? (
        <div className="bg-white border border-[#E3DACB] rounded-xl p-10 text-center space-y-2">
          <Building2 className="w-7 h-7 text-[#74807A] mx-auto" strokeWidth={1.5} />
          <p className="text-sm text-[#4D5953]">No accommodations logged for this trip yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {accommodations.map((acc) => {
            const nights = getNightsCount(acc.checkIn, acc.checkOut);
            const perNight = nights > 0 ? acc.cost / nights : acc.cost;
            return (
              <article
                key={acc.id}
                className="bg-white border border-[#E3DACB] rounded-xl p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#74807A]">
                        {acc.propertyType} · {nights} {nights === 1 ? 'night' : 'nights'}
                      </p>
                      <h2 className="text-lg font-semibold text-[#1C2420] mt-0.5">{acc.name}</h2>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <p className="text-base font-semibold text-[#1C2420]">
                        {formatMoney(acc.cost, acc.currency, currencyRates)}
                      </p>
                      <p className="text-[11px] text-[#74807A]">
                        {formatMoney(perNight, acc.currency, currencyRates)} / night
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 py-3 border-y border-[#EFE8DC] text-xs">
                    <div>
                      <span className="text-[#74807A] block">Check-in</span>
                      <span className="font-mono tabular-nums text-[#1C2420] inline-flex items-center gap-1 mt-0.5">
                        <Calendar className="w-3 h-3 text-[#1F4E3D]" />
                        {acc.checkIn || 'TBD'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#74807A] block">Check-out</span>
                      <span className="font-mono tabular-nums text-[#1C2420] inline-flex items-center gap-1 mt-0.5">
                        <Calendar className="w-3 h-3 text-[#C46243]" />
                        {acc.checkOut || 'TBD'}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs text-[#4D5953]">
                    {acc.bookingReference && (
                      <div className="flex items-center justify-between gap-2">
                        <span>
                          Reference:{' '}
                          <strong className="font-mono text-[#1C2420]">
                            {acc.bookingReference}
                          </strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyRef(acc.id, acc.bookingReference)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1F4E3D] hover:underline cursor-pointer"
                        >
                          {copiedId === acc.id ? (
                            <>
                              <Check className="w-3 h-3" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" /> Copy
                            </>
                          )}
                        </button>
                      </div>
                    )}
                    {acc.address && (
                      <p className="flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#74807A] mt-0.5 shrink-0" />
                        <span>{acc.address}</span>
                      </p>
                    )}
                    <div className="flex flex-wrap gap-x-4 gap-y-1">
                      {acc.phone && (
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                          <Phone className="w-3 h-3 text-[#74807A]" />
                          {acc.phone}
                        </span>
                      )}
                      {acc.email && (
                        <span className="inline-flex items-center gap-1.5 text-[11px]">
                          <Mail className="w-3 h-3 text-[#74807A]" />
                          {acc.email}
                        </span>
                      )}
                    </div>
                    {acc.notes && <p className="text-[#74807A] pt-1">{acc.notes}</p>}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EFE8DC] flex flex-wrap items-center justify-between gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => handleLogToBudget(acc)}
                    className="font-medium text-[#1F4E3D] hover:underline cursor-pointer"
                  >
                    {syncedId === acc.id ? '✓ Added to Budget Ledger' : 'Add cost to Budget Ledger'}
                  </button>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => openEdit(acc)}
                      className="inline-flex items-center gap-1 text-[#4D5953] hover:text-[#1C2420] cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteAccommodation(acc.id)}
                      className="inline-flex items-center gap-1 text-[#74807A] hover:text-[#A24A2E] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
// AccommodationManagerView: primary logic & state handlers [part 2/4]
// AccommodationManagerView: edge cases, helpers & integration [part 3/4]
// AccommodationManagerView: UI bindings & interactions [part 4/4]
