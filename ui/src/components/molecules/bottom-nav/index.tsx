import { useLocation, useNavigate } from 'react-router-dom';
import { Box } from '../../base-web';

const NAV_ITEMS = [
  { label: 'Map', icon: 'distance', path: '/map' },
  { label: 'Prepare', icon: 'article', path: '/preparedness' },
  { label: 'Home', icon: 'home', path: '/resource-hub' },
  { label: 'Recovery', icon: 'book_4', path: '/recovery' },
  { label: 'Profile', icon: 'person', path: '/profile' },
];

export function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const currentPath = NAV_ITEMS.find((item) => location.pathname.startsWith(item.path))?.path;

  return (
    <Box
      component='nav'
      aria-label='Main navigation'
      sx={{
        position: 'fixed',
        bottom: '16px',
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 1100,
        display: 'flex',
        justifyContent: 'space-around',
        alignItems: 'center',
        backgroundColor: 'var(--surface-default)',
        borderRadius: '9999px',
        height: '64px',
        px: 1.5,
        width: 'calc(100% - 32px)',
        maxWidth: '420px',
        boxShadow:
          '0 2px 20px color-mix(in srgb, var(--neutral-950) 8%, transparent), 0 0 1px color-mix(in srgb, var(--neutral-950) 6%, transparent)',
      }}
    >
      {NAV_ITEMS.map((item) => {
        const isActive = currentPath === item.path;
        return (
          <Box
            key={item.path}
            component='button'
            onClick={() => navigate(item.path)}
            sx={{
              all: 'unset',
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              height: '100%',
              fontFamily: 'inherit',
              WebkitTapHighlightColor: 'transparent',
            }}
          >
            <Box
              sx={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '1px',
                backgroundColor: isActive ? 'var(--neutral-100)' : 'transparent',
                transition: 'background-color 0.15s ease',
                color: isActive ? 'var(--text-primary)' : 'var(--text-tertiary)',
                fontSize: '0.55rem',
                fontWeight: isActive ? 600 : 400,
                textAlign: 'center',
                lineHeight: 1,
              }}
            >
              <span
                className='material-symbols-outlined'
                style={{
                  fontSize: 22,
                  fontVariationSettings: isActive ? "'FILL' 1, 'wght' 500" : "'FILL' 0, 'wght' 400",
                }}
              >
                {item.icon}
              </span>
              {item.label}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

export default BottomNav;
