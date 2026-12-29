// Resource-locator map
// 1. user types a ZIP code or address
// 2. Census Geocoder (geocodeZip / geocodeAddress) turns it into a point
// 3. findNearbyResources (OpenStreetMap / Overpass) returns places near that point, nearest first
// 4. results show as pins on the map and as a list in the bottom sheet; the chips filter both
// 5. tapping a pin or a row opens the details panel (Directions / Call); the ↗ opens Google Maps

// i implemented only functionality for now
// TODO(design): colors, icons, fonts and spacing to match Figma mid-fi

import { useStyletron } from 'baseui';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { Box } from '../components/base-web';
import { ResourceDetails } from '../components/map/resource-details';
import { type LatLng, type NearbyResource, ResourceMap } from '../components/map/resource-map';
import { ResourceSheet, type SheetState } from '../components/map/resource-sheet';
import {
  FindNearbyResourcesDocument,
  type FindNearbyResourcesQuery,
  type FindNearbyResourcesQueryVariables,
  GeocodeAddressDocument,
  type GeocodeAddressQuery,
  type GeocodeAddressQueryVariables,
  GeocodeZipDocument,
  type GeocodeZipQuery,
  type GeocodeZipQueryVariables,
  type NearbyResourceCategory,
} from '../generated';
import { apolloClient } from '../lib/apollo-client';
import { findSavedQuizZip } from '../lib/saved-quiz-zip';

const SEARCH_RADIUS_METERS = 10_000; // about 6 miles (backend allows 100 to 25,000)
// the backend's maximum, so filtering by chip doesn't miss places beyond the nearest few hundred
const RESULT_LIMIT = 500;

// ZIP or address -> point (and a label for the search bar)
async function geocode(query: string): Promise<(LatLng & { label: string }) | null> {
  if (/^\d{5}$/.test(query)) {
    const { data } = await apolloClient.query<GeocodeZipQuery, GeocodeZipQueryVariables>({
      query: GeocodeZipDocument,
      variables: { zip: query },
    });
    const result = data?.geocodeZip;
    return result ? { latitude: result.latitude, longitude: result.longitude, label: query } : null;
  }

  const { data } = await apolloClient.query<GeocodeAddressQuery, GeocodeAddressQueryVariables>({
    query: GeocodeAddressDocument,
    variables: { address: query },
    fetchPolicy: 'no-cache', // don't keep addresses in the Apollo cache
  });
  const result = data?.geocodeAddress;
  return result
    ? {
        latitude: result.latitude,
        longitude: result.longitude,
        label: result.matchedAddress ?? query,
      }
    : null;
}

export default function MapPage() {
  const [css] = useStyletron();
  const [searchParams] = useSearchParams();
  const { user, initializing } = useAuth();
  const [query, setQuery] = useState('');
  const [center, setCenter] = useState<LatLng | null>(null);
  const [resources, setResources] = useState<NearbyResource[]>([]);
  const [filter, setFilter] = useState<NearbyResourceCategory | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [sheetState, setSheetState] = useState<SheetState>('normal');
  const [sheetHeight, setSheetHeight] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const latestSearch = useRef(0); // ignores results from an older search that finishes late

  const search = useCallback(async (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    // a new search always replaces the previous one, even if this one is rejected below
    const searchId = ++latestSearch.current;
    setSelectedId(null);
    setDetailsOpen(false);

    if (!/^\d{5}$/.test(trimmed) && trimmed.length < 5) {
      setLoading(false);
      setError('Enter a 5-digit ZIP code or a street address.');
      return;
    }

    setLoading(true);
    setError(null);
    setHasSearched(true);

    // failed search: clear the old results and the old location dot, so nothing stale is shown
    const showFailure = (message: string) => {
      setResources([]);
      setCenter(null);
      setError(message);
    };

    try {
      const point = await geocode(trimmed);
      if (searchId !== latestSearch.current) return;
      if (!point) {
        showFailure(
          /^\d{5}$/.test(trimmed)
            ? "We couldn't find that ZIP code. Please check it and try again."
            : "We couldn't find that address. Try adding the city and state, or use a ZIP code."
        );
        return;
      }

      const { data } = await apolloClient.query<
        FindNearbyResourcesQuery,
        FindNearbyResourcesQueryVariables
      >({
        query: FindNearbyResourcesDocument,
        variables: {
          latitude: point.latitude,
          longitude: point.longitude,
          radiusMeters: SEARCH_RADIUS_METERS,
          limit: RESULT_LIMIT,
        },
        // distances depend on the search point, so results must not be shared through the cache;
        // the backend already caches Overpass answers for 10 minutes
        fetchPolicy: 'no-cache',
      });
      if (searchId !== latestSearch.current) return;

      setQuery(point.label);
      setCenter({ latitude: point.latitude, longitude: point.longitude });
      setResources(data?.findNearbyResources ?? []);
      setSheetState('normal');
    } catch {
      if (searchId !== latestSearch.current) return;
      showFailure('Something went wrong finding resources. Please try again in a moment.');
    } finally {
      if (searchId === latestSearch.current) setLoading(false);
    }
  }, []);

  // What the map opens to:
  //   1. ?q=<zip> in the URL, if another page linked here with one, ex: navigate(`/map?q=${zip}`)
  //      (only pass a ZIP this way: a street address in the URL ends up in browser history)
  //   2. otherwise the ZIP from the user's recovery quiz (this browser first, then their account)
  //   3. otherwise nothing: the empty map with the search prompt
  // Runs once per visit, so it never replaces a search the user typed themselves.
  const autoSearched = useRef(false);
  useEffect(() => {
    const fromUrl = searchParams.get('q');
    if (fromUrl) {
      autoSearched.current = true;
      setQuery(fromUrl);
      void search(fromUrl);
      return;
    }
    if (autoSearched.current || initializing) return; // wait until we know who's logged in
    autoSearched.current = true;

    // (no cleanup on re-render on purpose: autoSearched already stops a second lookup, and a
    // cancelled first lookup would leave the map empty)
    void findSavedQuizZip(user?.id ?? null).then((zip) => {
      // skip it if the user already started their own search while we were looking
      if (!zip || latestSearch.current !== 0) return;
      setQuery(zip);
      void search(zip);
    });
  }, [searchParams, search, user, initializing]);

  // a pin or a list row was tapped: move the map there and open the details panel
  const openResource = useCallback((id: string) => {
    setSelectedId(id);
    setDetailsOpen(true);
  }, []);
  const closeDetails = useCallback(() => setDetailsOpen(false), []);

  const filtered = useMemo(
    () => (filter === 'all' ? resources : resources.filter((r) => r.category === filter)),
    [resources, filter]
  );
  const selectedResource = resources.find((r) => r.id === selectedId) ?? null;

  return (
    // fills the screen behind the bottom nav; the AppLayout's padding doesn't apply to fixed elements
    <Box sx={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, isolation: 'isolate' }}>
      <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 0 }}>
        <ResourceMap
          center={center}
          resources={filtered}
          selectedId={selectedId}
          onSelect={openResource}
          bottomInset={sheetHeight}
        />
      </Box>

      {/* search bar (Figma: "Search field" — white pill, 1 px dark outline, 36 px tall) */}
      <Box
        component='form'
        onSubmit={(e) => {
          e.preventDefault();
          void search(query);
        }}
        sx={{
          position: 'absolute',
          top: '13px',
          left: '16px',
          right: '16px',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          boxSizing: 'border-box',
          backgroundColor: 'var(--neutral-50)',
          border: '1px solid var(--text-primary)',
          borderRadius: '9999px',
          p: '8px',
          height: '36px',
          maxWidth: '600px',
          mx: 'auto',
        }}
      >
        <span
          className='material-symbols-outlined'
          aria-hidden='true'
          style={{ fontSize: 16, padding: '0 8px', color: 'var(--text-primary)' }}
        >
          search
        </span>
        <input
          className={css({
            flex: 1,
            minWidth: 0,
            border: 0,
            outline: 'none',
            paddingLeft: '8px',
            paddingRight: '8px',
            fontFamily: 'var(--font-family-body)',
            fontSize: '16px',
            lineHeight: '24px',
            color: 'var(--text-primary)',
            backgroundColor: 'transparent',
            '::placeholder': { color: 'var(--text-tertiary)', opacity: 1 },
          })}
          type='search'
          aria-label='ZIP code or address'
          placeholder='Enter a ZIP code or address'
          enterKeyHint='search'
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </Box>

      <ResourceSheet
        state={sheetState}
        onStateChange={setSheetState}
        onHeightChange={setSheetHeight}
        resources={filtered}
        totalCount={resources.length}
        filter={filter}
        onFilterChange={(next) => {
          setFilter(next);
          setSelectedId(null);
        }}
        selectedId={selectedId}
        onSelect={openResource}
        loading={loading}
        error={error}
        hasSearched={hasSearched}
      />

      {detailsOpen && selectedResource && (
        <ResourceDetails resource={selectedResource} onClose={closeDetails} />
      )}
    </Box>
  );
}
