import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth';
import { Alert, Box, Button, CircularProgress, Paper, Typography } from '../../components/base-web';
import {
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

export default function ProfileSituationPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { situation, loading, error } = useSituationRecord();
  const [disasterLabel, setDisasterLabel] = useState('');
  const [disasterLookupError, setDisasterLookupError] = useState('');
  const stateFips = situation?.location?.stateFips;
  const countyFips = situation?.location?.countyFips;

  useEffect(() => {
    const disasterId = situation?.disaster ?? '';
    setDisasterLookupError('');
    if (!disasterId) {
      setDisasterLabel('Not provided');
      return;
    }
    if (disasterId === 'not_listed') {
      setDisasterLabel("I don't see my event");
      return;
    }
    if (!stateFips || !countyFips) {
      setDisasterLabel(disasterId);
      return;
    }

    let cancelled = false;
    apolloClient
      .query<GetDisastersForLocationQuery, GetDisastersForLocationQueryVariables>({
        query: GetDisastersForLocationDocument,
        variables: { stateFips, countyFips, timeline: situation?.timeline ?? undefined },
        fetchPolicy: 'network-only',
      })
      .then(({ data }) => {
        if (cancelled) return;
        const event = data?.getDisastersForLocation.find(({ id }) => id === disasterId);
        if (!event) {
          setDisasterLabel(disasterId);
          return;
        }
        const title = event.title
          .toLowerCase()
          .replace(/\b([a-z])/g, (letter) => letter.toUpperCase());
        const date = event.incidentBeginDate ? new Date(event.incidentBeginDate) : null;
        const dateLabel =
          date && !Number.isNaN(date.getTime())
            ? ` — ${date.toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric',
                timeZone: 'UTC',
              })}`
            : '';
        setDisasterLabel(`${title}${dateLabel}`);
      })
      .catch((lookupError: unknown) => {
        if (!cancelled) {
          setDisasterLabel(disasterId);
          setDisasterLookupError(
            lookupError instanceof Error
              ? lookupError.message
              : 'Unable to look up the disaster name.'
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [countyFips, situation?.disaster, situation?.timeline, stateFips]);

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
          We couldn't load the disaster name. The saved event ID is shown instead.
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
          <Button variant='contained' onClick={() => navigate('/recovery/quiz')}>
            Start the recovery quiz
          </Button>
        </Paper>
      ) : (
        <>
          <SectionCard
            title='When did the disaster happen?'
            value={optionLabel(situation.timeline, timelineOptions)}
            onEdit={() => navigate('/profile/situation/edit/timeline')}
          />
          <SectionCard
            title='Which disaster affected you?'
            value={disasterLabel || 'Loading disaster details…'}
            onEdit={() => navigate('/profile/situation/edit/disaster')}
          />
          <SectionCard
            title='What do you need help with?'
            value={
              <Box component='ul' sx={{ pl: 2.5, my: 0 }}>
                {situation.helpTypes.length > 0 ? (
                  situation.helpTypes.map((helpType) => (
                    <li key={helpType}>{optionLabel(helpType, helpTypeOptions)}</li>
                  ))
                ) : (
                  <li>Not provided</li>
                )}
                {situation.helpDetails.map((detail) => (
                  <li key={detail}>
                    {optionLabel(
                      detail,
                      helpDetailOptions.map(([value, label]) => ({ value, label }))
                    )}
                  </li>
                ))}
                {situation.insurance.map((insurance) => (
                  <li key={insurance}>Insurance: {optionLabel(insurance, insuranceOptions)}</li>
                ))}
              </Box>
            }
            onEdit={() => navigate('/profile/situation/edit/help')}
          />
          <SectionCard
            title='Which best describes your home?'
            value={
              <>
                {optionLabel(situation.homeStatus, homeOptions)}
                {situation.primaryResidence !== null && (
                  <Typography variant='body2' color='text.secondary' sx={{ mt: 0.5 }}>
                    {situation.primaryResidence
                      ? 'This is my primary residence'
                      : 'This is not my primary residence'}
                  </Typography>
                )}
              </>
            }
            onEdit={() => navigate('/profile/situation/edit/home')}
          />
          <SectionCard
            title="Who's in your home?"
            value={listLabels(situation.household, householdOptions)}
            onEdit={() => navigate('/profile/situation/edit/household')}
          />
          {!user && (
            <Paper sx={{ p: 2, mt: 2 }}>
              <Typography variant='body2' color='text.secondary'>
                Sign in to save changes to your situation.
              </Typography>
            </Paper>
          )}
        </>
      )}
    </ProfilePageShell>
  );
}
