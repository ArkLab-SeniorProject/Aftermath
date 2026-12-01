import { type FormEvent, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  FormControlLabel,
  FormGroup,
  Radio,
  RadioGroup,
  TextField,
  Typography,
} from '../../components/base-web';
import {
  CreateSituationDocument,
  type CreateSituationMutation,
  type CreateSituationMutationVariables,
  type DisasterOption,
  GetDisastersForLocationDocument,
  type GetDisastersForLocationQuery,
  type GetDisastersForLocationQueryVariables,
  UpdateSituationDocument,
  type UpdateSituationMutation,
  type UpdateSituationMutationVariables,
} from '../../generated';
import { apolloClient } from '../../lib/apollo-client';
import { quizAnswersToInput, situationToQuizAnswers } from '../../lib/situation-utils';
import {
  helpDetailOptions,
  helpTypeOptions,
  homeOptions,
  householdOptions,
  insuranceOptions,
  timelineOptions,
  useSituationRecord,
} from './data';
import { ProfileNotice, ProfilePageShell, SignInToEdit } from '../../components/profile';

type QuestionKey = 'timeline' | 'disaster' | 'help' | 'home' | 'household';

const questionTitles: Record<QuestionKey, string> = {
  timeline: 'When did the disaster happen?',
  disaster: 'Which disaster affected you most?',
  help: 'What do you need help with?',
  home: 'Tell us about your home',
  household: 'Who is in your household?',
};

const disasterOptions = (options: DisasterOption[]) =>
  options.map((option) => {
    const date = option.incidentBeginDate ? new Date(option.incidentBeginDate) : null;
    const dateLabel =
      date && !Number.isNaN(date.getTime())
        ? ` — ${date.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })}`
        : '';
    const title = option.title
      .toLowerCase()
      .replace(/\b([a-z])/g, (letter) => letter.toUpperCase());
    return { value: option.id, label: `${title}${dateLabel}` };
  });

function toggle(values: string[], value: string) {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

export default function EditSituationPage() {
  const { question } = useParams<{ question: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { situation, loading, error: loadError, refresh } = useSituationRecord();
  const [timeline, setTimeline] = useState('');
  const [disaster, setDisaster] = useState('');
  const [helpTypes, setHelpTypes] = useState<string[]>([]);
  const [helpDetails, setHelpDetails] = useState<string[]>([]);
  const [insurance, setInsurance] = useState<string[]>([]);
  const [homeStatus, setHomeStatus] = useState('');
  const [primaryResidence, setPrimaryResidence] = useState('true');
  const [household, setHousehold] = useState<string[]>([]);
  const [events, setEvents] = useState<DisasterOption[]>([]);
  const [eventsError, setEventsError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saved, setSaved] = useState(false);

  const key = question as QuestionKey;
  const validQuestion = Object.hasOwn(questionTitles, key);
  const questionDescription =
    key === 'timeline'
      ? 'A rough estimate is fine. Some deadlines depend on the date.'
      : 'Update this answer below. Your other situation answers will stay the same.';
  const stateFips = situation?.location?.stateFips;
  const countyFips = situation?.location?.countyFips;

  useEffect(() => {
    if (!situation) return;
    setTimeline(situation.timeline ?? '');
    setDisaster(situation.disaster ?? '');
    setHelpTypes(situation.helpTypes ?? []);
    setHelpDetails(situation.helpDetails ?? []);
    setInsurance(situation.insurance ?? []);
    setHomeStatus(situation.homeStatus ?? '');
    setPrimaryResidence(
      situation.primaryResidence === null ? '' : String(situation.primaryResidence)
    );
    setHousehold(situation.household ?? []);
  }, [situation]);

  useEffect(() => {
    if (!stateFips || !countyFips) return;
    let cancelled = false;
    setEvents([]);
    setEventsError('');
    apolloClient
      .query<GetDisastersForLocationQuery, GetDisastersForLocationQueryVariables>({
        query: GetDisastersForLocationDocument,
        variables: {
          stateFips,
          countyFips,
          timeline: timeline || undefined,
        },
        fetchPolicy: 'network-only',
      })
      .then(({ data }) => {
        if (!cancelled) setEvents(data?.getDisastersForLocation ?? []);
      })
      .catch((queryError: unknown) => {
        if (!cancelled) {
          setEventsError(
            queryError instanceof Error ? queryError.message : 'Unable to load declared disasters.'
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [countyFips, stateFips, timeline]);

  if (!validQuestion) {
    return (
      <ProfilePageShell
        title='Edit your situation'
        backTo='/profile/situation'
        backLabel='Back to my situation'
      >
        <ProfileNotice>That situation question could not be found.</ProfileNotice>
      </ProfilePageShell>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaveError('');
    setSaved(false);
    if (!situation || !user) return;

    const input =
      key === 'timeline'
        ? { timeline }
        : key === 'disaster'
          ? { disaster }
          : key === 'help'
            ? { helpTypes, helpDetails, insurance }
            : key === 'home'
              ? {
                  homeStatus,
                  ...(primaryResidence === ''
                    ? {}
                    : { primaryResidence: primaryResidence === 'true' }),
                }
              : { household };

    setSaving(true);
    try {
      if (situation.id === 'local') {
        const answers = situationToQuizAnswers(situation);
        const updatedAnswers = {
          ...answers,
          ...(key === 'timeline' ? { timeline } : {}),
          ...(key === 'disaster' ? { disaster } : {}),
          ...(key === 'help' ? { helpTypes, helpDetails, insurance } : {}),
          ...(key === 'home' ? { homeStatus, primaryResidence: primaryResidence === 'true' } : {}),
          ...(key === 'household' ? { household } : {}),
        };
        const { data } = await apolloClient.mutate<
          CreateSituationMutation,
          CreateSituationMutationVariables
        >({
          mutation: CreateSituationDocument,
          variables: { input: quizAnswersToInput(updatedAnswers) },
        });
        if (!data?.createSituation) throw new Error('The server did not confirm your answer.');
      } else {
        const { data } = await apolloClient.mutate<
          UpdateSituationMutation,
          UpdateSituationMutationVariables
        >({
          mutation: UpdateSituationDocument,
          variables: { id: situation.id, input },
        });
        if (!data?.updateSituation) throw new Error('The server did not confirm your answer.');
      }
      setSaved(true);
      refresh();
      window.setTimeout(() => navigate('/profile/situation'), 500);
    } catch (saveErrorValue) {
      setSaveError(
        saveErrorValue instanceof Error
          ? saveErrorValue.message
          : 'Unable to save this answer. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ProfilePageShell
      title={questionTitles[key]}
      description={questionDescription}
      variant='question'
      backTo='/profile/situation'
      backLabel='Back to my situation'
    >
      {!user ? (
        <SignInToEdit />
      ) : loading ? (
        <Box sx={{ py: 4, display: 'flex', justifyContent: 'center' }}>
          <CircularProgress size={32} aria-label='Loading your answer' />
        </Box>
      ) : (
        <Box sx={{ mt: 2 }}>
          {loadError && <ProfileNotice>{loadError}</ProfileNotice>}
          {saveError && (
            <Alert severity='error' sx={{ mb: 2 }}>
              Unable to save your answer. {saveError}
            </Alert>
          )}
          {saved && (
            <Alert severity='success' sx={{ mb: 2 }}>
              Your answer has been saved.
            </Alert>
          )}
          <Box
            component='form'
            onSubmit={handleSubmit}
            sx={{
              display: 'flex',
              flexDirection: 'column',
              minHeight: 'calc(100dvh - 250px)',
            }}
          >
            {key === 'timeline' && (
              <RadioGroup
                value={timeline}
                onChange={(event) => setTimeline(event.currentTarget.value)}
                aria-label={questionTitles.timeline}
              >
                {timelineOptions.map((option) => (
                  <FormControlLabel
                    key={option.value}
                    value={option.value}
                    control={<Radio />}
                    label={option.label}
                    sx={{ mb: 1 }}
                  />
                ))}
              </RadioGroup>
            )}

            {key === 'disaster' && (
              <>
                {eventsError && (
                  <Alert severity='warning' sx={{ mb: 2 }}>
                    Declared disasters could not be loaded. {eventsError}
                  </Alert>
                )}
                {situation?.location?.stateFips && situation.location.countyFips ? (
                  <RadioGroup
                    value={disaster}
                    onChange={(event) => setDisaster(event.currentTarget.value)}
                    aria-label={questionTitles.disaster}
                  >
                    {disasterOptions(events).map((option) => (
                      <FormControlLabel
                        key={option.value}
                        value={option.value}
                        control={<Radio />}
                        label={option.label}
                        sx={{ mb: 1 }}
                      />
                    ))}
                    <FormControlLabel
                      value='not_listed'
                      control={<Radio />}
                      label="I don't see my event"
                      sx={{ mb: 1 }}
                    />
                    {disaster &&
                      disaster !== 'not_listed' &&
                      !events.some(({ id }) => id === disaster) && (
                        <FormControlLabel
                          value={disaster}
                          control={<Radio />}
                          label={`Previously selected event (${disaster})`}
                          sx={{ mb: 1 }}
                        />
                      )}
                  </RadioGroup>
                ) : (
                  <TextField
                    label='Disaster declaration or event'
                    value={disaster}
                    onChange={(event) => setDisaster(event.currentTarget.value)}
                    fullWidth
                  />
                )}
              </>
            )}

            {key === 'help' && (
              <>
                <Typography variant='subtitle1' fontWeight={700} gutterBottom>
                  What kind of help do you need?
                </Typography>
                <FormGroup sx={{ mb: 2 }}>
                  {helpTypeOptions.map((option) => (
                    <FormControlLabel
                      key={option.value}
                      control={
                        <Checkbox
                          checked={helpTypes.includes(option.value)}
                          onChange={() => setHelpTypes((values) => toggle(values, option.value))}
                        />
                      }
                      label={option.label}
                      sx={{ mb: 0.5 }}
                    />
                  ))}
                </FormGroup>
                <Typography variant='subtitle1' fontWeight={700} gutterBottom>
                  What details apply?
                </Typography>
                <FormGroup sx={{ mb: 2 }}>
                  {helpDetailOptions.map(([value, label]) => (
                    <FormControlLabel
                      key={value}
                      control={
                        <Checkbox
                          checked={helpDetails.includes(value)}
                          onChange={() => setHelpDetails((values) => toggle(values, value))}
                        />
                      }
                      label={label}
                      sx={{ mb: 0.5 }}
                    />
                  ))}
                </FormGroup>
                <Typography variant='subtitle1' fontWeight={700} gutterBottom>
                  What insurance do you have?
                </Typography>
                <FormGroup>
                  {insuranceOptions.map((option) => (
                    <FormControlLabel
                      key={option.value}
                      control={
                        <Checkbox
                          checked={insurance.includes(option.value)}
                          onChange={() => setInsurance((values) => toggle(values, option.value))}
                        />
                      }
                      label={option.label}
                      sx={{ mb: 0.5 }}
                    />
                  ))}
                </FormGroup>
              </>
            )}

            {key === 'home' && (
              <>
                <Typography variant='subtitle1' fontWeight={700} gutterBottom>
                  What best describes your home?
                </Typography>
                <RadioGroup
                  value={homeStatus}
                  onChange={(event) => setHomeStatus(event.currentTarget.value)}
                  aria-label='Home status'
                >
                  {homeOptions.map((option) => (
                    <FormControlLabel
                      key={option.value}
                      value={option.value}
                      control={<Radio />}
                      label={option.label}
                      sx={{ mb: 1 }}
                    />
                  ))}
                </RadioGroup>
                <Typography variant='subtitle1' fontWeight={700} gutterBottom sx={{ mt: 2 }}>
                  Is this your primary residence?
                </Typography>
                <RadioGroup
                  value={primaryResidence}
                  onChange={(event) => setPrimaryResidence(event.currentTarget.value)}
                  aria-label='Primary residence'
                >
                  <FormControlLabel value='true' control={<Radio />} label='Yes' sx={{ mb: 1 }} />
                  <FormControlLabel value='false' control={<Radio />} label='No' sx={{ mb: 1 }} />
                </RadioGroup>
              </>
            )}

            {key === 'household' && (
              <FormGroup>
                {householdOptions.map((option) => (
                  <FormControlLabel
                    key={option.value}
                    control={
                      <Checkbox
                        checked={household.includes(option.value)}
                        onChange={() => setHousehold((values) => toggle(values, option.value))}
                      />
                    }
                    label={option.label}
                    sx={{ mb: 0.5 }}
                  />
                ))}
              </FormGroup>
            )}

            <Button
              type='submit'
              fullWidth
              disabled={saving || !situation}
              sx={{ mt: 'auto', py: 1.25 }}
            >
              {saving ? <CircularProgress size={20} aria-label='Saving your answer' /> : 'Save'}
            </Button>
          </Box>
        </Box>
      )}
    </ProfilePageShell>
  );
}
