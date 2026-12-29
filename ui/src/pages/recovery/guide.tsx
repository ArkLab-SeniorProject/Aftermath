import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Box, Button, IconButton, Paper, Typography } from '../../components/base-web';
import { CategoryTag } from '../../components/atoms/category-tag';
import { PageContainer } from '../../components/molecules/page-container';
import { fontSizes, radii } from '../../theme';
import { useGetResourceBySlugQuery } from '../../generated';
import medicalCostsGuide from './fixtures/medical-costs-guide.json';

type GuideContent = {
  category: string;
  description: string[];
  deadlines: {
    applyBy: string;
    appealWithin: string;
    appealDescription: string;
    note: string;
  };
  progressIntro: string;
  checklist: { group: string; items: string[] }[];
  waysToGetHelp: string[];
  sections: {
    title: string;
    paragraphs?: string[];
    steps?: string[];
    callout?: string;
    action?: string;
  }[];
  sources: { label: string; url: string }[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isGuideContent(value: unknown): value is GuideContent {
  if (!isRecord(value) || !isRecord(value.deadlines)) return false;
  const deadlines = value.deadlines;
  const validSections =
    Array.isArray(value.sections) &&
    value.sections.every(
      (section) =>
        isRecord(section) &&
        typeof section.title === 'string' &&
        (section.paragraphs === undefined || isStringArray(section.paragraphs)) &&
        (section.steps === undefined || isStringArray(section.steps)) &&
        (section.callout === undefined || typeof section.callout === 'string') &&
        (section.action === undefined || typeof section.action === 'string')
    );

  return (
    typeof value.category === 'string' &&
    isStringArray(value.description) &&
    typeof deadlines.applyBy === 'string' &&
    typeof deadlines.appealWithin === 'string' &&
    typeof deadlines.appealDescription === 'string' &&
    typeof deadlines.note === 'string' &&
    typeof value.progressIntro === 'string' &&
    Array.isArray(value.checklist) &&
    value.checklist.every(
      (group) =>
        isRecord(group) && typeof group.group === 'string' && isStringArray(group.items)
    ) &&
    isStringArray(value.waysToGetHelp) &&
    validSections &&
    Array.isArray(value.sources) &&
    value.sources.every(
      (source) =>
        isRecord(source) && typeof source.label === 'string' && typeof source.url === 'string'
    )
  );
}

function Symbol({ children, sx }: { children: string; sx?: Record<string, unknown> }) {
  return (
    <Box
      component='span'
      aria-hidden='true'
      className='material-symbols-outlined'
      sx={{ fontSize: '22px', lineHeight: 1, ...sx }}
    >
      {children}
    </Box>
  );
}

function SectionCard({ children }: { children: React.ReactNode }) {
  return (
    <Paper
      sx={{
        mb: 1.5,
        p: 1.75,
        border: '1px solid var(--primary-200)',
        borderRadius: radii.card,
        bgcolor: 'var(--primary-50)',
        boxShadow: '0 2px 8px color-mix(in srgb, var(--neutral-950) 8%, transparent)',
      }}
    >
      {children}
    </Paper>
  );
}

export default function RecoveryGuidePage() {
  const navigate = useNavigate();
  const { guideId } = useParams();
  const [bookmarked, setBookmarked] = useState(false);
  const [progressOpen, setProgressOpen] = useState(true);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [markedComplete, setMarkedComplete] = useState(false);
  const { data, loading, error } = useGetResourceBySlugQuery({
    variables: { slug: guideId ?? '' },
    skip: !guideId,
  });
  const databaseGuide = data?.getResourceBySlug;
  const databaseContent = isGuideContent(databaseGuide?.content) ? databaseGuide.content : null;
  const isFixtureGuide = guideId === medicalCostsGuide.slug;
  const content = databaseContent ?? medicalCostsGuide.content;
  const guideTitle = databaseGuide?.title ?? medicalCostsGuide.title;
  const guideUpdatedAt =
    typeof databaseGuide?.updatedAt === 'string'
      ? databaseGuide.updatedAt
      : medicalCostsGuide.updated_at;
  const checklistCount = content.checklist.reduce((total, group) => total + group.items.length, 0);
  const checkedCount = Object.values(checked).filter(Boolean).length;
  const updatedDate = new Date(guideUpdatedAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });

  if (loading && !isFixtureGuide && !databaseGuide) {
    return (
      <PageContainer>
        <Typography>Loading guide…</Typography>
      </PageContainer>
    );
  }

  if (!databaseContent && !isFixtureGuide) {
    return (
      <PageContainer>
        <Button variant='text' onClick={() => navigate('/recovery')} sx={{ px: 0, mb: 2 }}>
          Back to recovery plan
        </Button>
        <Typography variant='h4' sx={{ mb: 1 }}>Guide not found</Typography>
        <Typography color='text.secondary'>
          {error
            ? 'The guide could not be loaded from the database.'
            : 'No database resource has this guide slug or its content does not match the guide template.'}
        </Typography>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <Box
        aria-hidden='true'
        sx={{
          height: 184,
          mx: -2,
          mt: -3,
          mb: 1.75,
          bgcolor: 'var(--neutral-200)',
          borderRadius: '0 0 22px 22px',
        }}
      />

      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, mb: 1 }}>
        <Typography
          variant='h4'
          sx={{ flex: 1, fontSize: fontSizes.xl, lineHeight: 1.4, fontWeight: 700 }}
        >
          {guideTitle}
        </Typography>
        <IconButton
          aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark guide'}
          onClick={() => setBookmarked((saved) => !saved)}
          sx={{
            mt: -0.5,
            color: 'var(--action-primary-default)',
            bgcolor: 'var(--primary-50)',
          }}
        >
          <Symbol>{bookmarked ? 'bookmark' : 'bookmark_border'}</Symbol>
        </IconButton>
      </Box>
      {!databaseContent && (
        <Typography role='status' sx={{ mb: 1, color: 'var(--text-secondary)', fontSize: fontSizes.xs }}>
          {error
            ? 'Showing the local sample guide because the database request failed.'
            : !loading
              ? 'Showing the local sample guide because this slug has no usable database guide yet.'
              : 'Showing the local sample guide while the database guide loads.'}
        </Typography>
      )}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 0.75, mb: 1.75 }}>
        <CategoryTag category={content.category} />
        <Box
          component='span'
          sx={{
            px: 1,
            py: 0.5,
            borderRadius: radii.pill,
            bgcolor: 'var(--primary-50)',
            color: 'var(--primary-800)',
            fontSize: fontSizes.xs,
          }}
        >
          Last updated: {updatedDate}
        </Box>
      </Box>

      {content.description.map((paragraph) => (
        <Typography key={paragraph} sx={{ mb: 1.5, lineHeight: 1.55 }}>
          {paragraph}
        </Typography>
      ))}

      <SectionCard>
        <Typography sx={{ mb: 1.25, fontSize: fontSizes.lg, fontWeight: 700 }}>
          Important FEMA deadlines
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
            gap: 0.75,
            mb: 1,
          }}
        >
          <Box sx={{ p: 1.5, border: '1px solid var(--primary-300)', borderRadius: radii.control, bgcolor: 'var(--surface-default)' }}>
            <Typography sx={{ mb: 0.25, color: 'var(--primary-700)', fontSize: fontSizes.xs, fontWeight: 700, textTransform: 'uppercase' }}>
              Apply for FEMA help by
            </Typography>
            <Typography sx={{ fontWeight: 600 }}>{content.deadlines.applyBy}</Typography>
          </Box>
          <Box sx={{ p: 1.5, border: '1px solid var(--primary-300)', borderRadius: radii.control, bgcolor: 'var(--surface-default)' }}>
            <Typography sx={{ mb: 0.25, color: 'var(--primary-700)', fontSize: fontSizes.xs, fontWeight: 700, textTransform: 'uppercase' }}>
              Appeal a FEMA decision
            </Typography>
            <Typography sx={{ fontWeight: 600 }}>{content.deadlines.appealWithin}</Typography>
            <Typography sx={{ color: 'var(--text-secondary)', fontSize: fontSizes.xs }}>
              {content.deadlines.appealDescription}
            </Typography>
          </Box>
        </Box>
        <Typography sx={{ color: 'var(--text-secondary)', fontSize: fontSizes.xs, lineHeight: 1.4 }}>
          {content.deadlines.note}
        </Typography>
      </SectionCard>

      <Box
        component='section'
        aria-labelledby='progress-title'
        sx={{
          mb: 1.5,
          p: 0.5,
          border: '3px solid var(--primary-800)',
          borderRadius: '18px',
          bgcolor: 'var(--surface-default)',
        }}
      >
        <Button
          id='progress-title'
          variant='text'
          fullWidth
          aria-expanded={progressOpen}
          onClick={() => setProgressOpen((open) => !open)}
          endIcon={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box
                component='span'
                sx={{
                  px: 1,
                  py: 0.25,
                  borderRadius: radii.pill,
                  bgcolor: 'var(--primary-50)',
                  color: 'var(--primary-800)',
                  fontSize: fontSizes.xs,
                }}
              >
                {checkedCount}/{checklistCount}
              </Box>
              <Symbol>{progressOpen ? 'keyboard_arrow_up' : 'keyboard_arrow_down'}</Symbol>
            </Box>
          }
          sx={{
            minHeight: 44,
            px: 1.25,
            justifyContent: 'space-between',
            borderRadius: '12px 12px 0 0',
            bgcolor: 'var(--primary-800)',
            color: 'var(--text-inverse-primary)',
            fontSize: fontSizes.lg,
            fontWeight: 700,
          }}
        >
          Your progress
        </Button>
        {progressOpen && (
          <Box sx={{ p: 1.25 }}>
            <Typography sx={{ mb: 1, fontSize: fontSizes.base, lineHeight: 1.5 }}>
              {content.progressIntro}
            </Typography>
            <Box
              role='progressbar'
              aria-label='Checklist completion'
              aria-valuenow={checkedCount}
              aria-valuemin={0}
              aria-valuemax={checklistCount}
              sx={{ height: 7, mb: 0.5, borderRadius: radii.pill, bgcolor: 'var(--neutral-200)', overflow: 'hidden' }}
            >
              <Box
                sx={{
                  width: `${(checkedCount / checklistCount) * 100}%`,
                  height: '100%',
                  borderRadius: radii.pill,
                  bgcolor: 'var(--primary-800)',
                }}
              />
            </Box>
            <Typography sx={{ mb: 1.5, fontSize: fontSizes.xs, color: 'var(--text-secondary)' }}>
              {checkedCount} of {checklistCount} items marked done
            </Typography>
            {content.checklist.map((group) => (
              <Box key={group.group} sx={{ mb: 1.25 }}>
                <Typography sx={{ mb: 0.75, fontWeight: 700 }}>{group.group}</Typography>
                <Box sx={{ display: 'grid', gap: 0.75 }}>
                  {group.items.map((entry) => {
                    const [label, hint] = entry.split('|');
                    const id = `${group.group}-${label}`;
                    return (
                      <Box
                        key={id}
                        component='label'
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 1,
                          p: 1,
                          border: '1px solid var(--border-default)',
                          borderRadius: radii.control,
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type='checkbox'
                          checked={!!checked[id]}
                          onChange={(event) =>
                            setChecked((current) => ({ ...current, [id]: event.target.checked }))
                          }
                        />
                        <Box>
                          <Typography sx={{ lineHeight: 1.4 }}>{label}</Typography>
                          {hint && (
                            <Typography sx={{ color: 'var(--text-secondary)', fontSize: fontSizes.xs }}>
                              {hint}
                            </Typography>
                          )}
                        </Box>
                      </Box>
                    );
                  })}
                </Box>
              </Box>
            ))}
          </Box>
        )}
      </Box>

      <SectionCard>
        <Typography sx={{ mb: 1, fontSize: fontSizes.lg, fontWeight: 700 }}>Ways to get help</Typography>
        <Box component='ul' sx={{ m: 0, pl: 2, display: 'grid', gap: 0.75 }}>
          {content.waysToGetHelp.map((item) => (
            <Typography key={item} component='li' sx={{ lineHeight: 1.5, pl: 0.25 }}>
              {item}
            </Typography>
          ))}
        </Box>
      </SectionCard>

      {content.sections.map((section) => (
        <SectionCard key={section.title}>
          <Typography sx={{ mb: 1, fontSize: fontSizes.lg, fontWeight: 700 }}>
            {section.title}
          </Typography>
          {section.paragraphs?.map((paragraph) => (
            <Typography key={paragraph} sx={{ mb: 1, lineHeight: 1.55 }}>
              {paragraph}
            </Typography>
          ))}
          {section.callout && (
            <Box sx={{ mb: 1, p: 1.25, borderRadius: radii.control, bgcolor: 'var(--primary-100)' }}>
              <Typography sx={{ fontWeight: 700 }}>{section.callout}</Typography>
              <Typography sx={{ mt: 0.5, fontSize: fontSizes.xs, color: 'var(--text-secondary)' }}>
                FEMA changes this limit every year.{' '}
                <Box component='a' href='https://www.fema.gov/assistance/individual' target='_blank' rel='noreferrer' sx={{ color: 'var(--text-link)', fontWeight: 700 }}>
                  See the current limits ↗
                </Box>
              </Typography>
            </Box>
          )}
          {section.steps && (
            <Box sx={{ display: 'grid', gap: 0.75 }}>
              {section.steps.map((step, index) => (
                <Box key={step} sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.75 }}>
                  <Box
                    component='span'
                    sx={{
                      width: 22,
                      height: 22,
                      flexShrink: 0,
                      display: 'grid',
                      placeItems: 'center',
                      borderRadius: '50%',
                      bgcolor: 'var(--primary-800)',
                      color: 'var(--text-inverse-primary)',
                      fontSize: fontSizes.xs,
                      fontWeight: 700,
                    }}
                  >
                    {index + 1}
                  </Box>
                  <Typography sx={{ flex: 1, lineHeight: 1.5 }}>{step}</Typography>
                </Box>
              ))}
            </Box>
          )}
          {section.action && (
            <Button
              fullWidth
              onClick={() => navigate('/map')}
              sx={{ mt: 1.25, bgcolor: 'var(--primary-900)' }}
            >
              {section.action}
            </Button>
          )}
        </SectionCard>
      ))}

      <SectionCard>
        <Typography sx={{ mb: 0.75, fontSize: fontSizes.lg, fontWeight: 700 }}>
          Finished reviewing this guide?
        </Typography>
        <Typography sx={{ mb: 1, color: 'var(--primary-700)', fontSize: fontSizes.xs, fontWeight: 700 }}>
          {checkedCount} of {checklistCount} items marked done
        </Typography>
        <Button
          fullWidth
          onClick={() => setMarkedComplete((complete) => !complete)}
          sx={{ bgcolor: 'var(--primary-900)' }}
        >
          {markedComplete ? 'Guide marked complete' : 'Mark guide complete'}
        </Button>
        <Typography sx={{ mt: 0.75, color: 'var(--text-secondary)', fontSize: fontSizes.xs }}>
          Disclaimer: Marking this guide complete doesn’t apply for anything.
        </Typography>
      </SectionCard>

      <Box component='section' sx={{ mt: 2, mb: 3 }}>
        <Typography sx={{ mb: 1, fontSize: fontSizes.lg, fontWeight: 700 }}>Official sources</Typography>
        <Box sx={{ display: 'grid', gap: 0.75 }}>
          {content.sources.map((source) => (
            <Box
              key={source.label}
              component='a'
              href={source.url}
              target='_blank'
              rel='noreferrer'
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 1,
                p: 1.25,
                border: '1px solid var(--primary-300)',
                borderRadius: radii.control,
                color: 'var(--text-link)',
                textDecoration: 'none',
                fontSize: fontSizes.base,
                fontWeight: 600,
              }}
            >
              {source.label}
              <Symbol sx={{ flexShrink: 0 }}>north_east</Symbol>
            </Box>
          ))}
        </Box>
      </Box>
    </PageContainer>
  );
}
