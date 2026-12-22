import { useStyletron } from 'baseui';
import { useEffect, useRef } from 'react';
import { Box } from '../base-web';
import {
  CATEGORIES,
  TEXT,
  formatHours,
  formatPhone,
  googleMapsDirectionsUrl,
  phoneHref,
} from './categories';
import { CategoryPin } from './category-pin';
import type { NearbyResource } from './resource-map';

// "Map / 04 Location Details – Overlay" and its four "Missing …" states.
// Opens when a resource in the list or a pin on the map is tapped.

// The mockup greys out Directions when the address is missing ("Address missing" state).
// We still have the place's coordinates, so Google Maps directions would work without an
// address; set this to false to keep Directions on in that case.
const DIRECTIONS_NEED_ADDRESS = true;

interface ResourceDetailsProps {
  resource: NearbyResource;
  onClose: () => void;
}

export function ResourceDetails({ resource, onClose }: ResourceDetailsProps) {
  const [css] = useStyletron();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const { label } = CATEGORIES[resource.category];

  // open as a real modal: the browser keeps keyboard focus inside the panel, makes the page
  // behind it unclickable, and draws it above everything (including the bottom nav)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    closeButton.current?.focus();
    return () => dialog.close();
  }, []);

  // OpenStreetMap has no "services" field, so this is built from what we do know
  // TODO: replace with real services once resources come from a richer source
  const services = [label, resource.hasEmergencyCare ? 'Emergency care' : null]
    .filter(Boolean)
    .join(', ');

  const telHref = resource.phone ? phoneHref(resource.phone) : null;
  const canGetDirections = !DIRECTIONS_NEED_ADDRESS || Boolean(resource.address);

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the backdrop click is a mouse shortcut; keyboard users close with Escape (onCancel) or the X button
    <dialog
      ref={dialogRef}
      aria-labelledby='resource-details-title'
      // Escape key: let React close it, so the open/closed state stays in map.tsx
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // a click on the dialog element itself (not its content) is a click on the dark backdrop
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={css({
        position: 'fixed',
        top: 'auto',
        bottom: 0,
        left: 0,
        right: 0,
        width: '100%',
        maxWidth: '600px',
        maxHeight: '85vh',
        boxSizing: 'border-box',
        marginTop: 'auto',
        marginBottom: 0,
        marginLeft: 'auto',
        marginRight: 'auto',
        paddingTop: 0,
        paddingRight: 0,
        paddingBottom: 0,
        paddingLeft: 0,
        borderTopWidth: 0,
        borderRightWidth: 0,
        borderBottomWidth: 0,
        borderLeftWidth: 0,
        borderTopLeftRadius: '35px',
        borderTopRightRadius: '35px',
        backgroundColor: 'var(--background-page)',
        color: 'var(--text-primary)',
        overflowY: 'auto',
        // Figma scrim: primary/900 at 85%
        '::backdrop': {
          backgroundColor: 'color-mix(in srgb, var(--primary-900) 85%, transparent)',
        },
      })}
    >
      {/* the padding lives on this wrapper so clicks on it don't count as backdrop clicks */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
          px: '24px',
          pt: '12px',
          pb: '40px',
        }}
      >
        {/* header: pin, name, X */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Box
            sx={{
              width: '48px',
              height: '52px',
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <CategoryPin category={resource.category} />
          </Box>
          <Box
            component='h2'
            id='resource-details-title'
            // typography goes in style: index.css styles every #root h2/button, and inline wins
            sx={{ flex: 1, minWidth: 0, m: 0, color: 'var(--text-primary)' }}
            style={TEXT.itemTitle}
          >
            {resource.name}
          </Box>
          <button
            ref={closeButton}
            type='button'
            aria-label='Close'
            onClick={onClose}
            style={{
              border: 0,
              background: 'transparent',
              padding: 0,
              width: 32,
              height: 32,
              cursor: 'pointer',
              color: 'var(--text-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <span aria-hidden='true' className='material-symbols-outlined' style={{ fontSize: 32 }}>
              close
            </span>
          </button>
        </Box>

        {/* details (missing values use the wording from the "Missing …" frames) */}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <DetailRow label='Address' value={resource.address} missing='Address not listed' />
          <DetailRow
            label='Hours'
            value={resource.openingHours ? formatHours(resource.openingHours) : null}
            missing='Hours are missing'
          />
          <DetailRow
            label='Phone'
            value={
              resource.phone && telHref ? (
                <a href={telHref} style={{ color: 'inherit', textDecoration: 'none' }}>
                  {formatPhone(resource.phone)}
                </a>
              ) : null
            }
            missing='Phone number not listed'
          />
          <DetailRow label='Services' value={services} missing='Services not listed' />
          {/* not in the mockup; shown only when OpenStreetMap has a website */}
          {resource.website && (
            <DetailRow
              label='Website'
              value={
                <a
                  href={resource.website}
                  target='_blank'
                  rel='noopener noreferrer'
                  style={{ color: 'inherit', wordBreak: 'break-all' }}
                >
                  {resource.website}
                </a>
              }
              missing=''
            />
          )}
        </Box>

        {/* actions: Call (outlined) on the left, Directions (filled) on the right */}
        <Box sx={{ display: 'flex', gap: '12px' }}>
          <ActionButton
            variant='outlined'
            // the mockup keeps Call on when the phone is missing; there's nothing to dial, so it's off
            disabled={!telHref}
            onClick={() => {
              if (telHref) window.location.href = telHref;
            }}
          >
            Call
          </ActionButton>
          <ActionButton
            variant='filled'
            disabled={!canGetDirections}
            onClick={() =>
              window.open(
                googleMapsDirectionsUrl(resource.latitude, resource.longitude),
                '_blank',
                'noopener,noreferrer'
              )
            }
          >
            Directions
          </ActionButton>
        </Box>

        <Box sx={{ color: 'var(--text-secondary)', mt: '-8px' }} style={TEXT.caption}>
          Info from OpenStreetMap contributors and may be out of date.
        </Box>
      </Box>
    </dialog>
  );
}

// Figma "list item" (two line): label, value, divider
function DetailRow({
  label,
  value,
  missing,
}: {
  label: string;
  value: React.ReactNode | null | undefined;
  missing: string;
}) {
  const isMissing = value === null || value === undefined || value === '';
  return (
    <Box sx={{ borderBottom: '1px solid var(--border-default)' }}>
      <Box sx={{ color: 'var(--text-secondary)' }} style={TEXT.captionMedium}>
        {label}
      </Box>
      <Box
        style={TEXT.bodySmall}
        sx={{
          pt: '4px',
          pb: '12px',
          color: isMissing ? 'var(--text-secondary)' : 'var(--text-primary)',
        }}
      >
        {isMissing ? missing : value}
      </Box>
    </Box>
  );
}

// Figma "Call button" / "Directions button" / "Directions button – disabled"
function ActionButton({
  variant,
  disabled,
  onClick,
  children,
}: {
  variant: 'outlined' | 'filled';
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  const [css] = useStyletron();
  const filled = variant === 'filled';
  const look = disabled
    ? {
        borderColor: 'transparent',
        backgroundColor: 'var(--action-disabled-bg)',
        color: 'var(--text-primary)',
        opacity: 0.35,
      }
    : filled
      ? {
          borderColor: 'var(--action-primary-default)',
          backgroundColor: 'var(--action-primary-default)',
          color: 'var(--surface-default)',
        }
      : {
          borderColor: 'var(--action-primary-default)',
          backgroundColor: 'transparent',
          color: 'var(--action-primary-default)',
        };
  return (
    <button
      type='button'
      disabled={disabled}
      onClick={onClick}
      style={TEXT.button}
      className={css({
        backgroundColor: look.backgroundColor,
        color: look.color,
        opacity: look.opacity ?? 1,
        flex: 1,
        minWidth: 0,
        height: '42px',
        boxSizing: 'border-box',
        borderTopWidth: '2px',
        borderRightWidth: '2px',
        borderBottomWidth: '2px',
        borderLeftWidth: '2px',
        borderTopStyle: 'solid',
        borderRightStyle: 'solid',
        borderBottomStyle: 'solid',
        borderLeftStyle: 'solid',
        borderTopColor: look.borderColor,
        borderRightColor: look.borderColor,
        borderBottomColor: look.borderColor,
        borderLeftColor: look.borderColor,
        borderTopLeftRadius: '100px',
        borderTopRightRadius: '100px',
        borderBottomLeftRadius: '100px',
        borderBottomRightRadius: '100px',
        cursor: disabled ? 'not-allowed' : 'pointer',
      })}
    >
      {children}
    </button>
  );
}

export default ResourceDetails;
