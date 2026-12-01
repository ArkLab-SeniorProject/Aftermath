import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useMemo } from 'react';
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import type { FindNearbyResourcesQuery, NearbyResourceCategory } from '../../generated';
import { CATEGORIES } from './categories';

export type NearbyResource = FindNearbyResourcesQuery['findNearbyResources'][number];

export interface LatLng {
  latitude: number;
  longitude: number;
}

interface ResourceMapProps {
  center: LatLng | null; // the searched ZIP/address; null before the first search
  resources: NearbyResource[];
  selectedId: string | null;
  onSelect: (id: string) => void; // tapping a pin (map.tsx opens the details panel)
  bottomInset: number; // px hidden behind the bottom sheet, so markers aren't fitted under it
}

// whole continental US until the user searches
const DEFAULT_CENTER: [number, number] = [39.5, -98.35];
const DEFAULT_ZOOM = 4;

// OpenStreetMap's own tile server: free, no key, fine for development and the demo.
// TODO(design): swap the url for a styled basemap to match the mockup. Keep the
// "© OpenStreetMap contributors" attribution either way (the license requires it, and the
// resource data comes from OpenStreetMap too).
const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

// round pin with the category's icon (TODO(design): final colors/sizes)
const iconCache = new Map<string, L.DivIcon>();
function pinIcon(category: NearbyResourceCategory, selected: boolean): L.DivIcon {
  const key = `${category}-${selected}`;
  const cached = iconCache.get(key);
  if (cached) return cached;

  const { icon, color } = CATEGORIES[category];
  const size = selected ? 44 : 36;
  const divIcon = L.divIcon({
    className: '', // removes Leaflet's default white square
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:#fff;border:2px solid ${color};color:${color};display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(0,0,0,.3)"><span class="material-symbols-outlined" style="font-size:${size * 0.55}px">${icon}</span></div>`,
  });
  iconCache.set(key, divIcon);
  return divIcon;
}

const searchIcon = L.divIcon({
  className: '',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
  html: '<div style="width:16px;height:16px;border-radius:50%;background:#062F41;border:3px solid #fff;box-shadow:0 0 0 1px #062F41"></div>',
});

// zooms the map to show the search point and every result whenever a new search comes back
function FitToResults({
  center,
  resources,
  bottomInset,
}: Pick<ResourceMapProps, 'center' | 'resources' | 'bottomInset'>) {
  const map = useMap();
  // biome-ignore lint/correctness/useExhaustiveDependencies: refit only for new results, not when the sheet moves
  useEffect(() => {
    if (!center) return;
    const points: [number, number][] = [
      [center.latitude, center.longitude],
      ...resources.map((r): [number, number] => [r.latitude, r.longitude]),
    ];
    if (points.length === 1) {
      map.setView(points[0], 13);
      return;
    }
    map.fitBounds(L.latLngBounds(points), {
      paddingTopLeft: [24, 80], // room for the search bar
      paddingBottomRight: [24, bottomInset + 24],
      maxZoom: 15,
    });
  }, [map, center, resources]);
  return null;
}

// flies to a resource picked in the list or on the map
function FlyToSelected({
  resources,
  selectedId,
}: {
  resources: NearbyResource[];
  selectedId: string | null;
}) {
  const map = useMap();
  useEffect(() => {
    const resource = resources.find((r) => r.id === selectedId);
    if (!resource) return;
    map.flyTo([resource.latitude, resource.longitude], Math.max(map.getZoom(), 15), {
      duration: 0.6,
    });
  }, [map, resources, selectedId]);
  return null;
}

export function ResourceMap({
  center,
  resources,
  selectedId,
  onSelect,
  bottomInset,
}: ResourceMapProps) {
  const searchPoint = useMemo<[number, number] | null>(
    () => (center ? [center.latitude, center.longitude] : null),
    [center]
  );

  return (
    <MapContainer
      center={DEFAULT_CENTER}
      zoom={DEFAULT_ZOOM}
      zoomControl={false} // pinch/scroll to zoom; buttons would sit under the search bar
      style={{ width: '100%', height: '100%' }}
    >
      <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
      <FitToResults center={center} resources={resources} bottomInset={bottomInset} />
      <FlyToSelected resources={resources} selectedId={selectedId} />

      {searchPoint && <Marker position={searchPoint} icon={searchIcon} interactive={false} />}

      {resources.map((resource) => (
        <Marker
          key={resource.id}
          position={[resource.latitude, resource.longitude]}
          icon={pinIcon(resource.category, resource.id === selectedId)}
          eventHandlers={{ click: () => onSelect(resource.id) }}
        />
      ))}
    </MapContainer>
  );
}

export default ResourceMap;
