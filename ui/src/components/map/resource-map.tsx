// Map for the resource locator, using Leaflet directly (BSD-2-Clause license).
// react-leaflet is not used because its Hippocratic-2.1 license fails the repo's license check.

import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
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
const DEFAULT_CENTER: L.LatLngTuple = [39.5, -98.35];
const DEFAULT_ZOOM = 4;

// OpenStreetMap's own tile server: free, no key, fine for development and the demo.
// TODO(design): swap the url for a styled basemap to match the mockup. Keep the
// "© OpenStreetMap contributors" attribution either way (the license requires it, and the
// resource data comes from OpenStreetMap too).
const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

// Map marker from the Figma "Map pins" component: 40 px circle, 2 px ring in the category color,
// light tint inside (same values as <CategoryPin> in category-pin.tsx). Selected pins grow to 48 px.
const iconCache = new Map<string, L.DivIcon>();
function pinIcon(category: NearbyResourceCategory, selected: boolean): L.DivIcon {
  const key = `${category}-${selected}`;
  const cached = iconCache.get(key);
  if (cached) return cached;

  const { icon, iconSize, pinFill, pinBorder } = CATEGORIES[category];
  const size = selected ? 48 : 40;
  const glyph = Math.round((iconSize * size) / 40);
  const divIcon = L.divIcon({
    className: '', // removes Leaflet's default white square
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div style="box-sizing:border-box;width:${size}px;height:${size}px;border-radius:50%;background:${pinFill};border:${selected ? 3 : 2}px solid ${pinBorder};color:${pinBorder};display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px color-mix(in srgb, var(--neutral-950) 25%, transparent);cursor:pointer"><span class="material-symbols-outlined" style="font-size:${glyph}px">${icon}</span></div>`,
  });
  iconCache.set(key, divIcon);
  return divIcon;
}

const searchIcon = L.divIcon({
  className: '',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
  html: `<div style="width:16px;height:16px;border-radius:50%;background:var(--action-primary-default);border:3px solid var(--neutral-50);box-shadow:0 0 0 1px var(--action-primary-default)"></div>`,
});

export function ResourceMap({
  center,
  resources,
  selectedId,
  onSelect,
  bottomInset,
}: ResourceMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const pinsRef = useRef<L.LayerGroup | null>(null);
  const searchPinRef = useRef<L.Marker | null>(null);
  // latest values for Leaflet's event handlers and the fit effect, without re-running effects.
  // The map refits only when a new search comes back (or a chip changes the pins), not when the
  // sheet moves: refitting while someone drags the sheet or pans the map would yank the view around.
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const bottomInsetRef = useRef(bottomInset);
  bottomInsetRef.current = bottomInset;

  // create the map once; remove it when the page closes
  useEffect(() => {
    if (!containerRef.current) return;
    const map = L.map(containerRef.current, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: false, // pinch/scroll to zoom; buttons would sit under the search bar
    });
    L.tileLayer(TILE_URL, { attribution: TILE_ATTRIBUTION, maxZoom: 19 }).addTo(map);
    pinsRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      pinsRef.current = null;
      searchPinRef.current = null;
    };
  }, []);

  // draw a pin for each resource (and redraw when the selection changes, so it grows)
  useEffect(() => {
    const pins = pinsRef.current;
    if (!pins) return;
    pins.clearLayers();
    for (const resource of resources) {
      L.marker([resource.latitude, resource.longitude], {
        icon: pinIcon(resource.category, resource.id === selectedId),
        title: resource.name,
        alt: resource.name,
        keyboard: true,
      })
        .on('click', () => onSelectRef.current(resource.id))
        .addTo(pins);
    }
  }, [resources, selectedId]);

  // dot for the searched location, and zoom to fit it plus every result after each new search
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!center) {
      // failed or no search: remove the old location dot
      searchPinRef.current?.remove();
      searchPinRef.current = null;
      return;
    }

    const point: L.LatLngTuple = [center.latitude, center.longitude];
    if (searchPinRef.current) searchPinRef.current.setLatLng(point);
    else {
      searchPinRef.current = L.marker(point, { icon: searchIcon, interactive: false }).addTo(map);
    }

    const points: L.LatLngTuple[] = [
      point,
      ...resources.map((r): L.LatLngTuple => [r.latitude, r.longitude]),
    ];
    if (points.length === 1) {
      map.setView(point, 13);
      return;
    }
    map.fitBounds(L.latLngBounds(points), {
      paddingTopLeft: [24, 80], // room for the search bar
      paddingBottomRight: [24, bottomInsetRef.current + 24],
      maxZoom: 15,
    });
  }, [center, resources]);

  // fly to a resource picked in the list or on the map
  useEffect(() => {
    const map = mapRef.current;
    const resource = resources.find((r) => r.id === selectedId);
    if (!map || !resource) return;
    map.flyTo([resource.latitude, resource.longitude], Math.max(map.getZoom(), 15), {
      duration: 0.6,
    });
  }, [resources, selectedId]);

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />;
}

export default ResourceMap;
