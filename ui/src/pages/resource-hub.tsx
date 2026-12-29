import { useEffect, useState } from 'react';
import { useAuth } from '../auth/useAuth';
import { Box, Button, IconButton, Paper, Typography } from '../components/base-web';
import { PageContainer } from '../components/molecules/page-container';
import {
  GeocodeZipDocument,
  type GeocodeZipQuery,
  type GeocodeZipQueryVariables,
} from '../generated';
import { apolloClient } from '../lib/apollo-client';
import { fontSizes, radii } from '../theme';
import { useSituationRecord } from './profile/data';

type DashboardState = 'new' | 'active' | 'multiple';
type DeclarationStatus = 'active' | 'closed' | 'none';

interface DeclarationSummary {
  status: DeclarationStatus;
  declarationCode?: string;
  declaredDate?: string;
  deadline?: string;
}

interface OpenFemaResponse {
  DisasterDeclarationsSummaries?: Array<{
    disasterNumber: number;
    femaDeclarationString?: string;
    declarationDate: string;
    lastIAFilingDate?: string | null;
    fipsCountyCode?: string;
  }>;
}

interface DashboardLocation {
  zip?: string | null;
  city?: string | null;
  stateCode?: string | null;
  state?: string | null;
  stateFips?: string | null;
  countyFips?: string | null;
}

const GUIDES = {
  fema: { title: 'Understanding your FEMA letter', category: 'Start here' },
  repairs: { title: 'Paying for repairs to your home', category: 'Repairs' },
  housing: { title: 'Finding a place to stay', category: 'Housing' },
  generator: { title: 'Using a generator safely', category: 'Utilities' },
  apply: { title: 'Applying for help from FEMA', category: 'Start here' },
};

const PREVIEW_OPTIONS: { state: DashboardState; label: string }[] = [
  { state: 'new', label: 'New user' },
  { state: 'active', label: 'One active guide' },
  { state: 'multiple', label: 'Multiple guides' },
];

const BOOKMARKS = ['fema', 'repairs', 'generator'];

function formatDate(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function useResolvedLocation(sourceLocation: DashboardLocation | null | undefined) {
  const [location, setLocation] = useState<DashboardLocation | null>(sourceLocation ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLocation(sourceLocation ?? null);
    setError('');
    if (
      !sourceLocation?.zip ||
      (sourceLocation.city &&
        (sourceLocation.stateCode || sourceLocation.state) &&
        sourceLocation.stateFips &&
        sourceLocation.countyFips)
    ) {
      setLoading(false);
      return () => {
        cancelled = true;
      };
    }

    setLoading(true);
    void apolloClient
      .query<GeocodeZipQuery, GeocodeZipQueryVariables>({
        query: GeocodeZipDocument,
        variables: { zip: sourceLocation.zip },
        fetchPolicy: 'network-only',
      })
      .then(({ data }) => {
        const geocoded = data?.geocodeZip;
        if (!geocoded) throw new Error('No location details were returned for this ZIP code.');
        if (!cancelled) {
          setLocation({
            ...sourceLocation,
            city: sourceLocation.city ?? geocoded.city,
            stateCode: sourceLocation.stateCode ?? geocoded.stateCode,
            state: sourceLocation.state ?? undefined,
            stateFips: sourceLocation.stateFips ?? geocoded.stateFips,
            countyFips: sourceLocation.countyFips ?? geocoded.countyFips,
          });
        }
      })
      .catch((lookupError: unknown) => {
        if (!cancelled) {
          setError(
            lookupError instanceof Error
              ? lookupError.message
              : 'Unable to look up location details.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    sourceLocation?.zip,
    sourceLocation?.city,
    sourceLocation?.stateCode,
    sourceLocation?.state,
    sourceLocation?.stateFips,
    sourceLocation?.countyFips,
  ]);

  return { location, loading, error };
}

function useMajorDisasterDeclaration(
  location: DashboardLocation | null,
  preferredDisaster: string | null | undefined,
  locationLoading: boolean,
  locationError: string
) {
  const [declaration, setDeclaration] = useState<DeclarationSummary | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadDeclaration = async () => {
      setDeclaration(null);
      setError('');
      if (locationLoading) {
        setLoading(true);
        return;
      }
      if (!location?.zip && (!location?.stateFips || !location?.countyFips)) {
        setLoading(false);
        return;
      }
      if (!location?.stateFips || !location.countyFips) {
        setLoading(!locationError && !!location?.zip);
        if (locationError) setError(locationError);
        return;
      }

      setLoading(true);
      try {
        const stateFips = location.stateFips;
        const countyFips = location.countyFips;

        const filter = [
          `fipsStateCode eq '${stateFips}'`,
          `(fipsCountyCode eq '${countyFips}' or fipsCountyCode eq '000')`,
          "declarationType eq 'DR'",
          '(iaProgramDeclared eq true or ihProgramDeclared eq true)',
        ].join(' and ');
        const params = new URLSearchParams({
          $filter: filter,
          $select:
            'disasterNumber,femaDeclarationString,declarationDate,lastIAFilingDate,fipsCountyCode',
          $orderby: 'declarationDate desc',
          $top: '100',
        });
        const response = await fetch(
          `https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries?${params.toString()}`,
          { signal: AbortSignal.timeout(10000) }
        );
        if (!response.ok) throw new Error(`FEMA lookup failed (${response.status}).`);
        const result = (await response.json()) as OpenFemaResponse;
        const rows = result.DisasterDeclarationsSummaries ?? [];
        const mostRecent =
          (preferredDisaster
            ? rows.find((row) => row.femaDeclarationString === preferredDisaster)
            : undefined) ??
          rows.find((row) => row.fipsCountyCode === countyFips) ??
          rows[0];
        if (!mostRecent) {
          if (!cancelled) setDeclaration({ status: 'none' });
          return;
        }

        const deadlinePassed =
          !!mostRecent.lastIAFilingDate &&
          mostRecent.lastIAFilingDate.slice(0, 10) < new Date().toISOString().slice(0, 10);
        if (!cancelled) {
          setDeclaration({
            status: deadlinePassed ? 'closed' : 'active',
            declarationCode:
              mostRecent.femaDeclarationString ?? `DR-${mostRecent.disasterNumber}`,
            declaredDate: mostRecent.declarationDate,
            deadline: mostRecent.lastIAFilingDate ?? undefined,
          });
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error ? loadError.message : 'Unable to load FEMA information.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadDeclaration();
    return () => {
      cancelled = true;
    };
  }, [
    location?.zip,
    location?.stateFips,
    location?.countyFips,
    preferredDisaster,
    locationLoading,
    locationError,
  ]);

  return {
    declaration,
    error,
    loading,
    hasLocation: !!location?.zip || !!(location?.stateFips && location.countyFips),
  };
}

function SectionHeading({
  children,
  action,
}: {
  children: string;
  action?: string;
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        mb: 1.25,
      }}
    >
      <Typography sx={{ fontSize: fontSizes.xl, lineHeight: 1.3, fontWeight: 700 }}>
        {children}
      </Typography>
      {action && (
        <Typography sx={{ fontSize: fontSizes.base, textDecoration: 'underline' }}>
          {action}
        </Typography>
      )}
    </Box>
  );
}

function Symbol({ children, sx }: { children: string; sx?: Record<string, unknown> }) {
  return (
    <Box
      component='span'
      aria-hidden='true'
      className='material-symbols-outlined'
      sx={{ fontSize: '24px', lineHeight: 1, ...sx }}
    >
      {children}
    </Box>
  );
}

function DeclarationBanner({
  declaration,
  error,
  loading,
  hasLocation,
}: ReturnType<typeof useMajorDisasterDeclaration>) {
  const [expanded, setExpanded] = useState(true);
  const variant = !hasLocation
    ? {
        title: 'Set your location for FEMA updates',
        description: 'Add your location to check for declarations and application deadlines.',
        bg: 'var(--status-neutral-bg)',
        iconBg: 'var(--neutral-400)',
        iconColor: 'var(--status-neutral-text)',
        icon: 'info',
      }
    : error
      ? {
          title: 'Unable to check FEMA declarations',
          description: error,
          bg: 'var(--status-neutral-bg)',
          iconBg: 'var(--neutral-400)',
          iconColor: 'var(--status-neutral-text)',
          icon: 'info',
        }
      : loading
        ? {
            title: 'Checking FEMA declarations',
            description: 'Checking for assistance in your area…',
            bg: 'var(--status-neutral-bg)',
            iconBg: 'var(--neutral-400)',
            iconColor: 'var(--status-neutral-text)',
            icon: 'info',
          }
    : declaration?.status === 'closed'
      ? {
          title: 'FEMA applications have closed',
          description: 'The deadline to apply for help from FEMA for this disaster has passed.',
          bg: 'var(--status-warning-bg)',
          iconBg: 'var(--yellow-300)',
          iconColor: 'var(--status-warning-text)',
          icon: 'info',
        }
      : declaration?.status === 'none'
        ? {
            title: 'No federal disaster declaration',
            description:
              'FEMA has not declared an active disaster in your area, but resources are still available to support you.',
            bg: 'var(--status-neutral-bg)',
            iconBg: 'var(--neutral-400)',
            iconColor: 'var(--status-neutral-text)',
            icon: 'info',
          }
        : {
            title: 'Major Disaster Declaration',
            description: 'You can apply for help from FEMA.',
            bg: 'var(--status-alert-bg)',
            iconBg: 'var(--red-300)',
            iconColor: 'var(--status-alert-text)',
            icon: 'warning',
          };

  return (
    <Box
      component='section'
      aria-label='FEMA disaster declaration'
      sx={{
        mx: -2,
        px: 2,
        py: 1.75,
        bgcolor: variant.bg,
        display: 'flex',
        alignItems: 'flex-start',
        gap: 1.5,
      }}
    >
      <Box
        sx={{
          width: 48,
          height: 48,
          flexShrink: 0,
          display: 'grid',
          placeItems: 'center',
          borderRadius: '6px',
          bgcolor: variant.iconBg,
          color: variant.iconColor,
        }}
      >
        <Symbol sx={{ fontSize: '32px' }}>{variant.icon}</Symbol>
      </Box>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography sx={{ fontSize: fontSizes.md, lineHeight: 1.4, fontWeight: 700 }}>
          {variant.title}
        </Typography>
        {expanded && (
          <>
            <Typography
              role={error ? 'alert' : 'status'}
              sx={{ mt: 0.25, color: 'var(--text-secondary)', lineHeight: 1.4 }}
            >
              {variant.description}
            </Typography>
            {declaration?.status !== 'none' && declaration?.declarationCode && (
              <>
                <Typography
                  sx={{ mt: 0.5, fontSize: fontSizes.xs, lineHeight: 1.4, color: 'var(--text-tertiary)' }}
                >
                  {declaration.declarationCode}
                  {declaration.status === 'closed' && declaration.deadline
                    ? ` · Closed ${formatDate(declaration.deadline)}`
                    : declaration.declaredDate
                      ? ` · Declared ${formatDate(declaration.declaredDate)}`
                      : ''}
                </Typography>
                {declaration.status === 'active' && declaration.deadline && (
                  <Typography
                    sx={{ fontSize: fontSizes.xs, lineHeight: 1.4, color: 'var(--text-tertiary)' }}
                  >
                    Apply by: {formatDate(declaration.deadline)}
                  </Typography>
                )}
              </>
            )}
          </>
        )}
      </Box>
      <IconButton
        aria-label={expanded ? 'Collapse FEMA declaration details' : 'Expand FEMA declaration details'}
        aria-expanded={expanded}
        onClick={() => setExpanded((open) => !open)}
        sx={{ mt: -0.5, p: 0.5, color: 'var(--text-primary)' }}
      >
        <Symbol sx={{ fontSize: '28px' }}>{expanded ? 'keyboard_arrow_up' : 'keyboard_arrow_down'}</Symbol>
      </IconButton>
    </Box>
  );
}

function CategoryBadge({ children }: { children: string }) {
  const isStart = children === 'Start here';
  const categoryVars: Record<string, [string, string]> = {
    Repairs: ['var(--tag-repairs-fill)', 'var(--tag-repairs-on-fill)'],
    Housing: ['var(--tag-housing-fill)', 'var(--tag-housing-on-fill)'],
    Utilities: ['var(--tag-utilities-fill)', 'var(--tag-utilities-on-fill)'],
  };
  const [background, color] = isStart
    ? ['var(--tag-start-here-fill)', 'var(--tag-start-here-on-fill)']
    : (categoryVars[children] ?? ['var(--tag-default-fill)', 'var(--tag-default-on-fill)']);
  return (
    <Box
      component='span'
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.5,
        px: 1,
        py: 0.375,
        borderRadius: radii.pill,
        bgcolor: background,
        color,
        fontSize: fontSizes.xs,
        lineHeight: 1.2,
      }}
    >
      {isStart && <Symbol sx={{ fontSize: '13px' }}>flag</Symbol>}
      {children}
    </Box>
  );
}

function GuideArtwork({ large = false, square = false }: { large?: boolean; square?: boolean }) {
  return (
    <Box
      aria-hidden='true'
      sx={{
        width: '100%',
        height: square ? 'auto' : large ? 170 : 108,
        aspectRatio: square ? '1 / 1' : undefined,
        bgcolor: 'var(--neutral-200)',
      }}
    >
    </Box>
  );
}

function BookmarkMark({ saved = true }: { saved?: boolean }) {
  return (
    <Box
      aria-hidden='true'
      sx={{
        width: 36,
        height: 36,
        display: 'grid',
        placeItems: 'center',
        borderRadius: '50%',
        color: 'var(--action-primary-default)',
        bgcolor: 'var(--surface-default)',
        boxShadow: '0 1px 5px #0000001a',
      }}
    >
      <Symbol sx={{ fontSize: '20px' }}>{saved ? 'bookmark' : 'bookmark_border'}</Symbol>
    </Box>
  );
}

function GuideCard({
  title,
  category,
  saved,
  featured = false,
  progress,
}: {
  title: string;
  category: string;
  saved: boolean;
  featured?: boolean;
  progress?: { label: string; done: number; total: number };
}) {
  return (
    <Paper
      sx={{
        width: featured ? '100%' : 220,
        minWidth: featured ? 0 : 220,
        flexShrink: featured ? 1 : 0,
        overflow: 'hidden',
        borderRadius: radii.card,
        borderColor: 'var(--border-default)',
      }}
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr)',
          gridTemplateRows: 'minmax(0, 1fr)',
        }}
      >
        <Box sx={{ gridColumn: '1', gridRow: '1' }}>
          <GuideArtwork large={featured} />
        </Box>
        <Box
          sx={{
            gridColumn: '1',
            gridRow: '1',
            zIndex: 1,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            p: 1,
          }}
        >
          <CategoryBadge>{category}</CategoryBadge>
          <BookmarkMark saved={saved} />
        </Box>
      </Box>
      {featured ? (
        <Box sx={{ p: 1.75 }}>
          <Typography
            sx={{
              mb: 0.75,
              fontSize: fontSizes.xs,
              lineHeight: 1.3,
              color: 'var(--text-tertiary)',
              textTransform: 'uppercase',
            }}
          >
            {progress?.label ?? 'Your next step'}
          </Typography>
          <Typography sx={{ mb: 1.25, fontSize: fontSizes.xl, lineHeight: 1.3, fontWeight: 600 }}>
            {title}
          </Typography>
          {progress && (
            <>
              <Box
                role='progressbar'
                aria-label='Guide checklist progress'
                aria-valuenow={progress.done}
                aria-valuemin={0}
                aria-valuemax={progress.total}
                sx={{
                  height: 6,
                  mb: 0.5,
                  overflow: 'hidden',
                  borderRadius: radii.pill,
                  bgcolor: 'var(--neutral-200)',
                }}
              >
                <Box
                  sx={{
                    width: `${(progress.done / progress.total) * 100}%`,
                    height: '100%',
                    borderRadius: radii.pill,
                    bgcolor: 'var(--action-primary-default)',
                  }}
                />
              </Box>
              <Typography sx={{ mb: 1, fontSize: fontSizes.xs, color: 'var(--text-tertiary)' }}>
                {progress.done} of {progress.total} checklist items done
              </Typography>
            </>
          )}
          <Box
            sx={{
              width: '100%',
              minHeight: 48,
              display: 'grid',
              placeItems: 'center',
              borderRadius: radii.pill,
              bgcolor: 'var(--primary-100)',
              color: 'var(--primary-900)',
              fontSize: fontSizes.base,
              fontWeight: 500,
            }}
          >
            {progress ? 'Continue guide' : 'Start guide'}
          </Box>
        </Box>
      ) : (
        <Box sx={{ px: 1.5, py: 1.25 }}>
          {progress && (
            <Box
              role='progressbar'
              aria-label={`${title} checklist progress`}
              aria-valuenow={progress.done}
              aria-valuemin={0}
              aria-valuemax={progress.total}
              sx={{
                height: 4,
                mb: 0.75,
                overflow: 'hidden',
                borderRadius: radii.pill,
                bgcolor: 'var(--neutral-200)',
              }}
            >
              <Box
                sx={{
                  width: `${(progress.done / progress.total) * 100}%`,
                  height: '100%',
                  bgcolor: 'var(--action-primary-default)',
                }}
              />
            </Box>
          )}
          <Typography
            sx={{
              fontSize: fontSizes.base,
              lineHeight: 1.3,
              fontWeight: 500,
            }}
          >
            {title}
          </Typography>
        </Box>
      )}
    </Paper>
  );
}

export default function ResourceHub() {
  const { user } = useAuth();
  const { situation } = useSituationRecord();
  const resolvedLocation = useResolvedLocation(situation?.location);
  const fema = useMajorDisasterDeclaration(
    resolvedLocation.location,
    situation?.disaster,
    resolvedLocation.loading,
    resolvedLocation.error
  );
  const [dashboardState, setDashboardState] = useState<DashboardState>('new');
  const displayName = user?.firstName?.trim() || user?.email?.split('@')[0] || 'friend';
  const location = resolvedLocation.location;
  const cityState = [location?.city, location?.stateCode ?? location?.state]
    .filter(Boolean)
    .join(', ');
  const locationLabel = [cityState, location?.zip].filter(Boolean).join(' ');
  const hasActiveGuide = dashboardState !== 'new';
  const primaryGuide = hasActiveGuide ? GUIDES.repairs : GUIDES.fema;
  const nextGuides =
    dashboardState === 'new'
      ? [GUIDES.repairs, GUIDES.apply, GUIDES.housing]
      : dashboardState === 'active'
        ? [GUIDES.fema, GUIDES.apply, GUIDES.housing]
        : [GUIDES.fema, GUIDES.apply, GUIDES.housing];
  const bookmarkGuides = [
    { key: 'fema', ...GUIDES.fema },
    { key: 'repairs', ...GUIDES.repairs },
    { key: 'generator', ...GUIDES.generator },
    { key: 'housing', ...GUIDES.housing },
  ];

  return (
    <PageContainer>
      <Box sx={{ mb: 2 }}>
        <Typography sx={{ mb: 0.5, fontSize: fontSizes.sm }}>
          Hello, {displayName}
        </Typography>
        <Typography variant='h4' sx={{ mb: 0.25, fontSize: fontSizes['2xl'], lineHeight: 1.25 }}>
          Resource hub
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: 'var(--text-tertiary)' }}>
          <Typography sx={{ fontSize: fontSizes.base }}>
            {locationLabel || 'Set your location'}
          </Typography>
          <Symbol sx={{ fontSize: '16px' }}>edit</Symbol>
        </Box>
      </Box>

      <Box
        component='fieldset'
        sx={{
          m: 0,
          mb: 2,
          p: 0,
          border: 0,
          minWidth: 0,
        }}
      >
        <Typography component='legend' sx={{ mb: 0.75, fontSize: fontSizes.xs, color: 'var(--text-tertiary)' }}>
          Preview dashboard state
        </Typography>
        <Box sx={{ display: 'flex', gap: 0.75, overflowX: 'auto', pb: 0.25 }}>
          {PREVIEW_OPTIONS.map(({ state, label }) => (
            <Button
              key={state}
              variant={dashboardState === state ? 'contained' : 'outlined'}
              aria-pressed={dashboardState === state}
              onClick={() => setDashboardState(state)}
              sx={{ flexShrink: 0, minHeight: 36, px: 1.5, fontSize: fontSizes.xs }}
            >
              {label}
            </Button>
          ))}
        </Box>
      </Box>

      <Box
        sx={{
          display: 'flex',
          mb: 2,
          p: 0.5,
          border: '1px solid var(--border-default)',
          borderRadius: radii.pill,
        }}
      >
        {[
          { label: 'Recovery', selected: true },
          { label: 'Preparedness', selected: false },
        ].map((tab) => (
          <Box
            key={tab.label}
            aria-current={tab.selected ? 'page' : undefined}
            sx={{
              flex: 1,
              minHeight: 38,
              display: 'grid',
              placeItems: 'center',
              borderRadius: radii.pill,
              bgcolor: tab.selected ? 'var(--action-primary-default)' : 'transparent',
              color: tab.selected ? 'var(--action-primary-on)' : 'var(--text-primary)',
              fontSize: fontSizes.base,
              fontWeight: 500,
            }}
          >
            {tab.label}
          </Box>
        ))}
      </Box>

      <DeclarationBanner {...fema} />

      <Box component='section' sx={{ mt: 2.5 }}>
        <SectionHeading>Your plan</SectionHeading>
        <GuideCard
          featured
          title={primaryGuide.title}
          category={primaryGuide.category}
          saved={BOOKMARKS.includes(hasActiveGuide ? 'repairs' : 'fema')}
          progress={
            hasActiveGuide
              ? { label: 'Continue where you left off', done: 2, total: 5 }
              : undefined
          }
        />
      </Box>

      <Box component='section' sx={{ mt: 2 }}>
        <SectionHeading action='See all'>
          Up next
        </SectionHeading>
        <Box sx={{ display: 'flex', gap: 1, overflowX: 'auto', pb: 1 }}>
          {nextGuides.map((guide, index) => {
            return (
              <GuideCard
                key={`${guide.title}-${index}`}
                title={guide.title}
                category={guide.category}
                saved={BOOKMARKS.includes(
                  guide.title === GUIDES.fema.title
                    ? 'fema'
                    : guide.title === GUIDES.repairs.title
                      ? 'repairs'
                      : 'housing'
                )}
                progress={
                  dashboardState === 'multiple' && index < 2
                    ? { label: 'In progress', done: index === 0 ? 1 : 3, total: 5 }
                    : undefined
                }
              />
            );
          })}
        </Box>
      </Box>

      <Box component='section' sx={{ mt: 1.25 }}>
        <SectionHeading>Need help right now?</SectionHeading>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 1 }}>
          {[
            { label: 'Shelter', icon: 'home', color: 'var(--primary-600)', bg: 'var(--primary-100)' },
            { label: 'Hospital', icon: 'medical_services', color: 'var(--status-alert-default)', bg: 'var(--status-alert-bg)' },
            { label: 'Pharmacy', icon: 'medication', color: 'var(--category-health-strong)', bg: 'var(--category-health-light)' },
            { label: 'More', icon: 'more_horiz', color: 'var(--text-secondary)', bg: 'var(--neutral-100)' },
          ].map((item) => (
            <Box
              key={item.label}
              sx={{
                minWidth: 0,
                minHeight: 88,
                display: 'flex',
                flexDirection: 'column',
                gap: 0.75,
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--text-primary)',
              }}
            >
              <Box
                sx={{
                  width: 54,
                  height: 54,
                  display: 'grid',
                  placeItems: 'center',
                  border: `2px solid ${item.color}`,
                  borderRadius: '50%',
                  bgcolor: item.bg,
                  color: item.color,
                }}
              >
                <Symbol sx={{ fontSize: '28px' }}>{item.icon}</Symbol>
              </Box>
              <Typography sx={{ fontSize: fontSizes.sm }}>{item.label}</Typography>
            </Box>
          ))}
        </Box>
      </Box>

      <Box component='section' sx={{ mt: 2 }}>
        <SectionHeading action='See all'>
          Bookmarks
        </SectionHeading>
        <Paper sx={{ overflow: 'hidden', borderRadius: radii.card }}>
          {bookmarkGuides
            .filter(({ key }) => BOOKMARKS.includes(key))
            .map(({ key, title, category }, index, all) => (
              <Box
                key={key}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.25,
                  p: 1.25,
                  borderBottom: index === all.length - 1 ? 0 : '1px solid var(--border-default)',
                }}
              >
                <Box sx={{ width: 56, flexShrink: 0, overflow: 'hidden', borderRadius: '10px' }}>
                  <GuideArtwork square />
                </Box>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <CategoryBadge>{category}</CategoryBadge>
                  <Typography sx={{ mt: 0.5, fontSize: fontSizes.md, lineHeight: 1.3, fontWeight: 500 }}>
                    {title}
                  </Typography>
                </Box>
                <Box
                  aria-hidden='true'
                  sx={{
                    width: 32,
                    height: 32,
                    flexShrink: 0,
                    display: 'grid',
                    placeItems: 'center',
                    color: 'var(--action-primary-default)',
                  }}
                >
                  <Symbol sx={{ fontSize: '20px' }}>bookmark</Symbol>
                </Box>
              </Box>
            ))}
        </Paper>
      </Box>
    </PageContainer>
  );
}
