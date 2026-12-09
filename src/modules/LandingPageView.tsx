/** Editorial landing page and quick trip creation workspace entry. */
import React, { useState } from 'react';
import { ArrowRight, ArrowUpRight, Calendar, Compass, MapPin } from 'lucide-react';
import { LocalMediaImage } from '../components/LocalMediaImage';
import { BUNDLED_IMAGES } from '../data/seedData';
import {
  computeTripPlanningProgress,
  createId,
  formatDateRange,
  getTripDayCount,
} from '../storage/workspaceStorage';
import { ModuleId, Trip, WorkspaceState } from '../types/travel';

interface LandingPageViewProps {
  state: WorkspaceState;
  onEnterWorkspace: (module?: ModuleId, tripId?: string) => void;
  onQuickCreateTrip: (trip: Trip) => void;
}

export function LandingPageView({
  state,
  onEnterWorkspace,
  onQuickCreateTrip,
}: LandingPageViewProps) {
  const [quickTitle, setQuickTitle] = useState('');
  const [quickDestination, setQuickDestination] = useState('');
  const [quickCountry, setQuickCountry] = useState('');
  const [quickStart, setQuickStart] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  });
  const [quickEnd, setQuickEnd] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 35);
    return d.toISOString().slice(0, 10);
  });
  const [formError, setFormError] = useState<string | null>(null);

  const featuredTrips = state.trips.slice(0, 3);
  const totalScheduledItems = state.itineraryItems.length;
  const totalSavedDestinations = state.destinations.length;

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim() || !quickDestination.trim()) {
      setFormError('Please enter both a trip title and a destination.');
      return;
    }
    if (quickEnd < quickStart) {
      setFormError('End date must be on or after the start date.');
      return;
    }
    setFormError(null);
    const now = new Date().toISOString();
    const newTrip: Trip = {
      id: createId('trip'),
      title: quickTitle.trim(),
      destinationName: quickDestination.trim(),
      country: quickCountry.trim() || 'Unspecified',
      region: '',
      startDate: quickStart,
      endDate: quickEnd,
      travelers: ['Elena Vance'],
      description: `Personal travel plan for ${quickDestination.trim()}.`,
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
      createdAt: now,
      updatedAt: now,
    };
    onQuickCreateTrip(newTrip);
  };

  return (
    <div className="min-h-screen w-full bg-[#FAF6F0] text-[#1C2420] flex flex-col">
      {/* Strict 3-Zone Full-Width Top Navigation Bar */}
      <header className="sticky top-0 z-40 w-full h-16 bg-[#FAF6F0]/95 backdrop-blur-sm border-b border-[#E3DACB] px-5 sm:px-8 lg:px-12 flex items-center justify-between gap-8">
        <a
          href="#top"
          className="font-editorial text-2xl font-semibold tracking-tight text-[#1F4E3D] whitespace-nowrap shrink-0"
        >
          TripForge
        </a>

        <nav
          className="hidden md:flex items-center gap-8 text-sm font-medium text-[#4D5953]"
          aria-label="Landing page sections"
        >
          <a
            href="#capabilities"
            className="hover:text-[#1F4E3D] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Capabilities
          </a>
          <a
            href="#journeys"
            className="hover:text-[#1F4E3D] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Journeys
          </a>
          <a
            href="#local-first"
            className="hover:text-[#1F4E3D] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Local Storage
          </a>
          <a
            href="#start-trip"
            className="hover:text-[#1F4E3D] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Start a Trip
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onEnterWorkspace('dashboard')}
            className="px-4 py-2 text-xs font-medium text-white bg-[#1F4E3D] hover:bg-[#15382B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open Workspace
          </button>
        </div>
      </header>

      {/* Full-Bleed 2-Column Editorial Hero (Zero Left/Right Margins) */}
      <section
        id="top"
        className="w-full grid grid-cols-1 lg:grid-cols-12 items-stretch border-b border-[#E3DACB]"
      >
        <div className="lg:col-span-6 px-6 sm:px-10 lg:px-14 py-14 lg:py-20 flex flex-col justify-between gap-10 bg-[#FAF6F0]">
          <div className="space-y-6">
            <p className="text-xs font-medium text-[#7D6D8F]">
              Personal Travel Planning Workspace · Local-First & Private
            </p>
            <h1
              className="font-editorial font-semibold text-[#1C2420] tracking-tight leading-[1.08]"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)' }}
            >
              Craft thoughtful journeys, entirely in your own hands.
            </h1>
            <p className="text-base text-[#4D5953] leading-relaxed max-w-xl">
              TripForge organizes every stage of personal travel in one calm workspace—day-by-day
              drag-and-drop itineraries, manual-rate budgets, stays, reusable packing templates,
              local document attachments, and offline route maps stored right in your browser.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-2">
            <button
              type="button"
              onClick={() => onEnterWorkspace('dashboard')}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#1F4E3D] hover:bg-[#15382B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Travel Dashboard
              <ArrowRight className="w-4 h-4" />
            </button>
            <a
              href="#start-trip"
              className="text-sm font-medium text-[#1F4E3D] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Start a new trip below
            </a>
          </div>
        </div>

        <div className="lg:col-span-6 relative min-h-[340px] lg:min-h-[540px] bg-[#EAE2D6] border-t lg:border-t-0 lg:border-l border-[#E3DACB]">
          <LocalMediaImage
            src={BUNDLED_IMAGES.kyoto}
            alt="Kyoto wooden temple walkway framed by green moss gardens and autumn maple trees"
            fallbackLabel="Kyoto & Naoshima Autumn Architecture"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/80 via-black/40 to-transparent pointer-events-none" />
          <div className="absolute bottom-6 left-6 right-6 lg:left-8 lg:right-8 flex flex-wrap items-end justify-between gap-4 text-white">
            <div>
              <p className="text-xs text-white/85">Featured Workspace Sample · Kansai & Kagawa</p>
              <p className="font-editorial text-xl font-semibold mt-0.5">
                Kyoto & Naoshima Autumn Architecture
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onEnterWorkspace('itinerary', state.trips[0]?.id)
              }
              className="inline-flex items-center gap-1.5 text-xs font-medium text-white border-b border-white/70 hover:border-white pb-0.5 whitespace-nowrap cursor-pointer"
            >
              Inspect itinerary
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column Workspace Metrics Strip (Zero Outer Side Gaps) */}
      <section className="w-full grid grid-cols-2 lg:grid-cols-4 bg-white border-b border-[#E3DACB] divide-y lg:divide-y-0 divide-x divide-[#E3DACB]">
        <div className="px-6 sm:px-8 lg:px-10 py-6">
          <p className="text-xs text-[#74807A]">Integrated Planning Modules</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-[#1F4E3D]">10</p>
          <p className="mt-1 text-xs text-[#4D5953]">Dashboard to printable PDF reports</p>
        </div>

        <div className="px-6 sm:px-8 lg:px-10 py-6">
          <p className="text-xs text-[#74807A]">Active Workspace Trips</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-[#1C2420]">
            {state.trips.length}
          </p>
          <p className="mt-1 text-xs text-[#4D5953] font-mono tabular-nums">
            {totalScheduledItems} scheduled timeline items
          </p>
        </div>

        <div className="px-6 sm:px-8 lg:px-10 py-6">
          <p className="text-xs text-[#74807A]">Saved Destination Dossiers</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-[#C46243]">
            {totalSavedDestinations}
          </p>
          <p className="mt-1 text-xs text-[#4D5953]">
            Across {state.destinationCollections.length} personal collections
          </p>
        </div>

        <div className="px-6 sm:px-8 lg:px-10 py-6">
          <p className="text-xs text-[#74807A]">Persistence & Export</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-[#7D6D8F]">
            100% Local
          </p>
          <p className="mt-1 text-xs text-[#4D5953]">LocalStorage, IndexedDB, JSON & PDF</p>
        </div>
      </section>

      {/* Section 2: Asymmetric Capabilities Grid (Full-Width Flush Architecture) */}
      <section id="capabilities" className="w-full border-b border-[#E3DACB]">
        <div className="px-6 sm:px-10 lg:px-14 py-10 border-b border-[#E3DACB] flex flex-wrap items-end justify-between gap-4 bg-[#FAF6F0]">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#C46243]">Core Modules</p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-semibold text-[#1C2420]">
              Every detail of a trip connected in one workspace
            </h2>
          </div>
          <p className="text-xs text-[#4D5953] max-w-sm">
            No fabricated flight availability or external tracking—just clear structure for the
            plans, reservations, and rates you enter.
          </p>
        </div>

        {/* Row 1: 7 + 5 Asymmetric Split */}
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 border-b border-[#E3DACB]">
          <button
            type="button"
            onClick={() => onEnterWorkspace('itinerary')}
            className="lg:col-span-7 text-left bg-white hover:bg-[#FAF6F0]/70 transition-colors p-7 sm:p-10 lg:p-12 border-b lg:border-b-0 lg:border-r border-[#E3DACB] flex flex-col justify-between gap-6 cursor-pointer"
          >
            <div className="space-y-3">
              <p className="font-mono text-xs text-[#1F4E3D]">01. Itinerary Planner</p>
              <h3 className="font-editorial text-2xl font-semibold text-[#1C2420]">
                Day-by-day timelines with drag-and-drop ordering
              </h3>
              <p className="text-sm text-[#4D5953] leading-relaxed max-w-xl">
                Sequence activities, time slots, and transit segments—trains, ferries, walks, and
                flights—across every day of your trip. Drag entries smoothly between days or adjust
                order with one click.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1F4E3D]">
              Open Itinerary Planner
              <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onEnterWorkspace('budget')}
            className="lg:col-span-5 text-left bg-[#F4EDE2] hover:bg-[#EFE6D8] transition-colors p-7 sm:p-10 lg:p-12 flex flex-col justify-between gap-6 cursor-pointer"
          >
            <div className="space-y-3">
              <p className="font-mono text-xs text-[#C46243]">02. Budget Planner</p>
              <h3 className="font-editorial text-2xl font-semibold text-[#1C2420]">
                Category budgets & manual exchange rates
              </h3>
              <p className="text-sm text-[#4D5953] leading-relaxed">
                Track transportation, lodging, food, activities, and miscellaneous costs with
                editable manual currency rates and side-by-side trip comparisons.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A24A2E]">
              Open Budget Planner
              <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>

        {/* Row 2: 4 + 4 + 4 Flush Columns */}
        <div className="w-full grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E3DACB] bg-white">
          <button
            type="button"
            onClick={() => onEnterWorkspace('maps')}
            className="text-left p-7 sm:p-9 lg:p-10 hover:bg-[#FAF6F0]/70 transition-colors flex flex-col justify-between gap-5 cursor-pointer"
          >
            <div className="space-y-2.5">
              <p className="font-mono text-xs text-[#1F4E3D]">03. Maps & Routes</p>
              <h3 className="font-editorial text-xl font-semibold text-[#1C2420]">
                Offline vector maps with verified vs. estimated legs
              </h3>
              <p className="text-xs text-[#4D5953] leading-relaxed">
                Plot ordered trip stops on locally bundled cartography, record manual distances, and
                clearly distinguish verified timetables from planning estimates.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1F4E3D]">
              Explore Maps & Routes <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onEnterWorkspace('documents')}
            className="text-left p-7 sm:p-9 lg:p-10 hover:bg-[#FAF6F0]/70 transition-colors flex flex-col justify-between gap-5 cursor-pointer"
          >
            <div className="space-y-2.5">
              <p className="font-mono text-xs text-[#7D6D8F]">04. Stays, Packing & Vault</p>
              <h3 className="font-editorial text-xl font-semibold text-[#1C2420]">
                Accommodations, templates & local file attachments
              </h3>
              <p className="text-xs text-[#4D5953] leading-relaxed">
                Keep hotel confirmation codes, reusable packing checklists, and local PDF or image
                tickets stored privately in browser IndexedDB.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#4B3F59]">
              Open Travel Documents <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onEnterWorkspace('reports')}
            className="text-left p-7 sm:p-9 lg:p-10 hover:bg-[#FAF6F0]/70 transition-colors flex flex-col justify-between gap-5 cursor-pointer"
          >
            <div className="space-y-2.5">
              <p className="font-mono text-xs text-[#C46243]">05. Travel Reports</p>
              <h3 className="font-editorial text-xl font-semibold text-[#1C2420]">
                Printable itineraries & JSON / PDF exports
              </h3>
              <p className="text-xs text-[#4D5953] leading-relaxed">
                Generate clean trip dossiers with expense breakdowns, check-in references, and
                day-by-day schedules ready to print or archive as PDF and JSON.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#A24A2E]">
              Open Travel Reports <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>
      </section>

      {/* Section 3: Live Workspace Journeys Showcase (Full-Width 3-Column Strip) */}
      <section id="journeys" className="w-full border-b border-[#E3DACB]">
        <div className="px-6 sm:px-10 lg:px-14 py-10 border-b border-[#E3DACB] flex flex-wrap items-end justify-between gap-4 bg-[#FAF6F0]">
          <div>
            <p className="text-xs font-medium text-[#1F4E3D]">Ready Inside Your Workspace</p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-semibold text-[#1C2420]">
              Sample & saved journeys you can edit immediately
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onEnterWorkspace('destinations')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1F4E3D] hover:underline whitespace-nowrap cursor-pointer"
          >
            Browse Destination Explorer
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="w-full grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E3DACB] bg-white">
          {featuredTrips.map((trip) => {
            const progress = computeTripPlanningProgress(state, trip);
            return (
              <article key={trip.id} className="flex flex-col justify-between">
                <div>
                  <div className="aspect-[4/3] relative bg-[#EAE2D6] overflow-hidden">
                    <LocalMediaImage
                      src={trip.coverImageUrl}
                      alt={trip.title}
                      fallbackLabel={trip.destinationName}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 via-black/30 to-transparent pointer-events-none" />
                    <div className="absolute bottom-3 left-5 right-5 flex items-center justify-between text-xs text-white">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {trip.destinationName}, {trip.country}
                      </span>
                      <span className="font-mono tabular-nums">
                        {getTripDayCount(trip.startDate, trip.endDate)} days
                      </span>
                    </div>
                  </div>

                  <div className="p-6 lg:p-8 space-y-3">
                    <p className="text-xs text-[#74807A]">
                      {trip.category} · {formatDateRange(trip.startDate, trip.endDate)}
                    </p>
                    <h3 className="font-editorial text-xl font-semibold text-[#1C2420]">
                      {trip.title}
                    </h3>
                    <p className="text-xs text-[#4D5953] leading-relaxed">{trip.description}</p>
                  </div>
                </div>

                <div className="px-6 lg:px-8 py-4 border-t border-[#EFE8DC] flex items-center justify-between text-xs">
                  <span className="font-mono tabular-nums text-[#74807A]">
                    Progress: {progress.percent}%
                  </span>
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => onEnterWorkspace('itinerary', trip.id)}
                      className="font-medium text-[#1F4E3D] hover:underline cursor-pointer"
                    >
                      Open Itinerary
                    </button>
                    <button
                      type="button"
                      onClick={() => onEnterWorkspace('reports', trip.id)}
                      className="text-[#4D5953] hover:text-[#1C2420] cursor-pointer"
                    >
                      Report
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 4: Local-First Architecture & Quick Trip Creator Split */}
      <section
        id="local-first"
        className="w-full grid grid-cols-1 lg:grid-cols-12 border-b border-[#E3DACB]"
      >
        <div className="lg:col-span-6 bg-[#F4EDE2] px-6 sm:px-10 lg:px-14 py-12 lg:py-16 border-b lg:border-b-0 lg:border-r border-[#E3DACB] flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <p className="text-xs font-medium text-[#7D6D8F]">Built for Offline Independence</p>
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#1C2420]">
              Your travel archive stays on your device
            </h2>
            <p className="text-sm text-[#4D5953] leading-relaxed">
              TripForge runs without accounts, cloud lock-in, or fabricated live pricing feeds.
              Structured itineraries and budgets save instantly to LocalStorage, local images and
              booking attachments live in IndexedDB, and full JSON backups keep your records
              portable.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-6 border-t border-[#DFD5C5] text-xs">
            <div>
              <p className="font-semibold text-[#1C2420]">Transparent Data Distinction</p>
              <p className="text-[#4D5953] mt-1 leading-relaxed">
                Every exchange rate is manually entered, and every route leg is explicitly labeled
                Verified or Estimated.
              </p>
            </div>
            <div>
              <p className="font-semibold text-[#1C2420]">Instant Print & Archival</p>
              <p className="text-[#4D5953] mt-1 leading-relaxed">
                Export single trips or your complete workspace to JSON, or download formatted PDF
                itineraries offline.
              </p>
            </div>
          </div>
        </div>

        {/* Quick Trip Starter Form */}
        <div id="start-trip" className="lg:col-span-6 bg-white px-6 sm:px-10 lg:px-14 py-12 lg:py-16">
          <div className="space-y-2 mb-6">
            <p className="text-xs font-medium text-[#1F4E3D]">Start Planning Immediately</p>
            <h2 className="text-2xl font-semibold text-[#1C2420]">Create your next trip</h2>
            <p className="text-xs text-[#74807A]">
              Enter a title, destination, and travel dates to open directly in the Itinerary
              Planner.
            </p>
          </div>

          <form onSubmit={handleQuickSubmit} className="space-y-4">
            {formError && (
              <div className="px-3.5 py-2.5 rounded-lg bg-[#F9ECE7] text-[#A24A2E] text-xs font-medium">
                {formError}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#4D5953] mb-1.5">
                Trip Title *
              </label>
              <input
                type="text"
                required
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder="e.g., Lisbon & Sintra Spring Escape"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF6F0] border border-[#DFD5C5] rounded-lg text-[#1C2420]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#4D5953] mb-1.5">
                  Destination *
                </label>
                <input
                  type="text"
                  required
                  value={quickDestination}
                  onChange={(e) => setQuickDestination(e.target.value)}
                  placeholder="e.g., Lisbon"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF6F0] border border-[#DFD5C5] rounded-lg text-[#1C2420]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4D5953] mb-1.5">Country</label>
                <input
                  type="text"
                  value={quickCountry}
                  onChange={(e) => setQuickCountry(e.target.value)}
                  placeholder="e.g., Portugal"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF6F0] border border-[#DFD5C5] rounded-lg text-[#1C2420]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                  value={quickStart}
                  onChange={(e) => setQuickStart(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-[#FAF6F0] border border-[#DFD5C5] rounded-lg text-[#1C2420]"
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
                  min={quickStart}
                  value={quickEnd}
                  onChange={(e) => setQuickEnd(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-[#FAF6F0] border border-[#DFD5C5] rounded-lg text-[#1C2420]"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-medium text-white bg-[#1F4E3D] hover:bg-[#15382B] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Compass className="w-4 h-4" />
                Create Trip & Open Planner
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Quiet Full-Width Footer */}
      <footer className="w-full bg-[#FAF6F0] px-6 sm:px-10 lg:px-14 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#74807A]">
        <div className="flex items-center gap-3">
          <span className="font-editorial text-base font-semibold text-[#1F4E3D]">TripForge</span>
          <span aria-hidden="true">·</span>
          <span>Personal travel planning & itinerary management workspace</span>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <button
            type="button"
            onClick={() => onEnterWorkspace('dashboard')}
            className="hover:text-[#1F4E3D] cursor-pointer"
          >
            Dashboard
          </button>
          <button
            type="button"
            onClick={() => onEnterWorkspace('itinerary')}
            className="hover:text-[#1F4E3D] cursor-pointer"
          >
            Itinerary
          </button>
          <button
            type="button"
            onClick={() => onEnterWorkspace('budget')}
            className="hover:text-[#1F4E3D] cursor-pointer"
          >
            Budget
          </button>
          <button
            type="button"
            onClick={() => onEnterWorkspace('maps')}
            className="hover:text-[#1F4E3D] cursor-pointer"
          >
            Maps & Routes
          </button>
          <button
            type="button"
            onClick={() => onEnterWorkspace('reports')}
            className="hover:text-[#1F4E3D] cursor-pointer"
          >
            Reports
          </button>
        </div>
      </footer>
    </div>
  );
}
// LandingPageView: primary logic & state handlers [part 2/5]
// LandingPageView: edge cases, helpers & integration [part 3/5]
// LandingPageView: UI bindings & interactions [part 4/5]
// LandingPageView: advanced features & exports [part 5/5]
