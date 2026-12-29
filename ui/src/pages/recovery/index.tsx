import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth';
import { Box, Button, IconButton, Paper, Typography } from '../../components/base-web';
import { CategoryTag } from '../../components/atoms/category-tag';
import { PageContainer } from '../../components/molecules/page-container';
import { fontSizes, radii } from '../../theme';

const RESOURCE_FILTERS = [
  { label: 'All', icon: 'format_list_bulleted', color: 'default' },
  { label: 'Health', icon: 'favorite_border', color: 'health' },
  { label: 'Repairs', icon: 'construction', color: 'repairs' },
  { label: 'Housing', icon: 'key', color: 'housing' },
  { label: 'Belongings', icon: 'inventory_2', color: 'belongings' },
  { label: 'Money & work', icon: 'payments', color: 'money-work' },
  { label: 'Utilities', icon: 'bolt', color: 'utilities' },
  { label: 'Docs & legal', icon: 'description', color: 'documents-legal' },
] as const;

const START_GUIDES = [
  { title: 'Applying for help from FEMA' },
  { title: 'Preparing your papers for FEMA' },
  { title: 'Understanding your FEMA letter and next steps on appealing' },
  { title: "How to know when it's safe to return home" },
  { title: 'Keeping a record of your damage and costs' },
  { title: 'Talking to someone through the Disaster Distress Helpline' },
];

const RECOVERY_RESOURCES = [
  { title: 'Paying for repairs to your home', category: 'Repairs' },
  { title: 'Replacing your belongings and work tools', category: 'Belongings' },
  { title: 'Applying for unemployment after a disaster', category: 'Money & work' },
  { title: 'Covering medical costs and medicine', category: 'Health', slug: 'medical-costs' },
  { title: 'Covering the cost of a place to stay', category: 'Housing' },
  { title: 'Using a generator safely', category: 'Utilities' },
  { title: 'Covering funeral costs', category: 'Health' },
  { title: 'Finding food today', category: 'Money & work' },
  { title: 'Fixing or replacing your car', category: 'Belongings' },
  { title: 'Getting your power, water and heat back', category: 'Utilities' },
  { title: 'Spotting and avoiding scams', category: 'Docs & legal' },
  { title: 'Rebuilding after your home is destroyed', category: 'Repairs' },
  { title: 'Finding a shelter near you', category: 'Housing' },
  { title: 'Replacing damaged appliances', category: 'Belongings' },
];

const COMPLETED_RESOURCES = [
  'Make a plan for your family',
  'Register for FEMA assistance',
];

const CATEGORY_COLORS: Record<string, { bg: string; text: string; line: string }> = {
  'start-here': {
    bg: 'var(--tag-start-here-fill)',
    text: 'var(--tag-start-here-on-fill)',
    line: 'var(--category-start-here-strong)',
  },
  default: {
    bg: 'var(--tag-default-fill)',
    text: 'var(--tag-default-on-fill)',
    line: 'var(--category-default-strong)',
  },
  health: {
    bg: 'var(--tag-health-fill)',
    text: 'var(--tag-health-on-fill)',
    line: 'var(--category-health-strong)',
  },
  repairs: {
    bg: 'var(--tag-repairs-fill)',
    text: 'var(--tag-repairs-on-fill)',
    line: 'var(--category-repairs-strong)',
  },
  housing: {
    bg: 'var(--tag-housing-fill)',
    text: 'var(--tag-housing-on-fill)',
    line: 'var(--category-housing-strong)',
  },
  belongings: {
    bg: 'var(--tag-belongings-fill)',
    text: 'var(--tag-belongings-on-fill)',
    line: 'var(--category-belongings-strong)',
  },
  'money-work': {
    bg: 'var(--tag-money-work-fill)',
    text: 'var(--tag-money-work-on-fill)',
    line: 'var(--category-money-work-strong)',
  },
  utilities: {
    bg: 'var(--tag-utilities-fill)',
    text: 'var(--tag-utilities-on-fill)',
    line: 'var(--category-utilities-strong)',
  },
  'documents-legal': {
    bg: 'var(--tag-documents-legal-fill)',
    text: 'var(--tag-documents-legal-on-fill)',
    line: 'var(--category-documents-legal-strong)',
  },
};

function Symbol({ children, sx }: { children: string; sx?: Record<string, unknown> }) {
  return (
    <Box
      component='span'
      aria-hidden='true'
      className='material-symbols-outlined'
      sx={{ fontSize: '20px', lineHeight: 1, ...sx }}
    >
      {children}
    </Box>
  );
}

function CardArtwork() {
  return (
    <Box
      aria-hidden='true'
      sx={{
        height: 92,
        bgcolor: 'var(--neutral-200)',
        borderBottom: '1px solid var(--border-default)',
      }}
    />
  );
}

function BookmarkButton({
  saved,
  onClick,
}: {
  saved: boolean;
  onClick: () => void;
}) {
  return (
    <IconButton
      aria-label={saved ? 'Remove bookmark' : 'Save guide'}
      onClick={onClick}
      sx={{
        width: 30,
        height: 30,
        color: 'var(--action-primary-default)',
        bgcolor: 'color-mix(in srgb, var(--surface-default) 88%, transparent)',
      }}
    >
      <Symbol sx={{ fontSize: '18px' }}>{saved ? 'bookmark' : 'bookmark_border'}</Symbol>
    </IconButton>
  );
}

export default function RecoveryHub() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [filter, setFilter] = useState('All');
  const [saved, setSaved] = useState<string[]>(['medical-costs', 'repairs']);
  const [completedOpen, setCompletedOpen] = useState(false);
  const firstName = user?.firstName?.trim() || 'Dahlia';
  const resources =
    filter === 'All'
      ? RECOVERY_RESOURCES
      : RECOVERY_RESOURCES.filter((resource) => resource.category === filter);
  const toggleSaved = (title: string) => {
    setSaved((current) =>
      current.includes(title) ? current.filter((savedTitle) => savedTitle !== title) : [...current, title]
    );
  };

  return (
    <PageContainer>
      <Box sx={{ mb: 2.5 }}>
        <Typography sx={{ mb: 0.5, fontSize: fontSizes.sm }}>
          {firstName}&rsquo;s
        </Typography>
        <Typography variant='h4' sx={{ mb: 0.5, fontSize: fontSizes['2xl'], lineHeight: 1.25 }}>
          Recovery plan
        </Typography>
        <Typography sx={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          Update your intake form anytime. Your resources will change to match.
        </Typography>
      </Box>

      <Box
        component='section'
        aria-labelledby='continue-heading'
        sx={{ mb: 2.5, p: 0.5, borderRadius: '24px', bgcolor: 'var(--primary-800)' }}
      >
        <Typography
          id='continue-heading'
          sx={{ px: 1.25, py: 0.75, color: 'var(--text-inverse-primary)', fontSize: fontSizes.lg, fontWeight: 700 }}
        >
          Continue where you left off
        </Typography>
        <Paper sx={{ p: 1.5, borderRadius: '20px', border: '1px solid var(--border-default)' }}>
          <CategoryTag category='Start here' />
          <Typography sx={{ mt: 1, mb: 1.25, fontSize: fontSizes.lg, lineHeight: 1.5, fontWeight: 500 }}>
            Understanding your FEMA letter and next steps on appealing
          </Typography>
          <Box
            role='progressbar'
            aria-label='Guide checklist progress'
            aria-valuenow={2}
            aria-valuemin={0}
            aria-valuemax={6}
            sx={{ height: 7, mb: 0.5, borderRadius: radii.pill, bgcolor: 'var(--neutral-200)', overflow: 'hidden' }}
          >
            <Box sx={{ width: '33.333%', height: '100%', borderRadius: radii.pill, bgcolor: 'var(--primary-700)' }} />
          </Box>
          <Typography sx={{ mb: 1.25, fontSize: fontSizes.xs }}>2 of 6 items marked done</Typography>
          <Box
            sx={{
              minHeight: 42,
              display: 'grid',
              placeItems: 'center',
              borderRadius: radii.pill,
              bgcolor: 'var(--primary-900)',
              color: 'var(--text-inverse-primary)',
              fontSize: fontSizes.base,
              fontWeight: 500,
            }}
          >
            Continue
          </Box>
        </Paper>
      </Box>

      <Box component='section' sx={{ mb: 2.5 }}>
        <Typography sx={{ mb: 1, fontSize: fontSizes.xl, fontWeight: 700 }}>Start here</Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1 }}>
          {START_GUIDES.map((guide) => (
            <Paper key={guide.title} sx={{ overflow: 'hidden', borderRadius: radii.card }}>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gridTemplateRows: 'minmax(0, 1fr)' }}>
                <Box sx={{ gridColumn: '1', gridRow: '1' }}>
                  <CardArtwork />
                </Box>
                <Box sx={{ gridColumn: '1', gridRow: '1', zIndex: 1, display: 'flex', justifyContent: 'flex-end', p: 0.75 }}>
                  <BookmarkButton
                    saved={saved.includes(guide.title)}
                    onClick={() => toggleSaved(guide.title)}
                  />
                </Box>
              </Box>
              <Typography
                sx={{
                  minHeight: 58,
                  px: 1.25,
                  py: 1,
                  fontSize: fontSizes.base,
                  lineHeight: 1.4,
                }}
              >
                {guide.title}
              </Typography>
            </Paper>
          ))}
        </Box>
      </Box>

      <Box component='section' sx={{ mb: 2.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', mb: 1 }}>
          <Typography sx={{ fontSize: fontSizes.xl, fontWeight: 700 }}>Your recovery resources</Typography>
          <Typography sx={{ flexShrink: 0, fontSize: fontSizes.xs, color: 'var(--text-secondary)' }}>
            {resources.length} results
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 0.75, overflowX: 'auto', mb: 1.25, pb: 0.25 }}>
          {RESOURCE_FILTERS.map((resourceFilter) => {
            const active = filter === resourceFilter.label;
            const palette = CATEGORY_COLORS[resourceFilter.color];
            return (
              <Button
                key={resourceFilter.label}
                variant='text'
                aria-pressed={active}
                onClick={() => setFilter(resourceFilter.label)}
                startIcon={<Symbol sx={{ fontSize: '14px' }}>{resourceFilter.icon}</Symbol>}
                sx={{
                  flexShrink: 0,
                  minHeight: 32,
                  px: 1.25,
                  py: 0.5,
                  borderRadius: radii.pill,
                  bgcolor: active ? palette.bg : 'var(--neutral-100)',
                  color: active ? palette.text : palette.line,
                  fontSize: fontSizes.xs,
                  fontWeight: active ? 600 : 400,
                }}
              >
                {resourceFilter.label}
              </Button>
            );
          })}
        </Box>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: filter === 'All' ? 'repeat(2, minmax(0, 1fr))' : 'minmax(0, 1fr)',
            gap: 1,
          }}
        >
          {resources.map((resource) => (
            <Paper key={resource.title} sx={{ overflow: 'hidden', borderRadius: radii.card }}>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gridTemplateRows: 'minmax(0, 1fr)' }}>
                <Box sx={{ gridColumn: '1', gridRow: '1' }}>
                  <CardArtwork />
                </Box>
                <Box sx={{ gridColumn: '1', gridRow: '1', zIndex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', p: 0.75 }}>
                  <CategoryTag category={resource.category} />
                  <BookmarkButton
                    saved={saved.includes(resource.title)}
                    onClick={() => toggleSaved(resource.title)}
                  />
                </Box>
              </Box>
              {resource.slug ? (
                <Button
                  variant='text'
                  onClick={() => navigate(`/recovery/${resource.slug}`)}
                  sx={{
                    width: '100%',
                    minHeight: filter === 'All' ? 56 : 42,
                    px: 1.25,
                    py: 1,
                    justifyContent: 'flex-start',
                    textAlign: 'left',
                    color: 'var(--text-primary)',
                    whiteSpace: 'normal',
                    fontSize: fontSizes.base,
                    lineHeight: 1.4,
                  }}
                >
                  {resource.title}
                </Button>
              ) : (
                <Typography sx={{ minHeight: filter === 'All' ? 56 : 42, px: 1.25, py: 1, fontSize: fontSizes.base, lineHeight: 1.4 }}>
                  {resource.title}
                </Typography>
              )}
            </Paper>
          ))}
        </Box>
      </Box>

      <Box component='section' sx={{ mb: 2 }}>
        <Button
          variant='text'
          fullWidth
          aria-expanded={completedOpen}
          onClick={() => setCompletedOpen((open) => !open)}
          endIcon={<Symbol>{completedOpen ? 'keyboard_arrow_up' : 'keyboard_arrow_down'}</Symbol>}
          sx={{
            minHeight: 44,
            px: 0,
            justifyContent: 'space-between',
            color: 'var(--text-primary)',
            fontSize: fontSizes.xl,
            fontWeight: 700,
          }}
        >
          Completed resources ({COMPLETED_RESOURCES.length})
        </Button>
        {completedOpen && (
          <Paper sx={{ mt: 0.75, overflow: 'hidden', borderRadius: radii.card }}>
            {COMPLETED_RESOURCES.map((resource, index) => (
              <Typography
                key={resource}
                sx={{
                  px: 1.5,
                  py: 1.25,
                  borderBottom: index === COMPLETED_RESOURCES.length - 1 ? 0 : '1px solid var(--border-default)',
                  color: 'var(--text-secondary)',
                }}
              >
                {resource}
              </Typography>
            ))}
          </Paper>
        )}
      </Box>

    </PageContainer>
  );
}
