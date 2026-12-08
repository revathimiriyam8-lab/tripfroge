/** Core travel domain types and module identifiers for TripForge. */
export type ModuleId =
  | 'dashboard'
  | 'trip-builder'
  | 'itinerary'
  | 'destinations'
  | 'budget'
  | 'accommodations'
  | 'packing'
  | 'documents'
  | 'maps'
  | 'reports';

export type TripCategory =
  | 'Cultural'
  | 'Culinary'
  | 'Coastal'
  | 'Alpine'
  | 'Road Trip'
  | 'Architecture'
  | 'City Break';

export type DestinationCategory =
  | 'Historic Cities'
  | 'Coastal Escapes'
  | 'Alpine Trails'
  | 'Cultural Hubs'
  | 'Culinary Regions';

export type ExpenseCategory =
  | 'transportation'
  | 'accommodation'
  | 'food'
  | 'activity'
  | 'miscellaneous';

export type TransitMode = 'Train' | 'Walk' | 'Ferry' | 'Flight' | 'Drive' | 'Bus';

export type VerificationStatus = 'verified' | 'estimated';

export type PropertyType =
  | 'Hotel'
  | 'Ryokan'
  | 'Boutique Inn'
  | 'Apartment'
  | 'Villa'
  | 'Lodge';

export type DocumentType =
  | 'Boarding Pass'
  | 'Hotel Confirmation'
  | 'Rail Pass'
  | 'Travel Insurance'
  | 'Passport & Visa'
  | 'Museum Ticket'
  | 'Other';

export interface Trip {
  id: string;
  title: string;
  destinationName: string;
  country: string;
  region: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  travelers: string[];
  description: string;
  category: TripCategory;
  coverImageUrl: string; // '/src/assets/images/...' or 'idb://<id>'
  baseCurrency: string;
  budgetTargets: Record<ExpenseCategory, number>;
  createdAt: string;
  updatedAt: string;
}

export interface ItineraryItem {
  id: string;
  tripId: string;
  dayIndex: number; // 1-based day number
  order: number;
  itemType: 'activity' | 'segment';
  title: string;
  location: string;
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  notes: string;
  transitMode?: TransitMode;
  transitReference?: string;
}

/** Represents a saved destination entry in the workspace. */
export interface Destination {
  id: string;
  name: string;
  country: string;
  region: string;
  category: DestinationCategory;
  description: string;
  bestSeason: string;
  collections: string[];
  imageUrl: string; // '/src/assets/images/...' or 'idb://<id>'
  coordinates: { lat: number; lng: number };
  notes: string;
  savedAt: string;
}

export interface Expense {
  id: string;
  tripId: string;
  category: ExpenseCategory;
  title: string;
  amount: number;
  currency: string;
  date: string;
  paid: boolean;
  notes: string;
}

export interface CurrencyRate {
  code: string;
  name: string;
  symbol: string;
  rateFromUSD: number; // Manual rate: 1 USD = X currency
  updatedAt: string;
}

export interface Accommodation {
  id: string;
  tripId: string;
  name: string;
  propertyType: PropertyType;
  checkIn: string;
  checkOut: string;
  bookingReference: string;
  address: string;
  phone: string;
  email: string;
  cost: number;
  currency: string;
  notes: string;
}

export interface PackingItem {
  id: string;
  tripId: string;
  category: string;
  name: string;
  quantity: number;
  packed: boolean;
  essential: boolean;
}

export interface PackingTemplate {
  id: string;
  name: string;
  description: string;
  items: Array<{
    category: string;
    name: string;
    quantity: number;
    essential: boolean;
  }>;
}

export interface TravelDocument {
  id: string;
  tripId: string;
  title: string;
  docType: DocumentType;
  bookingReference: string;
  provider: string;
  travelDate: string;
  description: string;
  attachmentId?: string;
  attachmentName?: string;
  attachmentType?: string;
  attachmentSize?: number;
}

/** Represents a sequential route stop along a trip itinerary. */
export interface RouteStop {
  id: string;
  tripId: string;
  order: number;
  name: string;
  region: string;
  lat: number;
  lng: number;
  distanceFromPrevKm: number;
  durationFromPrevMin: number;
  transitMode: TransitMode;
  verification: VerificationStatus;
  notes: string;
}

export interface WorkspaceState {
  version: number;
  trips: Trip[];
  itineraryItems: ItineraryItem[];
  destinations: Destination[];
  destinationCollections: string[];
  expenses: Expense[];
  currencyRates: CurrencyRate[];
  accommodations: Accommodation[];
  packingItems: PackingItem[];
  packingTemplates: PackingTemplate[];
  documents: TravelDocument[];
  routeStops: RouteStop[];
}

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  transportation: 'Transportation',
  accommodation: 'Accommodation',
  food: 'Food & Dining',
  activity: 'Activities & Entry',
  miscellaneous: 'Miscellaneous',
};

export const TRIP_CATEGORIES: TripCategory[] = [
  'Cultural',
  'Architecture',
  'Coastal',
  'Culinary',
  'Alpine',
  'Road Trip',
  'City Break',
];

export const DESTINATION_CATEGORIES: DestinationCategory[] = [
  'Historic Cities',
  'Coastal Escapes',
  'Alpine Trails',
  'Cultural Hubs',
  'Culinary Regions',
];

export const TRANSIT_MODES: TransitMode[] = [
  'Train',
  'Walk',
  'Ferry',
  'Drive',
  'Flight',
  'Bus',
];

export const PROPERTY_TYPES: PropertyType[] = [
  'Hotel',
  'Ryokan',
  'Boutique Inn',
  'Apartment',
  'Villa',
  'Lodge',
];

export const DOCUMENT_TYPES: DocumentType[] = [
  'Boarding Pass',
  'Hotel Confirmation',
  'Rail Pass',
  'Travel Insurance',
  'Passport & Visa',
  'Museum Ticket',
  'Other',
];
