// Overpass (OpenStreetMap) API

// findResources() returns hospitals, clinics, pharmacies, shelters and emergency points near a coordinate, nearest first

// The public Overpass server is shared and rate limited per IP (HTTP 429), so:
//  - requests are small (radius capped, short server timeout)
//  - results are cached in memory (best effort; serverless instances each have their own)
//  - never send requests in parallel (identical searches share one request, and all requests go through a one-at-a-time queue)
//  - if one server is busy or down, try the next one in ENDPOINTS (one at a time)

// The UI must also show the attribution "© OpenStreetMap contributors" (ODbL license)

// TODO(after deploying to the live site): change the TEMPORARY settings below back to the originals.
// I changed them for local testing (campus Wi-Fi blocked most Overpass servers)
//   Original ENDPOINTS order:  gall.openstreetmap.de, overpass-api.de, overpass.kumi.systems
//     -> keep overpass.private.coffee instead of overpass.kumi.systems either way (kumi moved there)
//   Original SERVER_TIMEOUT_S: 25
//   Original FETCH_TIMEOUT_MS: 30_000 (always keep it ~5 s longer than SERVER_TIMEOUT_S)

// tried in order, one at a time
// re-check with a quick curl if this order ever needs to change
// list of public servers: https://wiki.openstreetmap.org/wiki/Overpass_API#Public_Overpass_API_instances
// TEMPORARY order (see TODO above)
const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter', // formerly overpass.kumi.systems
  'https://gall.openstreetmap.de/api/interpreter',
];
// busy or temporarily unavailable: worth trying the next server
const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);
// set OVERPASS_USER_AGENT in data-access/.env.local (and in Vercel) to identify the app with a team contact,
// ex: OVERPASS_USER_AGENT=AftermathSeniorProject/1.0 (your-email@drexel.edu)
const USER_AGENT =
  process.env.OVERPASS_USER_AGENT ?? 'AftermathSeniorProject/1.0 (replace with a team contact)';
if (process.env.VERCEL && !process.env.OVERPASS_USER_AGENT) {
  console.warn(
    '[overpass] OVERPASS_USER_AGENT is not set; Overpass servers may reject or throttle requests'
  );
}
const SERVER_TIMEOUT_S = 15; // TEMPORARY, original 25 (see TODO above). overpass aborts the query after this long
// must be longer than SERVER_TIMEOUT_S, so an answer that arrives near the server's limit isn't cut off
const FETCH_TIMEOUT_MS = 20_000; // TEMPORARY, original 30_000 (see TODO above)
const COORD_DECIMALS = 3; // about 100 m; also keeps a person's exact location private
const DEFAULT_RADIUS_M = 10_000;
const MAX_RADIUS_M = 25_000;
const DEFAULT_LIMIT = 200;
const MAX_LIMIT = 500;

export type ResourceCategory = 'hospital' | 'clinic' | 'pharmacy' | 'shelter' | 'assembly_point';

// OSM tag filter for each category
// add a category here to search for more things
// amenity=shelter is NOT used because in OSM it means bus-stop and picnic shelters
const FILTERS: Record<ResourceCategory, string> = {
  hospital: '["amenity"="hospital"]',
  clinic: '["amenity"="clinic"]',
  pharmacy: '["amenity"="pharmacy"]',
  shelter: '["social_facility"="shelter"]',
  assembly_point: '["emergency"="assembly_point"]',
};

export interface Resource {
  id: string; // ex: "way/123456"
  category: ResourceCategory;
  name: string;
  latitude: number;
  longitude: number;
  distanceMeters: number;
  address?: string;
  phone?: string;
  website?: string;
  openingHours?: string;
  hasEmergencyCare: boolean; // true only when OSM says emergency=yes
  source: 'OpenStreetMap';
}

export interface FindResourcesOptions {
  latitude: number;
  longitude: number;
  radiusMeters?: number; // default 10,000, max 25,000
  categories?: ResourceCategory[]; // default: all
  limit?: number; // default 200, applied after sorting by distance
}

interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number; // nodes
  lon?: number;
  center?: { lat: number; lon: number }; // ways and relations, from "out center"
  tags?: Record<string, string>;
}

interface OverpassResponse {
  elements?: OverpassElement[];
  remark?: string; // overpass reports some failures here, even with HTTP 200
}

// cache

const cache = new Map<string, { at: number; data: Resource[] }>();
const CACHE_TTL_MS = 10 * 60 * 1000;
const CACHE_MAX_ENTRIES = 200;

function cacheSet(key: string, data: Resource[]) {
  if (cache.size >= CACHE_MAX_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { at: Date.now(), data });
}

// searches that are running right now, so identical requests share one Overpass call
const inFlight = new Map<string, Promise<Resource[]>>();

// all Overpass requests go through this queue so only one is ever running at a time
let queue: Promise<unknown> = Promise.resolve();
// at most this many searches wait in line; more than that and new searches fail fast
// (protects the shared Overpass quota if someone floods the map with different locations)
const MAX_QUEUED = 5;
let queued = 0;

function runOneAtATime<T>(task: () => Promise<T>): Promise<T> {
  if (queued >= MAX_QUEUED) {
    return Promise.reject(new Error('Too many map searches waiting; try again shortly'));
  }
  queued++;
  const result = queue.then(task).finally(() => {
    queued--;
  });
  queue = result.catch(() => undefined); // a failed request must not block the ones behind it
  return result;
}

// helper functions!

// great-circle distance in meters (haversine formula)
function distanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const earthRadius = 6_371_000;
  const toRad = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * earthRadius * Math.asin(Math.sqrt(a));
}

function categoryOf(tags: Record<string, string>): ResourceCategory | null {
  if (tags.amenity === 'hospital') return 'hospital';
  if (tags.amenity === 'clinic') return 'clinic';
  if (tags.amenity === 'pharmacy') return 'pharmacy';
  if (tags.social_facility === 'shelter') return 'shelter';
  if (tags.emergency === 'assembly_point') return 'assembly_point';
  return null;
}

function formatAddress(tags: Record<string, string>): string | undefined {
  const street = [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ');
  const cityLine = [tags['addr:city'], tags['addr:state']].filter(Boolean).join(', ');
  const parts = [street, cityLine, tags['addr:postcode']].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : undefined;
}

// builds the Overpass QL query
// only numbers and whitelisted filters go into the text
function buildQuery(
  latitude: number,
  longitude: number,
  radiusMeters: number,
  categories: ResourceCategory[]
): string {
  const around = `(around:${radiusMeters},${latitude},${longitude})`;
  const parts = categories.map((category) => `nwr${FILTERS[category]}${around};`).join('\n  ');
  return `[out:json][timeout:${SERVER_TIMEOUT_S}];\n(\n  ${parts}\n);\nout tags center;`;
}

// sends the query to each server in ENDPOINTS, one at a time, until one answers
async function runQuery(query: string): Promise<OverpassElement[]> {
  const failures: string[] = []; // one reason per server, so the log shows all of them

  for (const endpoint of ENDPOINTS) {
    const host = new URL(endpoint).host;

    let res: Response;
    try {
      res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': USER_AGENT,
          Referer: 'https://github.com/ArkLab-SeniorProject/Aftermath',
          Accept: '*/*', // overpass-api.de answers 406 without browser-like headers
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
    } catch (err) {
      // network error or timeout: try the next server
      failures.push(`${host}: ${err instanceof Error ? err.message : String(err)}`);
      continue;
    }

    // 429 = rate limited, 500/502/503 = server trouble, 504 = query too slow (try a smaller radius)
    if (RETRYABLE_STATUSES.has(res.status)) {
      failures.push(`${host}: busy or unavailable (${res.status})`);
      continue;
    }
    if (!res.ok) {
      // anything else (for example 400) means our query is wrong, so trying another server won't help
      throw new Error(`Overpass request failed: ${res.status} from ${host}`);
    }

    let json: OverpassResponse;
    try {
      json = (await res.json()) as OverpassResponse;
    } catch {
      // HTTP 200 but the body was cut off or not JSON: try the next server
      failures.push(`${host}: unreadable response`);
      continue;
    }
    // Overpass can answer 200 but report that the query was aborted partway through.
    if (json.remark?.includes('runtime error')) {
      failures.push(`${host}: query aborted (${json.remark})`);
      continue;
    }
    return json.elements ?? [];
  }

  throw new Error(`All Overpass servers failed. ${failures.join(' | ')}`);
}

// asks Overpass, turns the elements into Resources (nearest first) and caches them
async function fetchResources(
  key: string,
  lat: number,
  lon: number,
  radiusMeters: number,
  requested: ResourceCategory[]
): Promise<Resource[]> {
  const elements = await runOneAtATime(() =>
    runQuery(buildQuery(lat, lon, radiusMeters, requested))
  );

  const resources: Resource[] = [];
  for (const element of elements) {
    const tags = element.tags ?? {};
    const category = categoryOf(tags);
    const elementLat = element.lat ?? element.center?.lat;
    const elementLon = element.lon ?? element.center?.lon;
    if (!category || elementLat === undefined || elementLon === undefined) continue;

    resources.push({
      id: `${element.type}/${element.id}`,
      category,
      name: tags.name ?? tags.operator ?? 'Unnamed facility',
      latitude: elementLat,
      longitude: elementLon,
      distanceMeters: Math.round(distanceMeters(lat, lon, elementLat, elementLon)),
      address: formatAddress(tags),
      phone: tags.phone ?? tags['contact:phone'],
      website: tags.website ?? tags['contact:website'],
      openingHours: tags.opening_hours,
      hasEmergencyCare: tags.emergency === 'yes',
      source: 'OpenStreetMap',
    });
  }

  // sort by distance
  resources.sort((a, b) => a.distanceMeters - b.distanceMeters);

  cacheSet(key, resources);
  return resources;
}

// public API
export async function findResources(options: FindResourcesOptions): Promise<Resource[]> {
  const { latitude, longitude } = options;
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    throw new Error('latitude/longitude out of range');
  }
  if (options.radiusMeters !== undefined && !Number.isFinite(options.radiusMeters)) {
    throw new Error('radiusMeters must be a number');
  }
  if (options.limit !== undefined && !Number.isFinite(options.limit)) {
    throw new Error('limit must be a number');
  }

  const radiusMeters = Math.round(
    Math.min(Math.max(options.radiusMeters ?? DEFAULT_RADIUS_M, 100), MAX_RADIUS_M)
  );
  const limit = Math.min(Math.max(options.limit ?? DEFAULT_LIMIT, 1), MAX_LIMIT);

  const requested = [
    ...new Set(options.categories ?? (Object.keys(FILTERS) as ResourceCategory[])),
  ];
  if (requested.length === 0 || requested.some((category) => !Object.hasOwn(FILTERS, category))) {
    throw new Error(`categories must be from: ${Object.keys(FILTERS).join(', ')}`);
  }

  // round the search center: better privacy, and nearby requests share a cache entry
  const lat = Number(latitude.toFixed(COORD_DECIMALS));
  const lon = Number(longitude.toFixed(COORD_DECIMALS));

  const key = `${lat},${lon},${radiusMeters},${[...requested].sort().join('+')}`;
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return cached.data.slice(0, limit);
  }

  // if the same search is already running, wait for it instead of sending another request
  let pending = inFlight.get(key);
  if (!pending) {
    pending = fetchResources(key, lat, lon, radiusMeters, requested).finally(() =>
      inFlight.delete(key)
    );
    inFlight.set(key, pending);
  }

  const resources = await pending;
  return resources.slice(0, limit);
}
