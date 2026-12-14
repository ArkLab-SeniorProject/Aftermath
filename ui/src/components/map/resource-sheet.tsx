import { useEffect, useRef, useState } from 'react';
import type { NearbyResourceCategory } from '../../generated';
import { Box, CircularProgress, Typography } from '../base-web';
import { CATEGORIES, CATEGORY_ORDER, formatDistance, googleMapsPlaceUrl } from './categories';
import type { NearbyResource } from './resource-map';

// The three states from the mockup:
//   collapsed = "map-pulled down" (only the title shows)
//   normal    = "map-normal state"
//   expanded  = "map-pulled up" (list covers the map)
export type SheetState = 'collapsed' | 'normal' | 'expanded';

// distance from the bottom of the screen to the top of the sheet, for each state
function heightFor(state: SheetState, viewportHeight: number): number {
  if (state === 'collapsed') return 150; // title row, sitting just above the bottom nav
  if (state === 'normal') return Math.round(viewportHeight * 0.45);
  return viewportHeight - 72; // leaves a strip of map showing at the top
}

const NAV_CLEARANCE = 96; // bottom nav is 64px tall + 16px from the bottom, plus a gap

interface ResourceSheetProps {
  state: SheetState;
  onStateChange: (state: SheetState) => void;
  onHeightChange: (px: number) => void; // the map uses this to keep markers out from under the sheet
  resources: NearbyResource[]; // already filtered by the chips
  totalCount: number; // before filtering, for the empty-state message
  filter: NearbyResourceCategory | 'all';
  onFilterChange: (filter: NearbyResourceCategory | 'all') => void;
  selectedId: string | null;
  onSelect: (id: string) => void; // tapping a row (map.tsx opens the details panel)
  loading: boolean;
  error: string | null;
  hasSearched: boolean;
}

export function ResourceSheet({
  state,
  onStateChange,
  onHeightChange,
  resources,
  totalCount,
  filter,
  onFilterChange,
  selectedId,
  onSelect,
  loading,
  error,
  hasSearched,
}: ResourceSheetProps) {
  const [viewportHeight, setViewportHeight] = useState(() => window.innerHeight);
  const [dragHeight, setDragHeight] = useState<number | null>(null); // set only while dragging
  const drag = useRef<{ startY: number; startHeight: number; moved: boolean } | null>(null);

  useEffect(() => {
    const onResize = () => setViewportHeight(window.innerHeight);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const restingHeight = heightFor(state, viewportHeight);
  const height = dragHeight ?? restingHeight;

  useEffect(() => {
    onHeightChange(restingHeight);
  }, [restingHeight, onHeightChange]);

  // drag the handle/title to resize; on release it snaps to the closest state
  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { startY: e.clientY, startHeight: height, moved: false };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!drag.current) return;
    const dy = e.clientY - drag.current.startY;
    if (Math.abs(dy) > 5) drag.current.moved = true;
    if (!drag.current.moved) return;
    const min = heightFor('collapsed', viewportHeight);
    const max = heightFor('expanded', viewportHeight);
    setDragHeight(Math.min(max, Math.max(min, drag.current.startHeight - dy)));
  };

  const onPointerUp = () => {
    if (!drag.current) return;
    const { moved } = drag.current;
    drag.current = null;

    if (!moved) {
      // a tap on the handle steps the sheet up, and back down from the top
      onStateChange(state === 'collapsed' ? 'normal' : state === 'normal' ? 'expanded' : 'normal');
      return;
    }
    const current = dragHeight ?? restingHeight;
    const states: SheetState[] = ['collapsed', 'normal', 'expanded'];
    const closest = states.reduce((best, s) =>
      Math.abs(heightFor(s, viewportHeight) - current) <
      Math.abs(heightFor(best, viewportHeight) - current)
        ? s
        : best
    );
    setDragHeight(null);
    onStateChange(closest);
  };

  return (
    <Box
      component='section'
      aria-label='Local resources'
      sx={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 1000, // above the map (Leaflet uses up to 1000), below the bottom nav (1100)
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--surface-default)',
        borderTopLeftRadius: '24px',
        borderTopRightRadius: '24px',
        boxShadow: '0 -2px 16px color-mix(in srgb, var(--neutral-950) 12%, transparent)',
        overflow: 'hidden',
      }}
      // height changes on every drag frame, so it goes in style (sx would make a new class each time)
      style={{ height, transition: dragHeight === null ? 'height 0.25s ease' : 'none' }}
    >
      {/* drag handle + title: the grab area */}
      <Box
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        sx={{
          touchAction: 'none',
          userSelect: 'none',
          cursor: 'grab',
          px: 2.5,
          pt: 1,
          pb: 1,
          flexShrink: 0,
        }}
      >
        <Box
          role='button'
          aria-label={state === 'expanded' ? 'Show less of the list' : 'Show more of the list'}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onStateChange(state === 'expanded' ? 'normal' : 'expanded');
            }
          }}
          sx={{
            width: '48px',
            height: '5px',
            borderRadius: '3px',
            backgroundColor: 'var(--neutral-400)',
            mx: 'auto',
            mb: 1.5,
          }}
        />
        <Typography variant='h5' component='h2'>
          Local resources
        </Typography>
      </Box>

      {/* filter chips (scroll sideways when they don't fit) */}
      <Box
        component='fieldset'
        aria-label='Filter by type'
        sx={{
          display: 'flex',
          gap: 1,
          overflowX: 'auto',
          px: 2.5,
          pt: 0,
          pb: 1.5,
          m: 0,
          border: 0,
          minWidth: 0,
          flexShrink: 0,
        }}
      >
        <FilterChip
          label='All'
          tagFill='var(--tag-default-fill)'
          tagOnFill='var(--tag-default-on-fill)'
          tagOnTint='var(--tag-default-on-tint)'
          active={filter === 'all'}
          onClick={() => onFilterChange('all')}
        />
        {CATEGORY_ORDER.map((category) => (
          <FilterChip
            key={category}
            label={CATEGORIES[category].pluralLabel}
            tagFill={CATEGORIES[category].tagFill}
            tagOnFill={CATEGORIES[category].tagOnFill}
            tagOnTint={CATEGORIES[category].tagOnTint}
            active={filter === category}
            onClick={() => onFilterChange(category)}
          />
        ))}
      </Box>

      {/* list */}
      <Box
        sx={{
          flex: 1,
          overflowY: 'auto',
          px: 2.5,
          pb: `${NAV_CLEARANCE}px`,
          overscrollBehavior: 'contain',
        }}
      >
        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
            <CircularProgress size={32} aria-label='Finding resources' />
          </Box>
        )}

        {!loading && error && (
          <Typography variant='body2' color='var(--status-alert-default)' sx={{ py: 2 }}>
            {error}
          </Typography>
        )}

        {!loading && !error && !hasSearched && (
          <Typography variant='body2' color='var(--text-secondary)' sx={{ py: 2 }}>
            Search a ZIP code or address to see hospitals, shelters and other help near you.
          </Typography>
        )}

        {!loading && !error && hasSearched && resources.length === 0 && (
          <Typography variant='body2' color='var(--text-secondary)' sx={{ py: 2 }}>
            {totalCount === 0
              ? 'No resources found within about 6 miles. Try a different ZIP code.'
              : 'None of this type nearby. Try another filter.'}
          </Typography>
        )}

        {!loading && !error && resources.length > 0 && (
          <Box component='ul' sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {resources.map((resource) => (
              <ResourceRow
                key={resource.id}
                resource={resource}
                selected={resource.id === selectedId}
                onSelect={() => {
                  onSelect(resource.id);
                  // drop the sheet so the map (and the selected pin) is visible
                  if (state === 'expanded') onStateChange('normal');
                }}
              />
            ))}
          </Box>
        )}

        {/* the resource data comes from OpenStreetMap, so it needs credit here too */}
        {hasSearched && !loading && (
          <Typography variant='caption' color='var(--text-secondary)' component='p' sx={{ pt: 2 }}>
            Resource data © OpenStreetMap contributors. Call ahead to confirm hours and services.
          </Typography>
        )}
      </Box>
    </Box>
  );
}

function FilterChip({
  label,
  active,
  tagFill,
  tagOnFill,
  tagOnTint,
  onClick,
}: {
  label: string;
  active: boolean;
  tagFill: string;
  tagOnFill: string;
  tagOnTint: string;
  onClick: () => void;
}) {
  return (
    <Box
      component='button'
      aria-pressed={active}
      onClick={onClick}
      sx={{
        flexShrink: 0,
        border: `1px solid ${active ? tagFill : tagOnTint}`,
        borderRadius: '9999px',
        px: 1.75,
        py: 0.5,
        fontSize: '0.875rem',
        fontFamily: 'inherit',
        cursor: 'pointer',
        whiteSpace: 'nowrap',
        backgroundColor: active ? tagFill : 'var(--surface-default)',
        color: active ? tagOnFill : tagOnTint,
      }}
    >
      {label}
    </Box>
  );
}

function ResourceRow({
  resource,
  selected,
  onSelect,
}: {
  resource: NearbyResource;
  selected: boolean;
  onSelect: () => void;
}) {
  const { icon, color, label } = CATEGORIES[resource.category];

  return (
    <Box
      component='li'
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        py: 1,
        borderRadius: '12px',
        backgroundColor: selected ? 'var(--action-primary-subtle)' : 'transparent',
      }}
    >
      {/* tapping the row opens the details panel (resource-details.tsx) and moves the map there */}
      <Box
        component='button'
        onClick={onSelect}
        sx={{
          border: 0,
          padding: 0,
          margin: 0,
          backgroundColor: 'transparent',
          font: 'inherit',
          color: 'inherit',
          textAlign: 'left',
          flex: 1,
          minWidth: 0,
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          cursor: 'pointer',
        }}
      >
        <Box
          aria-hidden='true'
          sx={{
            width: '40px',
            height: '40px',
            flexShrink: 0,
            borderRadius: '50%',
            border: `2px solid ${color}`,
            color,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span className='material-symbols-outlined' style={{ fontSize: 22 }}>
            {icon}
          </span>
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant='subtitle2' component='p' sx={{ fontWeight: 600 }}>
            {resource.name}
          </Typography>
          <Typography variant='caption' color='var(--text-secondary)' component='p'>
            {resource.address ?? label} · {formatDistance(resource.distanceMeters)}
          </Typography>
        </Box>
      </Box>

      {/* ↗ opens this place in Google Maps (new tab, or the Google Maps app on phones) */}
      <Box
        component='button'
        aria-label={`Open ${resource.name} in Google Maps`}
        onClick={() =>
          window.open(
            googleMapsPlaceUrl(resource.latitude, resource.longitude),
            '_blank',
            'noopener,noreferrer'
          )
        }
        sx={{
          border: 0,
          padding: 0,
          margin: 0,
          backgroundColor: 'transparent',
          font: 'inherit',
          textAlign: 'left',
          flexShrink: 0,
          width: '40px',
          height: '40px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          color: 'var(--text-primary)',
        }}
      >
        <span className='material-symbols-outlined' style={{ fontSize: 22 }}>
          north_east
        </span>
      </Box>
    </Box>
  );
}

export default ResourceSheet;
