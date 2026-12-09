/** Root TripForge application shell and workspace state coordinator. */
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import {
  Building2,
  CalendarRange,
  CheckSquare,
  Compass,
  Download,
  FileBarChart2,
  FileText,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  Plus,
  RotateCcw,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import { INITIAL_WORKSPACE_STATE } from './data/seedData';
import { AccommodationManagerView } from './modules/AccommodationManagerView';
import { BudgetPlannerView } from './modules/BudgetPlannerView';
import { DashboardView } from './modules/DashboardView';
import { DestinationExplorerView } from './modules/DestinationExplorerView';
import { ItineraryPlannerView } from './modules/ItineraryPlannerView';
import { LandingPageView } from './modules/LandingPageView';
import { MapsAndRoutesView } from './modules/MapsAndRoutesView';
import { PackingListView } from './modules/PackingListView';
import { TravelDocumentsView } from './modules/TravelDocumentsView';
import { TravelReportsView } from './modules/TravelReportsView';
import { TripBuilderView } from './modules/TripBuilderView';
import { clearAllLocalFiles } from './storage/indexedDb';
import {
  createId,
  exportWorkspaceJson,
  loadWorkspaceState,
  saveWorkspaceState,
} from './storage/workspaceStorage';
import {
  Accommodation,
  CurrencyRate,
  Destination,
  Expense,
  ExpenseCategory,
  ItineraryItem,
  ModuleId,
  PackingItem,
  PackingTemplate,
  RouteStop,
  TravelDocument,
  Trip,
  WorkspaceState,
} from './types/travel';

interface NavEntry {
  id: ModuleId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'overview' | 'workspace';
}

const NAV_ITEMS: NavEntry[] = [
  { id: 'dashboard', label: 'Travel Dashboard', icon: LayoutDashboard, group: 'overview' },
  { id: 'trip-builder', label: 'Trip Builder', icon: Compass, group: 'overview' },
  { id: 'destinations', label: 'Destination Explorer', icon: MapIcon, group: 'overview' },
  { id: 'itinerary', label: 'Itinerary Planner', icon: CalendarRange, group: 'workspace' },
  { id: 'budget', label: 'Budget Planner', icon: Wallet, group: 'workspace' },
  { id: 'accommodations', label: 'Accommodations', icon: Building2, group: 'workspace' },
  { id: 'packing', label: 'Packing List', icon: CheckSquare, group: 'workspace' },
  { id: 'documents', label: 'Travel Documents', icon: FileText, group: 'workspace' },
  { id: 'maps', label: 'Maps & Routes', icon: MapIcon, group: 'workspace' },
  { id: 'reports', label: 'Travel Reports', icon: FileBarChart2, group: 'workspace' },
];

export default function App() {
  const [state, setState] = useState<WorkspaceState>(() => loadWorkspaceState());
  const [viewMode, setViewMode] = useState<'landing' | 'workspace'>('landing');
  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [activeTripId, setActiveTripId] = useState<string>(
    () => loadWorkspaceState().trips[0]?.id ?? ''
  );
  const [builderEditingTripId, setBuilderEditingTripId] = useState<string | null>(null);
  const [prefillDestinationId, setPrefillDestinationId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [storageNotice, setStorageNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Persist workspace to LocalStorage on every change
  useEffect(() => {
    saveWorkspaceState(state);
  }, [state]);

  // Keep activeTripId valid if trips are deleted or imported
  useEffect(() => {
    if (state.trips.length === 0) {
      if (activeTripId !== '') setActiveTripId('');
    } else if (!state.trips.some((t) => t.id === activeTripId)) {
      setActiveTripId(state.trips[0].id);
    }
  }, [state.trips, activeTripId]);

  const activeTrip: Trip | null =
    state.trips.find((t) => t.id === activeTripId) ?? state.trips[0] ?? null;

  const activeNav = NAV_ITEMS.find((n) => n.id === activeModule) ?? NAV_ITEMS[0];

  const flashNotice = (msg: string) => {
    setStorageNotice(msg);
    setTimeout(() => {
      setStorageNotice((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  // Navigation helpers
  const navigateTo = (module: ModuleId) => {
    setViewMode('workspace');
    setActiveModule(module);
    setMobileMenuOpen(false);
  };

  const handleEnterWorkspace = (module: ModuleId = 'dashboard', tripId?: string) => {
    if (tripId) {
      setActiveTripId(tripId);
    }
    setActiveModule(module);
    setViewMode('workspace');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleQuickCreateFromLanding = (trip: Trip) => {
    setState((prev) => ({
      ...prev,
      trips: [trip, ...prev.trips],
    }));
    setActiveTripId(trip.id);
    setBuilderEditingTripId(trip.id);
    setActiveModule('itinerary');
    setViewMode('workspace');
    flashNotice(`Created "${trip.title}" and saved locally.`);
  };

  const openNewTripBuilder = (destId?: string) => {
    setBuilderEditingTripId(null);
    setPrefillDestinationId(destId ?? null);
    navigateTo('trip-builder');
  };

  const handleSelectTrip = (tripId: string, goToModule?: ModuleId) => {
    setActiveTripId(tripId);
    if (goToModule === 'trip-builder') {
      setBuilderEditingTripId(tripId);
      setPrefillDestinationId(null);
    }
    if (goToModule) {
      navigateTo(goToModule);
    }
  };

  // Trip CRUD
  const handleSaveTrip = (trip: Trip, isNew: boolean) => {
    setState((prev) => ({
      ...prev,
      trips: isNew ? [trip, ...prev.trips] : prev.trips.map((t) => (t.id === trip.id ? trip : t)),
    }));
    setActiveTripId(trip.id);
    setBuilderEditingTripId(trip.id);
    setPrefillDestinationId(null);
  };

  const handleDeleteTrip = (tripId: string) => {
    setState((prev) => ({
      ...prev,
      trips: prev.trips.filter((t) => t.id !== tripId),
      itineraryItems: prev.itineraryItems.filter((i) => i.tripId !== tripId),
      expenses: prev.expenses.filter((e) => e.tripId !== tripId),
      accommodations: prev.accommodations.filter((a) => a.tripId !== tripId),
      packingItems: prev.packingItems.filter((p) => p.tripId !== tripId),
      documents: prev.documents.filter((d) => d.tripId !== tripId),
      routeStops: prev.routeStops.filter((r) => r.tripId !== tripId),
    }));
    if (builderEditingTripId === tripId) {
      setBuilderEditingTripId(null);
    }
  };

  // Itinerary handlers
  const handleAddItineraryItem = (item: ItineraryItem) => {
    setState((prev) => ({ ...prev, itineraryItems: [...prev.itineraryItems, item] }));
  };

  const handleUpdateItineraryItem = (item: ItineraryItem) => {
    setState((prev) => ({
      ...prev,
      itineraryItems: prev.itineraryItems.map((i) => (i.id === item.id ? item : i)),
    }));
  };

  const handleDeleteItineraryItem = (itemId: string) => {
    setState((prev) => ({
      ...prev,
      itineraryItems: prev.itineraryItems.filter((i) => i.id !== itemId),
    }));
  };

  const handleReorderItinerary = (tripId: string, updatedTripItems: ItineraryItem[]) => {
    setState((prev) => ({
      ...prev,
      itineraryItems: [
        ...prev.itineraryItems.filter((i) => i.tripId !== tripId),
        ...updatedTripItems,
      ],
    }));
  };

  // Destination Explorer handlers
  const handleAddDestination = (dest: Destination) => {
    setState((prev) => ({ ...prev, destinations: [dest, ...prev.destinations] }));
  };

  const handleUpdateDestination = (dest: Destination) => {
    setState((prev) => ({
      ...prev,
      destinations: prev.destinations.map((d) => (d.id === dest.id ? dest : d)),
    }));
  };

  const handleDeleteDestination = (destId: string) => {
    setState((prev) => ({
      ...prev,
      destinations: prev.destinations.filter((d) => d.id !== destId),
    }));
  };

  const handleAddCollection = (name: string) => {
    setState((prev) => {
      if (prev.destinationCollections.includes(name)) return prev;
      return { ...prev, destinationCollections: [...prev.destinationCollections, name] };
    });
  };

  // Budget & Currency handlers
  const handleAddExpense = (expense: Expense) => {
    setState((prev) => ({ ...prev, expenses: [expense, ...prev.expenses] }));
  };

  const handleToggleExpensePaid = (expenseId: string) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.map((e) => (e.id === expenseId ? { ...e, paid: !e.paid } : e)),
    }));
  };

  const handleDeleteExpense = (expenseId: string) => {
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== expenseId),
    }));
  };

  const handleUpdateTripBudgetTargets = (
    tripId: string,
    targets: Record<ExpenseCategory, number>
  ) => {
    setState((prev) => ({
      ...prev,
      trips: prev.trips.map((t) =>
        t.id === tripId
          ? { ...t, budgetTargets: targets, updatedAt: new Date().toISOString() }
          : t
      ),
    }));
  };

  const handleUpsertCurrencyRate = (rate: CurrencyRate) => {
    setState((prev) => {
      const exists = prev.currencyRates.some((r) => r.code === rate.code);
      return {
        ...prev,
        currencyRates: exists
          ? prev.currencyRates.map((r) => (r.code === rate.code ? rate : r))
          : [...prev.currencyRates, rate],
      };
    });
  };

  // Accommodation handlers
  const handleAddAccommodation = (acc: Accommodation) => {
    setState((prev) => ({ ...prev, accommodations: [...prev.accommodations, acc] }));
  };

  const handleUpdateAccommodation = (acc: Accommodation) => {
    setState((prev) => ({
      ...prev,
      accommodations: prev.accommodations.map((a) => (a.id === acc.id ? acc : a)),
    }));
  };

  const handleDeleteAccommodation = (accId: string) => {
    setState((prev) => ({
      ...prev,
      accommodations: prev.accommodations.filter((a) => a.id !== accId),
    }));
  };

  // Packing handlers
  const handleAddPackingItem = (item: PackingItem) => {
    setState((prev) => ({ ...prev, packingItems: [...prev.packingItems, item] }));
  };

  const handleTogglePackingItem = (itemId: string) => {
    setState((prev) => ({
      ...prev,
      packingItems: prev.packingItems.map((p) =>
        p.id === itemId ? { ...p, packed: !p.packed } : p
      ),
    }));
  };

  const handleDeletePackingItem = (itemId: string) => {
    setState((prev) => ({
      ...prev,
      packingItems: prev.packingItems.filter((p) => p.id !== itemId),
    }));
  };

  const handleApplyPackingTemplate = (tripId: string, template: PackingTemplate) => {
    setState((prev) => {
      const existingNames = new Set(
        prev.packingItems
          .filter((p) => p.tripId === tripId)
          .map((p) => p.name.toLowerCase())
      );
      const additions: PackingItem[] = template.items
        .filter((it) => !existingNames.has(it.name.toLowerCase()))
        .map((it) => ({
          id: createId('pack'),
          tripId,
          category: it.category,
          name: it.name,
          quantity: it.quantity,
          packed: false,
          essential: it.essential,
        }));
      return { ...prev, packingItems: [...prev.packingItems, ...additions] };
    });
  };

  const handleSavePackingTemplate = (template: PackingTemplate) => {
    setState((prev) => ({
      ...prev,
      packingTemplates: [template, ...prev.packingTemplates],
    }));
  };

  const handleDeletePackingTemplate = (templateId: string) => {
    setState((prev) => ({
      ...prev,
      packingTemplates: prev.packingTemplates.filter((t) => t.id !== templateId),
    }));
  };

  // Documents handlers
  const handleAddDocument = (doc: TravelDocument) => {
    setState((prev) => ({ ...prev, documents: [doc, ...prev.documents] }));
  };

  const handleDeleteDocument = (docId: string) => {
    setState((prev) => ({
      ...prev,
      documents: prev.documents.filter((d) => d.id !== docId),
    }));
  };

  // Maps & Routes handlers
  const handleAddRouteStop = (stop: RouteStop) => {
    setState((prev) => ({ ...prev, routeStops: [...prev.routeStops, stop] }));
  };

  const handleUpdateRouteStop = (stop: RouteStop) => {
    setState((prev) => ({
      ...prev,
      routeStops: prev.routeStops.map((s) => (s.id === stop.id ? stop : s)),
    }));
  };

  const handleDeleteRouteStop = (stopId: string) => {
    setState((prev) => ({
      ...prev,
      routeStops: prev.routeStops.filter((s) => s.id !== stopId),
    }));
  };

  const handleReorderRouteStops = (tripId: string, reordered: RouteStop[]) => {
    setState((prev) => ({
      ...prev,
      routeStops: [...prev.routeStops.filter((s) => s.tripId !== tripId), ...reordered],
    }));
  };

  // Workspace JSON Import & Reset
  const handleImportJson = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<WorkspaceState>;
        if (!parsed || !Array.isArray(parsed.trips)) {
          flashNotice('Invalid JSON file: missing trips array.');
          return;
        }
        const merged: WorkspaceState = {
          version: parsed.version ?? 1,
          trips: parsed.trips,
          itineraryItems: Array.isArray(parsed.itineraryItems) ? parsed.itineraryItems : [],
          destinations: Array.isArray(parsed.destinations) ? parsed.destinations : [],
          destinationCollections: Array.isArray(parsed.destinationCollections)
            ? parsed.destinationCollections
            : INITIAL_WORKSPACE_STATE.destinationCollections,
          expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
          currencyRates:
            Array.isArray(parsed.currencyRates) && parsed.currencyRates.length > 0
              ? parsed.currencyRates
              : INITIAL_WORKSPACE_STATE.currencyRates,
          accommodations: Array.isArray(parsed.accommodations) ? parsed.accommodations : [],
          packingItems: Array.isArray(parsed.packingItems) ? parsed.packingItems : [],
          packingTemplates:
            Array.isArray(parsed.packingTemplates) && parsed.packingTemplates.length > 0
              ? parsed.packingTemplates
              : INITIAL_WORKSPACE_STATE.packingTemplates,
          documents: Array.isArray(parsed.documents) ? parsed.documents : [],
          routeStops: Array.isArray(parsed.routeStops) ? parsed.routeStops : [],
        };
        setState(merged);
        flashNotice('Imported local workspace JSON successfully.');
      } catch {
        flashNotice('Could not parse JSON file.');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleResetWorkspace = async () => {
    await clearAllLocalFiles();
    setState(INITIAL_WORKSPACE_STATE);
    setActiveTripId(INITIAL_WORKSPACE_STATE.trips[0]?.id ?? '');
    setConfirmReset(false);
    flashNotice('Restored default sample trips and cleared local uploads.');
  };

  const overviewNav = NAV_ITEMS.filter((i) => i.group === 'overview');
  const workspaceNav = NAV_ITEMS.filter((i) => i.group === 'workspace');

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand Wordmark */}
      <div className="h-16 px-6 flex items-center justify-between border-b border-[#E3DACB] shrink-0">
        <button
          type="button"
          onClick={() => {
            setViewMode('landing');
            setMobileMenuOpen(false);
          }}
          className="font-editorial text-2xl font-semibold tracking-tight text-[#1F4E3D] whitespace-nowrap cursor-pointer"
          title="Return to TripForge Landing Page"
        >
          TripForge
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-[#4D5953] hover:text-[#1C2420] cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="Primary workspace navigation">
        <div className="space-y-1">
          <p className="px-3 text-[11px] font-medium text-[#74807A] mb-1.5">Overview & Discovery</p>
          {overviewNav.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#1F4E3D] text-white font-medium'
                    : 'text-[#39453F] hover:bg-[#EAE1D3]/75 hover:text-[#1C2420]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#74807A]'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="space-y-1">
          <p className="px-3 text-[11px] font-medium text-[#74807A] mb-1.5">Active Trip Modules</p>
          {workspaceNav.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#1F4E3D] text-white font-medium'
                    : 'text-[#39453F] hover:bg-[#EAE1D3]/75 hover:text-[#1C2420]'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#74807A]'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Local Data Backup & Restore Controls */}
      <div className="p-4 border-t border-[#E3DACB] space-y-2.5 shrink-0">
        <p className="text-[11px] font-medium text-[#74807A]">Local Storage & JSON Backup</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => exportWorkspaceJson(state)}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-white border border-[#DFD5C5] hover:bg-[#FAF6F0] text-[#1C2420] rounded-lg transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#1F4E3D]" />
            Export
          </button>
          <label className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium bg-white border border-[#DFD5C5] hover:bg-[#FAF6F0] text-[#1C2420] rounded-lg transition-colors cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-[#7D6D8F]" />
            Import
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleImportJson}
              className="sr-only"
            />
          </label>
        </div>

        {confirmReset ? (
          <div className="flex items-center justify-between text-[11px] pt-1">
            <button
              type="button"
              onClick={handleResetWorkspace}
              className="text-[#A24A2E] font-medium hover:underline cursor-pointer"
            >
              Confirm reset
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="text-[#74807A] hover:text-[#1C2420] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="w-full inline-flex items-center justify-center gap-1.5 py-1 text-[11px] text-[#74807A] hover:text-[#1C2420] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Reset sample workspace
          </button>
        )}
      </div>
    </div>
  );

  if (viewMode === 'landing') {
    return (
      <LandingPageView
        state={state}
        onEnterWorkspace={handleEnterWorkspace}
        onQuickCreateTrip={handleQuickCreateFromLanding}
      />
    );
  }

  return (
    <div className="min-h-screen w-full flex bg-[#FAF6F0] text-[#1C2420]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col w-64 shrink-0 bg-[#F4EDE2] border-r border-[#E3DACB] sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#F4EDE2] border-r border-[#E3DACB] h-full z-10">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (Contextual Breadcrumb + Active Trip Switcher + Primary Action) */}
        <header className="no-print sticky top-0 z-30 h-16 w-full bg-[#FAF6F0]/95 backdrop-blur-sm border-b border-[#E3DACB] px-4 sm:px-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#1C2420] hover:bg-[#EFE7DA] rounded-lg cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <button
                type="button"
                onClick={() => setViewMode('landing')}
                className="hidden sm:inline text-[#74807A] hover:text-[#1F4E3D] transition-colors whitespace-nowrap cursor-pointer"
              >
                TripForge
              </button>
              <span className="hidden sm:inline text-[#B9AC98]" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-[#1C2420] truncate">{activeNav.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {state.trips.length > 0 && (
              <select
                value={activeTrip?.id ?? ''}
                onChange={(e) => setActiveTripId(e.target.value)}
                aria-label="Select active trip"
                className="max-w-[175px] sm:max-w-[260px] px-3 py-2 text-xs font-medium bg-white border border-[#DFD5C5] rounded-lg text-[#1C2420] truncate"
              >
                {state.trips.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => openNewTripBuilder()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1F4E3D] hover:bg-[#15382B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Trip
            </button>
          </div>
        </header>

        {/* Main Workspace Viewport — full edge-to-edge width across every module */}
        <main className="flex-1 w-full px-3 sm:px-4 lg:px-5 py-5 lg:py-6">
          {storageNotice && (
            <div className="no-print mb-6 px-4 py-3 rounded-lg bg-[#E9F1ED] border border-[#1F4E3D]/20 text-[#1F4E3D] text-xs font-medium flex items-center justify-between">
              <span>{storageNotice}</span>
              <button
                type="button"
                onClick={() => setStorageNotice(null)}
                className="text-[#1F4E3D] hover:opacity-75 cursor-pointer"
                aria-label="Dismiss message"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {activeModule === 'dashboard' && (
            <DashboardView
              state={state}
              activeTripId={activeTrip?.id ?? ''}
              onSelectTrip={handleSelectTrip}
              onCreateNewTrip={() => openNewTripBuilder()}
              onNavigate={navigateTo}
            />
          )}

          {activeModule === 'trip-builder' && (
            <TripBuilderView
              state={state}
              editingTripId={builderEditingTripId}
              prefillDestinationId={prefillDestinationId}
              onSaveTrip={handleSaveTrip}
              onDeleteTrip={handleDeleteTrip}
              onSelectForEdit={(id) => {
                setBuilderEditingTripId(id);
                setPrefillDestinationId(null);
              }}
              onOpenTripModule={(tripId, mod) => handleSelectTrip(tripId, mod)}
            />
          )}

          {activeModule === 'destinations' && (
            <DestinationExplorerView
              state={state}
              onAddDestination={handleAddDestination}
              onUpdateDestination={handleUpdateDestination}
              onDeleteDestination={handleDeleteDestination}
              onAddCollection={handleAddCollection}
              onStartTripFromDestination={(destId) => openNewTripBuilder(destId)}
            />
          )}

          {activeModule === 'itinerary' && (
            <ItineraryPlannerView
              trip={activeTrip}
              items={
                activeTrip
                  ? state.itineraryItems.filter((i) => i.tripId === activeTrip.id)
                  : []
              }
              onAddItem={handleAddItineraryItem}
              onUpdateItem={handleUpdateItineraryItem}
              onDeleteItem={handleDeleteItineraryItem}
              onReorderItems={handleReorderItinerary}
            />
          )}

          {activeModule === 'budget' && (
            <BudgetPlannerView
              state={state}
              trip={activeTrip}
              onAddExpense={handleAddExpense}
              onToggleExpensePaid={handleToggleExpensePaid}
              onDeleteExpense={handleDeleteExpense}
              onUpdateTripBudgetTargets={handleUpdateTripBudgetTargets}
              onUpsertCurrencyRate={handleUpsertCurrencyRate}
            />
          )}

          {activeModule === 'accommodations' && (
            <AccommodationManagerView
              trip={activeTrip}
              accommodations={
                activeTrip
                  ? state.accommodations.filter((a) => a.tripId === activeTrip.id)
                  : []
              }
              currencyRates={state.currencyRates}
              onAddAccommodation={handleAddAccommodation}
              onUpdateAccommodation={handleUpdateAccommodation}
              onDeleteAccommodation={handleDeleteAccommodation}
              onSyncToBudget={handleAddExpense}
            />
          )}

          {activeModule === 'packing' && (
            <PackingListView
              trip={activeTrip}
              items={
                activeTrip
                  ? state.packingItems.filter((p) => p.tripId === activeTrip.id)
                  : []
              }
              templates={state.packingTemplates}
              onAddItem={handleAddPackingItem}
              onToggleItem={handleTogglePackingItem}
              onDeleteItem={handleDeletePackingItem}
              onApplyTemplate={handleApplyPackingTemplate}
              onSaveTemplate={handleSavePackingTemplate}
              onDeleteTemplate={handleDeletePackingTemplate}
            />
          )}

          {activeModule === 'documents' && (
            <TravelDocumentsView
              trip={activeTrip}
              documents={
                activeTrip ? state.documents.filter((d) => d.tripId === activeTrip.id) : []
              }
              onAddDocument={handleAddDocument}
              onDeleteDocument={handleDeleteDocument}
            />
          )}

          {activeModule === 'maps' && (
            <MapsAndRoutesView
              trip={activeTrip}
              stops={
                activeTrip ? state.routeStops.filter((r) => r.tripId === activeTrip.id) : []
              }
              onAddStop={handleAddRouteStop}
              onUpdateStop={handleUpdateRouteStop}
              onDeleteStop={handleDeleteRouteStop}
              onReorderStops={handleReorderRouteStops}
            />
          )}

          {activeModule === 'reports' && (
            <TravelReportsView state={state} trip={activeTrip} />
          )}
        </main>
      </div>
    </div>
  );
}
// App.tsx: primary logic & state handlers [part 2/6]
// App.tsx: edge cases, helpers & integration [part 3/6]
// App.tsx: UI bindings & interactions [part 4/6]
// App.tsx: advanced features & exports [part 5/6]
// App.tsx: final layout & polish [part 6/6]
// App.tsx: final layout & polish [part 6/6]
