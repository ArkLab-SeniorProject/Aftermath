import { useStyletron } from 'baseui';
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Box, Button, Typography } from '../base-web';
import { CATEGORIES, formatDistance, googleMapsDirectionsUrl } from './categories';
import type { NearbyResource } from './resource-map';

// "map-location details (overlay)" screen: opens when a resource in the list or a pin is tapped
// TODO(design): colors, spacing, fonts to match Figma mid-fi

interface ResourceDetailsProps {
  resource: NearbyResource;
  onClose: () => void;
}

export function ResourceDetails({ resource, onClose }: ResourceDetailsProps) {
  const [css] = useStyletron();
  const closeButton = useRef<HTMLButtonElement>(null);
  const { icon, color, label } = CATEGORIES[resource.category];

  // focus the X when the panel opens, and let Escape close it
  useEffect(() => {
    closeButton.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // OpenStreetMap has no "services" field, so this is built from what we do know
  // TODO: replace with real services once resources come from a richer source
  const services = [label, resource.hasEmergencyCare ? 'Emergency care' : null]
    .filter(Boolean)
    .join(', ');

  // phone numbers in OSM look like "+1 626 555 0100"; tel: links only want digits and +
  const telHref = resource.phone ? `tel:${resource.phone.replace(/[^\d+]/g, '')}` : null;

  // rendered into <body> so it covers the bottom nav (the map page is its own stacking context)
  return createPortal(
    <>
      {/* dark backdrop; tapping it closes the panel */}
      <Box
        aria-hidden='true'
        onClick={onClose}
        sx={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 1200, // above the bottom nav (1100)
          backgroundColor: 'rgba(0, 0, 0, 0.45)',
        }}
      />

      {/* native <dialog open> so screen readers announce it as a dialog */}
      <dialog
        open
        aria-modal='true'
        aria-labelledby='resource-details-title'
        className={css({
          position: 'fixed',
          left: 0,
          right: 0,
          bottom: 0,
          top: 'auto',
          zIndex: 1201,
          width: '100%',
          maxWidth: '600px',
          marginTop: 0,
          marginBottom: 0,
          marginLeft: 'auto',
          marginRight: 'auto',
          maxHeight: '85vh',
          overflowY: 'auto',
          backgroundColor: '#fff',
          color: '#1A1A1A',
          borderTopWidth: 0,
          borderRightWidth: 0,
          borderBottomWidth: 0,
          borderLeftWidth: 0,
          borderTopLeftRadius: '24px',
          borderTopRightRadius: '24px',
          paddingTop: '24px',
          paddingRight: '20px',
          paddingBottom: '32px',
          paddingLeft: '20px',
        })}
      >
        {/* header: icon, name, X */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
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
          <Typography
            id='resource-details-title'
            variant='h6'
            component='h2'
            sx={{ flex: 1, minWidth: 0 }}
          >
            {resource.name}
          </Typography>
          <button
            ref={closeButton}
            type='button'
            aria-label='Close'
            onClick={onClose}
            style={{
              border: 0,
              background: 'transparent',
              padding: 4,
              cursor: 'pointer',
              color: '#1A1A1A',
              display: 'flex',
            }}
          >
            <span className='material-symbols-outlined' style={{ fontSize: 28 }}>
              close
            </span>
          </button>
        </Box>

        <DetailRow label='Address'>
          {resource.address ?? 'Not listed'}
          <br />
          <Typography variant='caption' color='text.secondary'>
            {formatDistance(resource.distanceMeters)} away
          </Typography>
        </DetailRow>

        {/* OSM hours look like "Mo-Fr 08:00-17:00". TODO: turn into "Mon - Fri, 8:00 AM - 5:00 PM" */}
        <DetailRow label='Hours'>{resource.openingHours ?? 'Not listed. Call ahead.'}</DetailRow>

        <DetailRow label='Phone'>
          {resource.phone && telHref ? (
            <a href={telHref} style={{ color: 'inherit' }}>
              {resource.phone}
            </a>
          ) : (
            'Not listed'
          )}
        </DetailRow>

        <DetailRow label='Services'>{services}</DetailRow>

        {resource.website && (
          <DetailRow label='Website'>
            <a
              href={resource.website}
              target='_blank'
              rel='noopener noreferrer'
              style={{ color: 'inherit', wordBreak: 'break-all' }}
            >
              {resource.website}
            </a>
          </DetailRow>
        )}

        {/* buttons */}
        <Box sx={{ display: 'flex', gap: 1.5, mt: 3 }}>
          <Button
            fullWidth
            onClick={() =>
              window.open(
                googleMapsDirectionsUrl(resource.latitude, resource.longitude),
                '_blank',
                'noopener,noreferrer'
              )
            }
          >
            Directions
          </Button>
          <Button
            fullWidth
            variant='outlined'
            disabled={!telHref}
            onClick={() => {
              if (telHref) window.location.href = telHref;
            }}
          >
            {telHref ? 'Call' : 'No phone listed'}
          </Button>
        </Box>

        <Typography variant='caption' color='text.secondary' component='p' sx={{ mt: 2 }}>
          Info from OpenStreetMap contributors and may be out of date.
        </Typography>
      </dialog>
    </>,
    document.body
  );
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Box sx={{ borderBottom: '1px solid #E0E0E0', py: 1.25 }}>
      <Typography variant='caption' color='text.secondary' component='p'>
        {label}
      </Typography>
      <Typography variant='body2' component='div'>
        {children}
      </Typography>
    </Box>
  );
}

export default ResourceDetails;
