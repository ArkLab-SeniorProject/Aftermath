import { Box } from '../base-web';
import { fontSizes, radii } from '../../theme';

const TAG_STYLES: Record<string, { background: string; color: string; icon: string }> = {
  'Start here': {
    background: 'var(--tag-start-here-fill)',
    color: 'var(--tag-start-here-on-fill)',
    icon: 'flag',
  },
  Health: {
    background: 'var(--tag-health-fill)',
    color: 'var(--tag-health-on-fill)',
    icon: 'favorite_border',
  },
  Repairs: {
    background: 'var(--tag-repairs-fill)',
    color: 'var(--tag-repairs-on-fill)',
    icon: 'construction',
  },
  Housing: {
    background: 'var(--tag-housing-fill)',
    color: 'var(--tag-housing-on-fill)',
    icon: 'key',
  },
  Belongings: {
    background: 'var(--tag-belongings-fill)',
    color: 'var(--tag-belongings-on-fill)',
    icon: 'inventory_2',
  },
  'Money & work': {
    background: 'var(--tag-money-work-fill)',
    color: 'var(--tag-money-work-on-fill)',
    icon: 'payments',
  },
  Utilities: {
    background: 'var(--tag-utilities-fill)',
    color: 'var(--tag-utilities-on-fill)',
    icon: 'bolt',
  },
  'Docs & legal': {
    background: 'var(--tag-documents-legal-fill)',
    color: 'var(--tag-documents-legal-on-fill)',
    icon: 'description',
  },
};

export function CategoryTag({ category }: { category: string }) {
  const tag = TAG_STYLES[category] ?? {
    background: 'var(--tag-default-fill)',
    color: 'var(--tag-default-on-fill)',
    icon: '',
  };

  return (
    <Box
      component='span'
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.5,
        maxWidth: '100%',
        px: 1,
        py: 0.375,
        borderRadius: radii.pill,
        bgcolor: tag.background,
        color: tag.color,
        fontSize: fontSizes.xs,
        lineHeight: 1.2,
        whiteSpace: 'nowrap',
      }}
    >
      {tag.icon && (
        <Box
          component='span'
          aria-hidden='true'
          className='material-symbols-outlined'
          sx={{ fontSize: '14px', lineHeight: 1 }}
        >
          {tag.icon}
        </Box>
      )}
      {category}
    </Box>
  );
}
