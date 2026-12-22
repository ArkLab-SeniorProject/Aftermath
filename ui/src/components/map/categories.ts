import type { NearbyResourceCategory } from '../../generated';

// One entry per category the backend can return (data-access/src/overpass.ts).
// icon = Material Symbols (outlined) name, the same icon set the Figma file uses.

// Figma has no plum tokens in index.css yet, so plum falls back to the Figma hex values.

// TODO(design): the mockup also shows "Emergency Distribution Centers" (yellow, e911_emergency)
// and "Disaster Recovery Centers" (green, healing). OpenStreetMap doesn't have those, so they
// need another source (ex: FEMA's DRC locator), a new entry here, and a new value in the
// NearbyResourceCategory enum (schema.ts). Clinics and assembly points are not in the mockup;
// their colors/icons below are our best match until design picks them.

export interface CategoryStyle {
  label: string;
  pluralLabel: string;
  icon: string;
  iconSize: number; // px inside the 40 px pin (home is drawn smaller in Figma)
  pinFill: string; // pin + list icon background
  pinBorder: string; // pin + list icon ring and icon color
  chipBorder: string; // unselected chip outline
  chipText: string; // unselected chip label + icon
  chipActiveFill: string; // selected chip background
  chipActiveText: string; // selected chip label + icon
}

const ON_SOLID = 'var(--neutral-50)';

export const CATEGORIES: Record<NearbyResourceCategory, CategoryStyle> = {
  hospital: {
    label: 'Hospital',
    pluralLabel: 'Hospitals',
    icon: 'health_cross',
    iconSize: 24,
    pinFill: 'var(--red-50)',
    pinBorder: 'var(--red-500)',
    chipBorder: 'var(--red-300)',
    chipText: 'var(--red-600)',
    chipActiveFill: 'var(--red-500)',
    chipActiveText: ON_SOLID,
  },
  shelter: {
    label: 'Shelter',
    pluralLabel: 'Shelters',
    icon: 'home',
    iconSize: 20,
    pinFill: 'var(--primary-50)',
    pinBorder: 'var(--primary-500)',
    chipBorder: 'var(--primary-300)',
    chipText: 'var(--primary-600)',
    chipActiveFill: 'var(--primary-500)',
    chipActiveText: ON_SOLID,
  },
  pharmacy: {
    label: 'Pharmacy',
    pluralLabel: 'Pharmacies',
    icon: 'pill',
    iconSize: 24,
    pinFill: 'var(--plum-50, #f9eef8)',
    pinBorder: 'var(--plum-500, #9e4a9a)',
    chipBorder: 'var(--plum-300, #d893d4)',
    chipText: 'var(--plum-700, #5e245e)',
    chipActiveFill: 'var(--plum-500, #9e4a9a)',
    chipActiveText: ON_SOLID,
  },
  clinic: {
    label: 'Clinic',
    pluralLabel: 'Clinics',
    icon: 'stethoscope',
    iconSize: 24,
    pinFill: 'var(--red-50)',
    pinBorder: 'var(--red-500)',
    chipBorder: 'var(--red-300)',
    chipText: 'var(--red-600)',
    chipActiveFill: 'var(--red-500)',
    chipActiveText: ON_SOLID,
  },
  assembly_point: {
    label: 'Assembly point',
    pluralLabel: 'Assembly points',
    icon: 'groups',
    iconSize: 24,
    pinFill: 'var(--yellow-50)',
    pinBorder: 'var(--yellow-400)',
    chipBorder: 'var(--yellow-300)',
    chipText: 'var(--yellow-700)',
    chipActiveFill: 'var(--yellow-400)',
    chipActiveText: 'var(--yellow-800, #493002)',
  },
};

// the "All" chip (Figma: chip · All)
export const ALL_CHIP = {
  label: 'All',
  icon: 'format_list_bulleted',
  chipBorder: 'var(--primary-300)',
  chipText: 'var(--primary-700)',
  chipActiveFill: 'var(--primary-700)',
  chipActiveText: ON_SOLID,
};

// order of the filter chips under "Local resources" (Figma order, then the OSM-only extras)
export const CATEGORY_ORDER: NearbyResourceCategory[] = [
  'hospital',
  'shelter',
  'pharmacy',
  'clinic',
  'assembly_point',
];

// shared text styles from the Figma file
export const TEXT = {
  sheetTitle: {
    fontFamily: 'var(--font-family-heading)',
    fontWeight: 500,
    fontSize: '24px',
    lineHeight: '30px',
  },
  itemTitle: {
    fontFamily: 'var(--font-family-heading)',
    fontWeight: 600,
    fontSize: '16px',
    lineHeight: '22px',
  },
  caption: { fontFamily: 'var(--font-family-body)', fontSize: '12px', lineHeight: '16px' },
  captionMedium: {
    fontFamily: 'var(--font-family-body)',
    fontWeight: 500,
    fontSize: '12px',
    lineHeight: '16px',
  },
  bodySmall: { fontFamily: 'var(--font-family-body)', fontSize: '14px', lineHeight: '20px' },
  labelSmall: {
    fontFamily: 'var(--font-family-body)',
    fontWeight: 500,
    fontSize: '14px',
    lineHeight: '20px',
  },
  button: {
    fontFamily: 'var(--font-family-body)',
    fontWeight: 500,
    fontSize: '16px',
    lineHeight: '20px',
  },
} as const;

export function formatDistance(meters: number): string {
  const miles = meters / 1609.344;
  if (miles < 0.1) return 'Less than 0.1 mi';
  return `${miles < 10 ? miles.toFixed(1) : Math.round(miles)} mi`;
}

// "+1 626 555 0100" -> "(626) 555-0100" for US numbers; anything else is shown as-is
export function formatPhone(raw: string): string {
  const first = raw.split(/[;,]/)[0].trim(); // OSM can list several numbers
  const digits = first.replace(/\D/g, '');
  const us = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
  if (us.length === 10) return `(${us.slice(0, 3)}) ${us.slice(3, 6)}-${us.slice(6)}`;
  return first;
}

// tel: links only want digits and +
export function phoneHref(raw: string): string {
  return `tel:${raw.split(/[;,]/)[0].replace(/[^\d+]/g, '')}`;
}

// OpenStreetMap opening_hours, ex: "Mo-Fr 08:00-17:00; Sa 09:00-12:00"
//   -> "Mon - Fri, 8:00 AM - 5:00 PM; Sat, 9:00 AM - 12:00 PM"
// Handles the common simple forms; anything more complex is shown as written.
const DAYS: Record<string, string> = {
  Mo: 'Mon',
  Tu: 'Tue',
  We: 'Wed',
  Th: 'Thu',
  Fr: 'Fri',
  Sa: 'Sat',
  Su: 'Sun',
  PH: 'Holidays',
};

function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  if (h === 24 && m === 0) return '12:00 AM';
  const suffix = h >= 12 && h < 24 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatHours(raw: string): string {
  const value = raw.trim();
  if (value === '24/7') return 'Open 24 hours';

  const rules = value
    .split(';')
    .map((rule) => rule.trim())
    .filter(Boolean);
  const out: string[] = [];
  for (const rule of rules) {
    const match = rule.match(/^((?:[A-Z][a-z](?:-[A-Z][a-z])?,?)+)\s+(.+)$/);
    const daysPart = match ? match[1] : null;
    const timesPart = match ? match[2] : rule;

    let days = '';
    if (daysPart) {
      const pieces = daysPart.split(',');
      if (pieces.some((p) => p.split('-').some((d) => !DAYS[d]))) return value;
      days = pieces
        .map((p) =>
          p
            .split('-')
            .map((d) => DAYS[d])
            .join(' - ')
        )
        .join(', ');
    }

    let times: string;
    if (timesPart === 'off' || timesPart === 'closed') {
      times = 'Closed';
    } else if (timesPart === '00:00-24:00') {
      times = 'Open 24 hours';
    } else {
      const ranges = timesPart.split(',');
      if (!ranges.every((r) => /^\d{2}:\d{2}-\d{2}:\d{2}$/.test(r.trim()))) return value;
      times = ranges
        .map((r) => {
          const [from, to] = r.trim().split('-');
          return `${formatTime(from)} - ${formatTime(to)}`;
        })
        .join(', ');
    }
    out.push(days ? `${days}, ${times}` : times);
  }
  return out.join('; ') || value;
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
