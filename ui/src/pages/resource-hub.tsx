import { useAuth } from '../auth/useAuth';
import { Box, Paper, Typography } from '../components/base-web';
import { PageHeader } from '../components/molecules/page-header';
import { PageContainer } from '../components/molecules/page-container';
import { useSituationRecord } from './profile/data';
import {
  colors,
  categoryColors,
  artworkPatterns,
  fontSizes,
  radii,
} from '../theme';

const START_HERE_RESOURCES = [
  'Applying for help from FEMA',
  'Preparing your papers for FEMA',
  'Understanding your FEMA letter and next steps on appealing',
  "How to know when it's safe to return home",
  'Keeping a record of your damage and costs',
  'Talking to someone through the Disaster Distress Helpline',
];

const RESOURCE_FILTERS = ['All', 'Health', 'Repairs', 'Housing', 'Belongings'] as const;
const CATEGORY_ORDER = ['health', 'repairs', 'housing', 'belongings'] as const;
const RESOURCE_CARDS = Array.from({ length: 5 }, (_, index) => ({
  id: index,
  title: 'Understanding your FEMA letter and next steps on appealing',
}));

function SectionHeading({ children, seeAll = false }: { children: string; seeAll?: boolean }) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        mb: 1,
      }}
    >
      <Typography variant='h6' sx={{ fontSize: fontSizes.xl, lineHeight: 1.3, fontWeight: 700 }}>
        {children}
      </Typography>
      {seeAll && (
        <Typography
          component='span'
          sx={{ fontSize: fontSizes.base, lineHeight: 1.3, textDecoration: 'underline' }}
        >
          See all
        </Typography>
      )}
    </Box>
  );
}

function BookmarkIcon() {
  return (
    <Box
      component='span'
      aria-hidden='true'
      className='material-symbols-outlined'
      sx={{ fontSize: '20px', lineHeight: 1 }}
    >
      bookmark
    </Box>
  );
}

function ResourceArtwork({ variant = 'guide' }: { variant?: 'guide' | 'blue' }) {
  return (
    <Box
      aria-hidden='true'
      sx={{
        height: variant === 'guide' ? 80 : 76,
        backgroundImage: artworkPatterns[variant],
      }}
    />
  );
}

function StartHereCard({ title }: { title: string }) {
  return (
    <Paper
      sx={{
        overflow: 'hidden',
        borderRadius: '12px',
        borderColor: colors.lavenderBorder,
        minWidth: 0,
      }}
    >
      <Box sx={{ position: 'relative' }}>
        <ResourceArtwork />
        <Box sx={{ position: 'absolute', top: '8px', right: '8px', color: colors.tealDark }}>
          <BookmarkIcon />
        </Box>
      </Box>
      <Box sx={{ px: 1, py: 0.75, overflow: 'hidden' }}>
        <Typography
          component='div'
          sx={{
            overflow: 'hidden',
            fontSize: fontSizes.base,
            lineHeight: '18px',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
          }}
        >
          {title}
        </Typography>
      </Box>
    </Paper>
  );
}

function BookmarkCard({
  title,
  category,
}: {
  title: string;
  category: string;
}) {
  return (
    <Paper
      sx={{
        overflow: 'hidden',
        borderRadius: '12px',
        minWidth: 220,
        maxWidth: 220,
      }}
    >
      <Box sx={{ position: 'relative' }}>
        <ResourceArtwork variant='blue' />
        <Typography
          component='span'
          sx={{
            position: 'absolute',
            top: '8px',
            left: '8px',
            px: 1,
            py: 0.375,
            bgcolor: colors.blue,
            color: colors.white,
            borderRadius: radii.pill,
            fontSize: fontSizes.xs,
            lineHeight: 1.2,
          }}
        >
          {category}
        </Typography>
        <Box sx={{ position: 'absolute', top: '8px', right: '8px', color: colors.tealDark }}>
          <BookmarkIcon />
        </Box>
      </Box>
      <Typography sx={{ px: 1, py: 1, fontSize: fontSizes.base, lineHeight: 1.3 }}>
        {title}
      </Typography>
    </Paper>
  );
}

function FeaturedResourceCard() {
  return (
    <Paper
      sx={{
        overflow: 'hidden',
        borderRadius: '12px',
        minWidth: 160,
        maxWidth: 160,
      }}
    >
      <Box sx={{ position: 'relative' }}>
        <ResourceArtwork variant='blue' />
        <Typography
          component='span'
          sx={{
            position: 'absolute',
            top: '8px',
            left: '8px',
            px: 1,
            py: 0.375,
            bgcolor: colors.blue,
            color: colors.white,
            borderRadius: radii.pill,
            fontSize: fontSizes.xs,
            lineHeight: 1.2,
          }}
        >
          Repairs
        </Typography>
        <Box sx={{ position: 'absolute', top: '8px', right: '8px', color: colors.tealDark }}>
          <BookmarkIcon />
        </Box>
      </Box>
      <Box sx={{ px: 1, py: 0.75, overflow: 'hidden' }}>
        <Typography
          component='div'
          sx={{
            overflow: 'hidden',
            fontSize: fontSizes.base,
            lineHeight: '18px',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
          }}
        >
          Understanding your FEMA letter and next steps on appealing
        </Typography>
      </Box>
    </Paper>
  );
}

export default function ResourceHub() {
  const { user } = useAuth();
  const { situation } = useSituationRecord();

  const locationLabel = (() => {
    const loc = situation?.location;
    if (!loc) return null;
    const parts: string[] = [];
    if (loc.city) parts.push(loc.city);
    if (loc.stateCode) parts.push(loc.stateCode);
    else if (loc.state) parts.push(loc.state);
    const cityState = parts.join(', ');
    if (cityState && loc.zip) return `${cityState} ${loc.zip}`;
    if (loc.zip) return loc.zip;
    if (cityState) return cityState;
    return null;
  })();

  return (
    <PageContainer showSignInBanner={false}>
      <PageHeader title='Resource hub' />
      <Box sx={{ mt: -2, mb: 2.5, display: 'flex', alignItems: 'center', gap: 0.5 }}>
        <Typography sx={{ fontSize: fontSizes.base, color: colors.mediumGray }}>
          {locationLabel ?? 'Set your location'}
        </Typography>
        <Box
          component='span'
          aria-hidden='true'
          className='material-symbols-outlined'
          sx={{ fontSize: fontSizes.lg, color: colors.mediumGray, lineHeight: 1 }}
        >
          edit
        </Box>
      </Box>

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          mx: -2,
          px: 2,
          py: 1.5,
          bgcolor: colors.alertBg,
          color: colors.black,
        }}
      >
        <Box
          aria-hidden='true'
          className='material-symbols-outlined'
          sx={{
            width: 40,
            height: 40,
            flexShrink: 0,
            display: 'grid',
            placeItems: 'center',
            borderRadius: '6px',
            bgcolor: colors.alertIconBg,
            color: colors.alertIconText,
            fontSize: '24px',
            fontWeight: 600,
          }}
        >
          warning
        </Box>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography sx={{ fontSize: fontSizes.md, lineHeight: 1.3, fontWeight: 700 }}>
            Major Disaster Declaration
          </Typography>
          <Typography sx={{ fontSize: fontSizes.base, lineHeight: 1.4 }}>
            You can apply for help from FEMA.
          </Typography>
          <Typography sx={{ fontSize: fontSizes.xs, lineHeight: 1.4, color: colors.mediumGray }}>
            DR-XXXX-XX · Declared September XX, 2026
          </Typography>
          <Typography sx={{ fontSize: fontSizes.xs, lineHeight: 1.4, color: colors.mediumGray }}>
            Apply by: November XX, 2026
          </Typography>
        </Box>
        <Box
          aria-hidden='true'
          sx={{
            width: 12,
            height: 12,
            flexShrink: 0,
            borderTop: `2px solid ${colors.black}`,
            borderLeft: `2px solid ${colors.black}`,
            transform: 'rotate(135deg)',
            mt: 0.75,
          }}
        />
      </Box>

      <Box
        sx={{
          mx: -1,
          mt: 2.5,
          px: 1.5,
          pt: 1.5,
          pb: 2,
          border: `1px solid ${colors.sectionBorder}`,
          borderRadius: '20px',
          bgcolor: colors.sectionBg,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            p: 0.5,
            mb: 2,
            bgcolor: colors.teal,
            borderRadius: radii.pill,
          }}
        >
          <Box
            sx={{
              flex: 1,
              py: 0.75,
              borderRadius: radii.pill,
              bgcolor: colors.white,
              textAlign: 'center',
              fontSize: fontSizes.base,
              fontWeight: 500,
              lineHeight: 1.3,
            }}
          >
            Recovery
          </Box>
          <Box
            sx={{
              flex: 1,
              py: 0.75,
              color: colors.white,
              textAlign: 'center',
              fontSize: fontSizes.base,
              fontWeight: 500,
              lineHeight: 1.3,
            }}
          >
            Preparedness
          </Box>
        </Box>

        {user && (
          <Paper
            sx={{
              mb: 2,
              p: 1.5,
              border: `2px solid ${colors.tealAccent}`,
              borderRadius: '12px',
            }}
          >
            <Box
              sx={{
                mx: -1.5,
                mt: -1.5,
                mb: 1,
                px: 1.5,
                py: 1,
                bgcolor: colors.tealAccent,
                color: colors.white,
                borderRadius: '9px 9px 0 0',
                fontSize: fontSizes.lg,
                lineHeight: 1.3,
                fontWeight: 600,
              }}
            >
              Continue where you left off
            </Box>
            <Typography
              component='span'
              sx={{
                display: 'inline-block',
                mb: 0.75,
                px: 1,
                py: 0.375,
                bgcolor: colors.purple,
                color: colors.white,
                borderRadius: radii.pill,
                fontSize: fontSizes.xs,
                lineHeight: 1.2,
              }}
            >
              Start here
            </Typography>
            <Typography sx={{ fontSize: fontSizes.base, lineHeight: 1.4, mb: 0.75 }}>
              Understanding your FEMA letter and next steps on appealing
            </Typography>
            <Box
              aria-hidden='true'
              sx={{
                height: 6,
                mb: 0.5,
                borderRadius: radii.pill,
                bgcolor: colors.progressTrack,
              }}
            />
            <Typography sx={{ fontSize: fontSizes.xs, lineHeight: 1.3, mb: 1 }}>
              2 of 6 items marked done
            </Typography>
            <Box
              sx={{
                py: 0.75,
                borderRadius: radii.pill,
                bgcolor: colors.teal,
                color: colors.white,
                textAlign: 'center',
                fontSize: fontSizes.base,
                fontWeight: 500,
                lineHeight: 1.3,
              }}
            >
              Continue
            </Box>
          </Paper>
        )}

        <Box sx={{ mb: 2 }}>
          <SectionHeading seeAll>Bookmarks</SectionHeading>
          {user ? (
            <Box sx={{ display: 'flex', gap: 1, overflowX: 'auto', pb: 0.5 }}>
              <BookmarkCard title='Paying for repairs to your home' category='Repairs' />
              <BookmarkCard title='Finding a place to stay' category='Housing' />
            </Box>
          ) : (
            <Typography sx={{ fontSize: fontSizes.base, lineHeight: 1.4, color: colors.dimGray }}>
              You haven&rsquo;t bookmarked any guides yet. Select the bookmark on a guide to keep it
              here.
            </Typography>
          )}
        </Box>

        <Box sx={{ mb: 2 }}>
          <SectionHeading>Start here</SectionHeading>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 1,
            }}
          >
            {START_HERE_RESOURCES.map((title) => (
              <StartHereCard key={title} title={title} />
            ))}
          </Box>
        </Box>

        <Box>
          <SectionHeading seeAll>Resources for you</SectionHeading>
          <Box sx={{ display: 'flex', gap: 0.75, overflowX: 'auto', mb: 1.25, pb: 0.25 }}>
            {RESOURCE_FILTERS.map((filter, index) => {
              const catKey = CATEGORY_ORDER[index - 1];
              const cat = catKey ? categoryColors[catKey] : undefined;
              return (
                <Box
                  key={filter}
                  sx={{
                    flexShrink: 0,
                    px: 1.5,
                    py: 0.75,
                    borderRadius: radii.pill,
                    bgcolor: index === 0 ? colors.tealAccent : cat!.bg,
                    color: index === 0 ? colors.white : cat!.text,
                    fontSize: fontSizes.base,
                    lineHeight: 1.2,
                  }}
                >
                  {filter}
                </Box>
              );
            })}
          </Box>
          <Box sx={{ display: 'flex', gap: 1, overflowX: 'auto', pb: 0.5 }}>
            {RESOURCE_CARDS.map((card) => (
              <FeaturedResourceCard key={card.id} />
            ))}
          </Box>
        </Box>
      </Box>
    </PageContainer>
  );
}
