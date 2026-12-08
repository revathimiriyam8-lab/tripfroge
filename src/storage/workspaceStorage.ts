/** Workspace state persistence and JSON export/import helpers. */
import { INITIAL_WORKSPACE_STATE } from '../data/seedData';
import {
  CurrencyRate,
  ExpenseCategory,
  Trip,
  WorkspaceState,
} from '../types/travel';

const STORAGE_KEY = 'tripforge_workspace_v1';

export function loadWorkspaceState(): WorkspaceState {
  if (typeof window === 'undefined') {
    return INITIAL_WORKSPACE_STATE;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_WORKSPACE_STATE));
      return INITIAL_WORKSPACE_STATE;
    }
    const parsed = JSON.parse(raw) as Partial<WorkspaceState>;
    if (!parsed || !Array.isArray(parsed.trips)) {
      return INITIAL_WORKSPACE_STATE;
    }
    return {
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
  } catch {
    return INITIAL_WORKSPACE_STATE;
  }
}

export function saveWorkspaceState(state: WorkspaceState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Handle storage quota silently without crashing the UI
  }
}

export function exportWorkspaceJson(state: WorkspaceState, filename = 'tripforge-workspace.json'): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** Exports a single trip and all of its associated records as JSON. */
export function exportSingleTripJson(state: WorkspaceState, tripId: string): void {
  const trip = state.trips.find((t) => t.id === tripId);
  if (!trip) return;
  const payload = {
    exportedAt: new Date().toISOString(),
    trip,
    itineraryItems: state.itineraryItems.filter((i) => i.tripId === tripId),
    expenses: state.expenses.filter((e) => e.tripId === tripId),
    accommodations: state.accommodations.filter((a) => a.tripId === tripId),
    packingItems: state.packingItems.filter((p) => p.tripId === tripId),
    documents: state.documents.filter((d) => d.tripId === tripId),
    routeStops: state.routeStops.filter((r) => r.tripId === tripId),
    currencyRates: state.currencyRates,
  };
  const safeName = trip.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tripforge-${safeName || 'trip'}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Date & Trip helpers
export function getTripDayCount(startDate: string, endDate: string): number {
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
  const diffDays = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(1, Math.min(diffDays, 60));
}

export function getNightsCount(checkIn: string, checkOut: string): number {
  const start = new Date(`${checkIn}T00:00:00`);
  const end = new Date(`${checkOut}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  return Math.max(0, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
}

export function getDateForTripDay(startDate: string, dayIndex: number): string {
  const start = new Date(`${startDate}T00:00:00`);
  if (Number.isNaN(start.getTime())) return '';
  const target = new Date(start.getTime() + (dayIndex - 1) * 24 * 60 * 60 * 1000);
  return target.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateRange(startDate: string, endDate: string): string {
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return `${startDate} – ${endDate}`;
  }
  const sameYear = start.getFullYear() === end.getFullYear();
  const startStr = start.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
  const endStr = end.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return `${startStr} – ${endStr}`;
}

export function isTripPast(trip: Trip): boolean {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = new Date(`${trip.endDate}T00:00:00`);
  return !Number.isNaN(end.getTime()) && end.getTime() < today.getTime();
}

/** Converts an amount between two currencies using workspace exchange rates. */
export function convertCurrency(
  amount: number,
  fromCode: string,
  toCode: string,
  rates: CurrencyRate[]
): number {
  if (fromCode === toCode) return amount;
  const fromRate = rates.find((r) => r.code === fromCode)?.rateFromUSD ?? 1;
  const toRate = rates.find((r) => r.code === toCode)?.rateFromUSD ?? 1;
  if (fromRate === 0) return amount;
  const inUsd = amount / fromRate;
  return inUsd * toRate;
}

export function formatMoney(amount: number, currencyCode: string, rates: CurrencyRate[]): string {
  const currency = rates.find((r) => r.code === currencyCode);
  const symbol = currency?.symbol ?? `${currencyCode} `;
  const isZeroDecimal = currencyCode === 'JPY' || currencyCode === 'KRW';
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: isZeroDecimal ? 0 : 0,
    maximumFractionDigits: isZeroDecimal ? 0 : 2,
  }).format(amount);
  return `${symbol}${formatted}`;
}

export function getTripBudgetTargetTotal(trip: Trip): number {
  const categories: ExpenseCategory[] = [
    'transportation',
    'accommodation',
    'food',
    'activity',
    'miscellaneous',
  ];
  return categories.reduce((sum, cat) => sum + (trip.budgetTargets[cat] || 0), 0);
}

export function computeTripPlanningProgress(state: WorkspaceState, trip: Trip): {
  percent: number;
  completedChecks: number;
  totalChecks: number;
  milestones: Array<{ label: string; done: boolean }>;
} {
  const itinCount = state.itineraryItems.filter((i) => i.tripId === trip.id).length;
  const accCount = state.accommodations.filter((a) => a.tripId === trip.id).length;
  const expCount = state.expenses.filter((e) => e.tripId === trip.id).length;
  const packItems = state.packingItems.filter((p) => p.tripId === trip.id);
  const docCount = state.documents.filter((d) => d.tripId === trip.id).length;
  const stopCount = state.routeStops.filter((r) => r.tripId === trip.id).length;

  const milestones = [
    { label: 'Itinerary scheduled', done: itinCount >= 2 },
    { label: 'Accommodation logged', done: accCount >= 1 },
    { label: 'Budget tracked', done: expCount >= 1 && getTripBudgetTargetTotal(trip) > 0 },
    { label: 'Packing checklist started', done: packItems.length >= 2 },
    { label: 'Documents organized', done: docCount >= 1 },
    { label: 'Route stops mapped', done: stopCount >= 2 },
  ];

  const completedChecks = milestones.filter((m) => m.done).length;
  const percent = Math.round((completedChecks / milestones.length) * 100);
  return { percent, completedChecks, totalChecks: milestones.length, milestones };
}

export function createId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}
