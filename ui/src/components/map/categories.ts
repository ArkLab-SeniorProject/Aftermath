import type { NearbyResourceCategory } from '../../generated';

// One entry per category the backend can return (data-access/src/overpass.ts)
// icon = Material Symbols name (the font is already loaded in main.tsx)
// Colors come from the shared palette and tag mappings.

// TODO(design): the mockup also shows "Emergency Distribution" and "Disaster Recovery Center"
// OpenStreetMap doesn't have those, so they need another source (ex: FEMA's DRC locator) and a
// new entry here plus in the NearbyResourceCategory enum (schema.ts).
export const CATEGORIES: Record<
  NearbyResourceCategory,
  {
    label: string;
    pluralLabel: string;
    icon: string;
    color: string;
    tagFill: string;
    tagOnFill: string;
    tagOnTint: string;
  }
> = {
  hospital: {
    label: 'Hospital',
    pluralLabel: 'Hospitals',
    icon: 'local_hospital',
    color: 'var(--status-alert-default)',
    tagFill: 'var(--tag-health-fill)',
    tagOnFill: 'var(--tag-health-on-fill)',
    tagOnTint: 'var(--tag-health-on-tint)',
  },
  shelter: {
    label: 'Shelter',
    pluralLabel: 'Shelters',
    icon: 'home',
    color: 'var(--tag-housing-on-tint)',
    tagFill: 'var(--tag-housing-fill)',
    tagOnFill: 'var(--tag-housing-on-fill)',
    tagOnTint: 'var(--tag-housing-on-tint)',
  },
  clinic: {
    label: 'Clinic',
    pluralLabel: 'Clinics',
    icon: 'medical_services',
    color: 'var(--tag-health-on-tint)',
    tagFill: 'var(--tag-health-fill)',
    tagOnFill: 'var(--tag-health-on-fill)',
    tagOnTint: 'var(--tag-health-on-tint)',
  },
  pharmacy: {
    label: 'Pharmacy',
    pluralLabel: 'Pharmacies',
    icon: 'local_pharmacy',
    color: 'var(--status-success-default)',
    tagFill: 'var(--tag-health-fill)',
    tagOnFill: 'var(--tag-health-on-fill)',
    tagOnTint: 'var(--tag-health-on-tint)',
  },
  assembly_point: {
    label: 'Assembly point',
    pluralLabel: 'Assembly points',
    icon: 'groups',
    color: 'var(--status-warning-text)',
    tagFill: 'var(--tag-start-here-fill)',
    tagOnFill: 'var(--tag-start-here-on-fill)',
    tagOnTint: 'var(--tag-start-here-on-tint)',
  },
};

// order of the filter chips under "Local resources"
export const CATEGORY_ORDER: NearbyResourceCategory[] = [
  'hospital',
  'shelter',
  'clinic',
  'pharmacy',
  'assembly_point',
];

export function formatDistance(meters: number): string {
  const miles = meters / 1609.344;
  if (miles < 0.1) return 'Less than 0.1 mi';
  return `${miles < 10 ? miles.toFixed(1) : Math.round(miles)} mi`;
}

// Google Maps links (no API key needed since they open the Google Maps app on phones)
// coordinates are used instead of the name because OpenStreetMap names don't always match Google's
function coords(latitude: number, longitude: number): string {
  return `${latitude.toFixed(6)}%2C${longitude.toFixed(6)}`;
}

export function googleMapsPlaceUrl(latitude: number, longitude: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${coords(latitude, longitude)}`;
}

export function googleMapsDirectionsUrl(latitude: number, longitude: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${coords(latitude, longitude)}`;
}
