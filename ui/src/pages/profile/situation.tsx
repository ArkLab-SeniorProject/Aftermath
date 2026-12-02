import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth';
import { Alert, Box, Button, CircularProgress, Paper, Typography } from '../../components/base-web';
import {
  GeocodeZipDocument,
  type GeocodeZipQuery,
  type GeocodeZipQueryVariables,
  GetDisastersForLocationDocument,
  type GetDisastersForLocationQuery,
  type GetDisastersForLocationQueryVariables,
} from '../../generated';
import { apolloClient } from '../../lib/apollo-client';
import {
  helpDetailOptions,
  helpTypeOptions,
  homeOptions,
  householdOptions,
  insuranceOptions,
  timelineOptions,
  useSituationRecord,
} from './data';
import { ProfilePageShell, SectionCard } from '../../components/profile';

function optionLabel(
  value: string | null | undefined,
  options: readonly { value: string; label: string }[]
) {
  if (!value) return 'Not provided';
  return options.find((option) => option.value === value)?.label ?? value;
}

function listLabels(
  values: readonly string[] | null | undefined,
  options: readonly { value: string; label: string }[]
) {
  if (!values?.length) return 'Not provided';
  return values.map((value) => optionLabel(value, options)).join(', ');
}

type DisasterSummary = {
  name: string;
  date: string;
  femaCode: string;
};

export default function ProfileSituationPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { situation, loading, error } = useSituationRecord();
  const [disasterSummary, setDisasterSummary] = useState<DisasterSummary | null>(null);
  const [disasterLookupError, setDisasterLookupError] = useState('');
  const [disasterLoading, setDisasterLoading] = useState(false);
  const stateFips = situation?.location?.stateFips;
  const countyFips = situation?.location?.countyFips;

  useEffect(() => {
    const disasterId = situation?.disaster ?? '';
    const zip = situation?.location?.zip;
    setDisasterSummary(null);
    setDisasterLookupError('');
    setDisasterLoading(false);
    if (!disasterId || disasterId === 'not_listed' || !zip) return;
    const zipForQuery = zip;

    let cancelled = false;
    setDisasterLoading(true);
    async function loadDisasterDetails() {
      let resolvedStateFips = stateFips;
      let resolvedCountyFips = countyFips;
      if (!resolvedStateFips || !resolvedCountyFips) {
        const { data } = await apolloClient.query<
          GeocodeZipQuery,
          GeocodeZipQueryVariables
        >({
          query: GeocodeZipDocument,
          variables: { zip: zipForQuery },
          fetchPolicy: 'network-only',
        });
        resolvedStateFips = data?.geocodeZip?.stateFips;
        resolvedCountyFips = data?.geocodeZip?.countyFips;
      }
      if (!resolvedStateFips || !resolvedCountyFips) {
        throw new Error('Could not find the county for this ZIP code.');
      }
      const stateFipsForQuery = resolvedStateFips;
      const countyFipsForQuery = resolvedCountyFips;

      const { data } = await apolloClient.query<
        GetDisastersForLocationQuery,
        GetDisastersForLocationQueryVariables
      >({
        query: GetDisastersForLocationDocument,
        variables: {
          stateFips: stateFipsForQuery,
          countyFips: countyFipsForQuery,
          timeline: situation?.timeline ?? undefined,
        },
        fetchPolicy: 'network-only',
      });
      if (cancelled) return;
      const event = data?.getDisastersForLocation.find(({ id }) => id === disasterId);
      if (!event) return;
      const title = event.title
        .toLowerCase()
        .replace(/\b([a-z])/g, (letter) => letter.toUpperCase());
      const eventDate = event.incidentBeginDate ?? event.declarationDate;
      const date = eventDate ? new Date(eventDate) : null;
      setDisasterSummary({
        name: title,
        date:
          date && !Number.isNaN(date.getTime())
            ? date.toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric',
                timeZone: 'UTC',
              })
            : '',
        femaCode: event.id,
      });
    }

    void loadDisasterDetails()
      .catch((lookupError: unknown) => {
        if (!cancelled) {
          setDisasterLookupError(
            lookupError instanceof Error
              ? lookupError.message
              : 'Unable to look up the disaster details.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setDisasterLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [countyFips, situation?.disaster, situation?.location?.zip, situation?.timeline, stateFips]);

  if (loading) {
    return (
      <ProfilePageShell title='My situation' backTo='/profile'>
        <Box sx={{ py: 6, display: 'flex', justifyContent: 'center' }}>
          <CircularProgress size={32} aria-label='Loading your situation' />
        </Box>
      </ProfilePageShell>
    );
  }

  return (
    <ProfilePageShell title='My situation' backTo='/profile'>
      {error && (
        <Alert severity='error' sx={{ mb: 2 }}>
          We couldn't refresh your saved situation. {error}
        </Alert>
      )}
      {disasterLookupError && (
        <Alert severity='warning' sx={{ mb: 2 }}>
          We couldn't load the disaster details. The FEMA code is shown instead.
        </Alert>
      )}
      {!situation ? (
        <Paper sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant='subtitle1' fontWeight={700} gutterBottom>
            No situation saved yet
          </Typography>
          <Typography variant='body2' color='text.secondary' sx={{ mb: 2 }}>
            Complete the recovery quiz to tell us about your situation.
          </Typography>
          <Button variant='contained' onClick={() => navigate('/profile/situation/edit')}>
            Start the situation quiz
          </Button>
        </Paper>
      ) : (
        <>
          <SectionCard
            title='Where are you located?'
            value={
              situation.location
                ? [
                    situation.location.city,
                    situation.location.stateCode,
                    situation.location.zip,
                  ]
                    .filter(Boolean)
                    .join(', ') || 'Not provided'
                : 'Not provided'
            }
          />
          <SectionCard
            title='When did the disaster happen?'
            value={optionLabel(situation.timeline, timelineOptions)}
          />
          <SectionCard
            title='Which disaster affected you?'
            value={
              !situation.disaster
                ? 'Not provided'
                : situation.disaster === 'not_listed'
                  ? "I don't see my event"
                  : disasterSummary
                    ? `${disasterSummary.name}${disasterSummary.date ? ` — ${disasterSummary.date}` : ''} (${disasterSummary.femaCode})`
                    : disasterLoading
                      ? 'Loading disaster details…'
                    : (
                        `Disaster details unavailable (${situation.disaster})`
                      )
            }
          />
          <SectionCard
            title='What do you need help with?'
            value={listLabels(situation.helpTypes, helpTypeOptions)}
          />
          <SectionCard
            title='Tell us a bit more'
            value={listLabels(
              situation.helpDetails,
              helpDetailOptions.map(([value, label]) => ({ value, label }))
            )}
          />
          <SectionCard
            title='Do you have any of these?'
            value={listLabels(situation.insurance, [
              ...insuranceOptions,
              { value: 'ins_none', label: 'None of these' },
              { value: 'ins_unsure', label: "I'm not sure" },
            ])}
          />
          <SectionCard
            title='Which best describes your home?'
            value={optionLabel(situation.homeStatus, homeOptions)}
          />
          <SectionCard
            title='Is this your primary residence?'
            value={
              situation.primaryResidence === null
                ? 'Not provided'
                : situation.primaryResidence
                  ? 'Yes'
                  : 'No'
            }
          />
          <SectionCard
            title="Who's in your home?"
            value={listLabels(situation.household, householdOptions)}
          />
          <Button
            variant='contained'
            fullWidth
            sx={{ mt: 1, py: 1.25 }}
            onClick={() => navigate('/profile/situation/edit')}
          >
            Edit your situation
          </Button>
          {!user && (
            <Paper sx={{ p: 2, mt: 2 }}>
              <Typography variant='body2' color='text.secondary'>
                Changes are saved on this device. Create an account to keep your progress across
                devices.
              </Typography>
            </Paper>
          )}
        </>
      )}
    </ProfilePageShell>
  );
}
