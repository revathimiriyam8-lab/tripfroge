/** Workspace dashboard overview showing active trips and planning metrics. */
import { ArrowUpRight, Calendar, Compass, Plus, Users } from 'lucide-react';
import { LocalMediaImage } from '../components/LocalMediaImage';
import {
  computeTripPlanningProgress,
  convertCurrency,
  formatDateRange,
  formatMoney,
  getTripBudgetTargetTotal,
  getTripDayCount,
  isTripPast,
} from '../storage/workspaceStorage';
import { ModuleId, Trip, WorkspaceState } from '../types/travel';

interface DashboardViewProps {
  state: WorkspaceState;
  activeTripId: string;
  onSelectTrip: (tripId: string, goToModule?: ModuleId) => void;
  onCreateNewTrip: () => void;
  onNavigate: (module: ModuleId) => void;
}

export function DashboardView({
  state,
  activeTripId,
  onSelectTrip,
  onCreateNewTrip,
  onNavigate,
}: DashboardViewProps) {
  const upcomingTrips = state.trips
    .filter((t) => !isTripPast(t))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const pastTrips = state.trips
    .filter((t) => isTripPast(t))
    .sort((a, b) => b.startDate.localeCompare(a.startDate));

  // Aggregate travel budget in USD across all trips using manual exchange rates
  const totalBudgetTargetUSD = state.trips.reduce((sum, trip) => {
    const tripTarget = getTripBudgetTargetTotal(trip);
    return sum + convertCurrency(tripTarget, trip.baseCurrency, 'USD', state.currencyRates);
  }, 0);

  const totalLoggedExpensesUSD = state.expenses.reduce((sum, exp) => {
    return sum + convertCurrency(exp.amount, exp.currency, 'USD', state.currencyRates);
  }, 0);

  const upcomingBudgetTargetUSD = upcomingTrips.reduce((sum, trip) => {
    const tripTarget = getTripBudgetTargetTotal(trip);
    return sum + convertCurrency(tripTarget, trip.baseCurrency, 'USD', state.currencyRates);
  }, 0);

  const upcomingExpensesUSD = state.expenses
    .filter((e) => upcomingTrips.some((t) => t.id === e.tripId))
    .reduce(
      (sum, exp) => sum + convertCurrency(exp.amount, exp.currency, 'USD', state.currencyRates),
      0
    );

  const featuredTrip: Trip | undefined =
    upcomingTrips.find((t) => t.id === activeTripId) || upcomingTrips[0] || state.trips[0];

  const featuredProgress = featuredTrip
    ? computeTripPlanningProgress(state, featuredTrip)
    : null;

  return (
    <div className="space-y-10">
      {/* Featured Upcoming Journey Split Anchor */}
      {featuredTrip ? (
        <section className="bg-white border border-[#E3DACB] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-[320px]">
            <LocalMediaImage
              src={featuredTrip.coverImageUrl}
              alt={featuredTrip.title}
              fallbackLabel={featuredTrip.destinationName}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/75 via-black/30 to-transparent pointer-events-none" />
            <div className="absolute bottom-4 left-5 right-5 text-white">
              <p className="text-xs text-white/85">
                {featuredTrip.destinationName} · {featuredTrip.country}
              </p>
              <p className="font-mono text-xs tabular-nums text-white/90 mt-0.5">
                {formatDateRange(featuredTrip.startDate, featuredTrip.endDate)} ·{' '}
                {getTripDayCount(featuredTrip.startDate, featuredTrip.endDate)} days
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 p-6 lg:p-8 flex flex-col justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#74807A] mb-2">
                <span className="font-medium text-[#1F4E3D]">
                  {isTripPast(featuredTrip) ? 'Archived Journey' : 'Next Upcoming Journey'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{featuredTrip.category}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {featuredTrip.travelers.length}{' '}
                  {featuredTrip.travelers.length === 1 ? 'traveler' : 'travelers'}
                </span>
              </div>

              <h1 className="text-2xl lg:text-3xl font-semibold text-[#1C2420] tracking-tight leading-snug">
                {featuredTrip.title}
              </h1>
              <p className="mt-3 text-sm text-[#4D5953] leading-relaxed max-w-2xl">
                {featuredTrip.description}
              </p>
            </div>

            {featuredProgress && (
              <div className="pt-5 border-t border-[#ECE4D8] space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#1C2420]">Planning progress</span>
                  <span className="font-mono tabular-nums text-[#1F4E3D] font-medium">
                    {featuredProgress.completedChecks}/{featuredProgress.totalChecks} milestones ·{' '}
                    {featuredProgress.percent}%
                  </span>
                </div>
                <div className="w-full h-2 bg-[#F2EBE0] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#1F4E3D] transition-all duration-300"
                    style={{ width: `${featuredProgress.percent}%` }}
                  />
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#4D5953]">
                  {featuredProgress.milestones.map((m) => (
                    <span key={m.label} className={m.done ? 'text-[#1F4E3D]' : 'text-[#74807A]'}>
                      {m.done ? '✓' : '○'} {m.label}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onSelectTrip(featuredTrip.id, 'itinerary')}
                className="px-4 py-2 text-sm font-medium text-white bg-[#1F4E3D] hover:bg-[#15382B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Itinerary
              </button>
              <button
                type="button"
                onClick={() => onSelectTrip(featuredTrip.id, 'budget')}
                className="px-4 py-2 text-sm font-medium text-[#1C2420] bg-[#F2EBE0] hover:bg-[#E7DEC9] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Review Budget
              </button>
              <button
                type="button"
                onClick={() => onSelectTrip(featuredTrip.id, 'reports')}
                className="px-3 py-2 text-sm font-medium text-[#4D5953] hover:text-[#1F4E3D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Printable Report
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section className="bg-white border border-[#E3DACB] rounded-xl p-10 text-center">
          <Compass className="w-8 h-8 text-[#1F4E3D] mx-auto mb-3" strokeWidth={1.5} />
          <h1 className="text-2xl font-semibold text-[#1C2420]">Start your first travel plan</h1>
          <p className="text-sm text-[#4D5953] mt-2 max-w-md mx-auto">
            Create a trip to build day-by-day itineraries, track budgets with custom exchange rates,
            store local documents, and map your route offline.
          </p>
          <button
            type="button"
            onClick={onCreateNewTrip}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1F4E3D] hover:bg-[#15382B] rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create Trip
          </button>
        </section>
      )}

      {/* Full-Width 4-Column Summary Strip (Single Elevation, Hairline Dividers) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 border border-[#E3DACB] bg-white rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#ECE4D8]">
        <div className="p-5">
          <p className="text-xs text-[#74807A]">Upcoming Journeys</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-[#1C2420]">
            {upcomingTrips.length}
          </p>
          <p className="mt-1 text-xs text-[#4D5953]">
            {pastTrips.length} archived past {pastTrips.length === 1 ? 'trip' : 'trips'}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs text-[#74807A]">Upcoming Budget Planned</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-[#1F4E3D]">
            {formatMoney(upcomingBudgetTargetUSD, 'USD', state.currencyRates)}
          </p>
          <p className="mt-1 text-xs text-[#4D5953] font-mono tabular-nums">
            {formatMoney(upcomingExpensesUSD, 'USD', state.currencyRates)} logged so far
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs text-[#74807A]">All-Time Logged Spend</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-[#C46243]">
            {formatMoney(totalLoggedExpensesUSD, 'USD', state.currencyRates)}
          </p>
          <p className="mt-1 text-xs text-[#4D5953] font-mono tabular-nums">
            of {formatMoney(totalBudgetTargetUSD, 'USD', state.currencyRates)} total target
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs text-[#74807A]">Saved Destinations</p>
          <p className="mt-1.5 text-2xl font-semibold font-mono tabular-nums text-[#7D6D8F]">
            {state.destinations.length}
          </p>
          <p className="mt-1 text-xs text-[#4D5953]">
            Across {state.destinationCollections.length} personal lists
          </p>
        </div>
      </section>

      {/* Upcoming Trips Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-[#1C2420]">Upcoming Trips</h2>
            <p className="text-xs text-[#74807A] mt-0.5">
              Select any trip to manage its daily schedule, budget, stays, and route stops.
            </p>
          </div>
          <button
            type="button"
            onClick={onCreateNewTrip}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1F4E3D] border border-[#1F4E3D]/30 hover:bg-[#E9F1ED] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Trip
          </button>
        </div>

        {upcomingTrips.length === 0 ? (
          <div className="bg-white border border-[#E3DACB] rounded-xl p-8 text-center text-sm text-[#4D5953]">
            No upcoming trips scheduled yet. Create one in Trip Builder to start planning.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {upcomingTrips.map((trip) => {
              const progress = computeTripPlanningProgress(state, trip);
              const tripBudgetTarget = getTripBudgetTargetTotal(trip);
              const tripSpent = state.expenses
                .filter((e) => e.tripId === trip.id)
                .reduce(
                  (sum, e) =>
                    sum +
                    convertCurrency(e.amount, e.currency, trip.baseCurrency, state.currencyRates),
                  0
                );
              const isSelected = trip.id === activeTripId;

              return (
                <article
                  key={trip.id}
                  className={`bg-white border rounded-xl overflow-hidden transition-colors ${
                    isSelected ? 'border-[#1F4E3D]' : 'border-[#E3DACB] hover:border-[#C9BDA8]'
                  }`}
                >
                  <div className="aspect-[16/9] relative overflow-hidden bg-[#F2EBE0]">
                    <LocalMediaImage
                      src={trip.coverImageUrl}
                      alt={trip.title}
                      fallbackLabel={trip.destinationName}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 via-black/25 to-transparent pointer-events-none" />
                    <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-white text-xs">
                      <span>
                        {trip.destinationName} · {trip.country}
                      </span>
                      <span className="font-mono tabular-nums">
                        {getTripDayCount(trip.startDate, trip.endDate)} days
                      </span>
                    </div>
                  </div>

                  <div className="p-5 space-y-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-[#74807A]">
                        <span>
                          {trip.category} · {formatDateRange(trip.startDate, trip.endDate)}
                        </span>
                        {isSelected && (
                          <span className="text-[#1F4E3D] font-medium">Active workspace</span>
                        )}
                      </div>
                      <h3 className="font-editorial text-lg font-semibold text-[#1C2420] mt-1">
                        {trip.title}
                      </h3>
                      <p className="text-xs text-[#4D5953] mt-1.5 line-clamp-2 leading-relaxed">
                        {trip.description}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4 pt-3 border-t border-[#EFE8DC] text-xs">
                      <div>
                        <span className="text-[#74807A] block">Budget logged</span>
                        <span className="font-mono tabular-nums font-medium text-[#1C2420]">
                          {formatMoney(tripSpent, trip.baseCurrency, state.currencyRates)} /{' '}
                          {formatMoney(tripBudgetTarget, trip.baseCurrency, state.currencyRates)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#74807A] block">Planning progress</span>
                        <span className="font-mono tabular-nums font-medium text-[#1F4E3D]">
                          {progress.percent}% ({progress.completedChecks}/{progress.totalChecks})
                        </span>
                      </div>
                    </div>

                    <div className="w-full h-1.5 bg-[#F2EBE0] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#1F4E3D]"
                        style={{ width: `${progress.percent}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="inline-flex items-center gap-1.5 text-xs text-[#4D5953] truncate">
                        <Users className="w-3.5 h-3.5 text-[#74807A] shrink-0" />
                        <span className="truncate">{trip.travelers.join(', ') || 'Solo traveler'}</span>
                      </span>
                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={() => onSelectTrip(trip.id, 'itinerary')}
                          className="text-xs font-medium text-[#1F4E3D] hover:underline whitespace-nowrap cursor-pointer"
                        >
                          Itinerary
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectTrip(trip.id, 'trip-builder')}
                          className="text-xs font-medium text-[#4D5953] hover:text-[#1C2420] whitespace-nowrap cursor-pointer"
                        >
                          Edit
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Two-Column Lower Section: Destination Collections + Past Trips */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2">
        {/* Destination Collections */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-[#1C2420]">Destination Collections</h2>
              <p className="text-xs text-[#74807A] mt-0.5">
                Curated personal wishlists and saved places for future journeys.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('destinations')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1F4E3D] hover:underline whitespace-nowrap cursor-pointer"
            >
              Explore all
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white border border-[#E3DACB] rounded-xl divide-y divide-[#EFE8DC]">
            {state.destinationCollections.map((collection) => {
              const matching = state.destinations.filter((d) =>
                d.collections.includes(collection)
              );
              return (
                <div
                  key={collection}
                  className="p-4 flex items-center justify-between gap-4 hover:bg-[#FAF6F0]/60 transition-colors"
                >
                  <div className="min-w-0">
                    <h3 className="text-sm font-medium text-[#1C2420] truncate">{collection}</h3>
                    <p className="text-xs text-[#74807A] mt-0.5 truncate">
                      {matching.length > 0
                        ? matching.map((d) => d.name).join(' · ')
                        : 'No destinations assigned yet'}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="font-mono text-xs tabular-nums text-[#7D6D8F]">
                      {matching.length} {matching.length === 1 ? 'place' : 'places'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('destinations')}
                      className="text-xs font-medium text-[#1F4E3D] hover:underline cursor-pointer"
                    >
                      Open
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Past Trips Archive */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-[#1C2420]">Past Trips</h2>
              <p className="text-xs text-[#74807A] mt-0.5">
                Completed itineraries and reconciled travel spend.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-medium text-[#1F4E3D] hover:underline whitespace-nowrap cursor-pointer"
            >
              View reports
            </button>
          </div>

          <div className="bg-white border border-[#E3DACB] rounded-xl divide-y divide-[#EFE8DC]">
            {pastTrips.length === 0 ? (
              <div className="p-6 text-xs text-[#74807A] text-center">
                Completed trips with end dates before today appear here automatically.
              </div>
            ) : (
              pastTrips.map((trip) => {
                const spentUSD = state.expenses
                  .filter((e) => e.tripId === trip.id)
                  .reduce(
                    (sum, e) =>
                      sum + convertCurrency(e.amount, e.currency, 'USD', state.currencyRates),
                    0
                  );
                return (
                  <div
                    key={trip.id}
                    className="p-4 flex items-center gap-4 hover:bg-[#FAF6F0]/60 transition-colors"
                  >
                    <div className="w-16 h-12 rounded-lg overflow-hidden shrink-0 bg-[#F2EBE0]">
                      <LocalMediaImage
                        src={trip.coverImageUrl}
                        alt={trip.title}
                        fallbackLabel={trip.country}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onSelectTrip(trip.id, 'reports')}
                        className="text-sm font-medium text-[#1C2420] hover:text-[#1F4E3D] text-left truncate block w-full cursor-pointer"
                      >
                        {trip.title}
                      </button>
                      <p className="text-xs text-[#74807A] flex items-center gap-1.5 mt-0.5">
                        <Calendar className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          {formatDateRange(trip.startDate, trip.endDate)}
                        </span>
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono text-xs tabular-nums font-medium text-[#1C2420]">
                        {formatMoney(spentUSD, 'USD', state.currencyRates)}
                      </p>
                      <p className="text-[11px] text-[#74807A]">final spend</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
// DashboardView: primary logic & state handlers [part 2/4]
// DashboardView: edge cases, helpers & integration [part 3/4]
// DashboardView: UI bindings & interactions [part 4/4]
