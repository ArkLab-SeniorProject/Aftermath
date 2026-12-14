import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
import { QuestionBlock, StepDots } from '../../components/molecules/quiz';
import { ProfilePageShell } from '../../components/profile';
import {
  CreateSituationDocument,
  type CreateSituationInput,
  type CreateSituationMutation,
  type CreateSituationMutationVariables,
  GeocodeZipDocument,
  type GeocodeZipQuery,
  type GeocodeZipQueryVariables,
  GetDisastersForLocationDocument,
  type GetDisastersForLocationQuery,
  type GetDisastersForLocationQueryVariables,
  UpdateSituationDocument,
  type UpdateSituationMutation,
  type UpdateSituationMutationVariables,
} from '../../generated';
import { apolloClient } from '../../lib/apollo-client';
import { situationToQuizAnswers } from '../../lib/situation-utils';
import type { RecoveryQuizAnswers } from '../recovery/quiz';
import {
  helpDetailOptions,
  helpTypeOptions,
  homeOptions,
  householdOptions,
  insuranceOptions,
  timelineOptions,
  useSituationRecord,
} from './data';

type DetailGroup = {
  category: string;
  title: string;
  selection: 'single' | 'multiple';
  options: string[];
  extraOptions?: string[];
};

const DETAIL_GROUPS: DetailGroup[] = [
  {
    category: 'home_repair',
    title: 'What happened to your home?',
    selection: 'single',
    options: ['needs_repairs', 'uninhabitable', 'destroyed', 'debris'],
  },
  {
    category: 'temporary_housing',
    title: 'Where are you staying right now?',
    selection: 'single',
    options: ['displaced', 'hotel_motel', 'shelter', 'vehicle', 'nowhere_to_stay'],
    extraOptions: ['moving'],
  },
  {
    category: 'belongings_vehicles',
    title: 'What was damaged or lost?',
    selection: 'multiple',
    options: ['belongings', 'work_tools', 'car', 'documents'],
  },
  {
    category: 'money_work',
    title: "What's going on with your work or money?",
    selection: 'multiple',
    options: ['lost_work', 'self_employed', 'bills', 'food_now'],
  },
  {
    category: 'utilities',
    title: "What's out at your home right now?",
    selection: 'multiple',
    options: ['no_power', 'no_water', 'no_heat', 'generator'],
  },
  {
    category: 'health_support',
    title: 'Which of these apply to you?',
    selection: 'multiple',
    options: ['medical', 'funeral', 'meds', 'talk'],
  },
];

const INSURANCE_CHOICES = [
  ...insuranceOptions,
  { value: 'ins_none', label: 'None of these' },
  { value: 'ins_unsure', label: "I'm not sure" },
];

const STEP_COUNT = 7;
type AnswerState = {
  zipCode: string;
  location: NonNullable<RecoveryQuizAnswers['location']> | null;
  timeline: string;
  disaster: string;
  helpTypes: string[];
  helpDetails: string[];
  insurance: string[];
  homeStatus: string;
  primaryResidence: boolean;
  household: string[];
};

const EMPTY_ANSWERS: AnswerState = {
  zipCode: '',
  location: null,
  timeline: '',
  disaster: '',
  helpTypes: [],
  helpDetails: [],
  insurance: [],
  homeStatus: '',
  primaryResidence: false,
  household: [],
};

const JUST_ME_COMPATIBLE = ['just_me', 'access_needs', 'pets', 'older', 'medical_needs'];

function normalizeHousehold(household: string[]): string[] {
  if (!household.includes('just_me')) return household;
  return household.filter((v) => JUST_ME_COMPATIBLE.includes(v));
}

function optionLabel(value: string) {
  return helpDetailOptions.find(([option]) => option === value)?.[1] ?? value;
}

function toggle(values: string[], value: string) {
  return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

function quizLocationFromResult(
  result: NonNullable<GeocodeZipQuery['geocodeZip']>
): NonNullable<RecoveryQuizAnswers['location']> {
  return {
    zip: result.zip,
    city: result.city,
    stateCode: result.stateCode,
    stateFips: result.stateFips,
    countyFips: result.countyFips,
    countyName: result.countyName,
    latitude: result.latitude,
    longitude: result.longitude,
    precision: result.precision,
  };
}

export default function EditSituationPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { situation, loading, error: loadError, refresh } = useSituationRecord();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<AnswerState>(EMPTY_ANSWERS);
  const [disasters, setDisasters] = useState<
    NonNullable<GetDisastersForLocationQuery['getDisastersForLocation']>
  >([]);
  const [disasterError, setDisasterError] = useState('');
  const [zipError, setZipError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    if (loading || !situation) return;
    const restored = situationToQuizAnswers(situation);
    setAnswers({
      zipCode: restored.zipCode,
      location: restored.location,
      timeline: restored.timeline,
      disaster: restored.disaster,
      helpTypes: restored.helpTypes,
      helpDetails: restored.helpDetails,
      insurance: restored.insurance,
      homeStatus: restored.homeStatus,
      primaryResidence: restored.primaryResidence,
      household: normalizeHousehold(restored.household),
    });
  }, [loading, situation]);

  const canContinue = [
    /^\d{5}$/.test(answers.zipCode),
    !!answers.timeline,
    !!answers.disaster,
    answers.helpTypes.length > 0,
    true,
    !!answers.homeStatus,
    answers.household.length > 0,
  ][step];

  useEffect(() => {
    if (step !== 2) return;
    const stateFips = answers.location?.stateFips;
    const countyFips = answers.location?.countyFips;
    if (!stateFips || !countyFips) {
      setDisasters([]);
      setDisasterError(
        'Disasters could not be matched to this ZIP code. You can choose “I don’t see my event.”'
      );
      return;
    }

    let cancelled = false;
    setDisasterError('');
    apolloClient
      .query<GetDisastersForLocationQuery, GetDisastersForLocationQueryVariables>({
        query: GetDisastersForLocationDocument,
        variables: { stateFips, countyFips, timeline: answers.timeline },
        fetchPolicy: 'network-only',
      })
      .then(({ data }) => {
        if (!cancelled) setDisasters(data?.getDisastersForLocation ?? []);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setDisasters([]);
          setDisasterError(
            error instanceof Error ? error.message : 'Unable to load declared disasters.'
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [answers.location?.countyFips, answers.location?.stateFips, answers.timeline, step]);

  function updateHelpTypes(value: string) {
    setAnswers((current) => {
      const helpTypes = toggle(current.helpTypes, value);
      const activeDetails = DETAIL_GROUPS.filter(({ category }) =>
        helpTypes.includes(category)
      ).flatMap(({ options, extraOptions = [] }) => [...options, ...extraOptions]);
      return {
        ...current,
        helpTypes,
        helpDetails: helpTypes.includes('unsure')
          ? []
          : current.helpDetails.filter((detail) => activeDetails.includes(detail)),
      };
    });
  }

  function updateInsurance(value: string) {
    setAnswers((current) => ({
      ...current,
      insurance:
        value === 'ins_none' || value === 'ins_unsure'
          ? current.insurance.includes(value)
            ? []
            : [value]
          : toggle(
              current.insurance.filter((item) => item !== 'ins_none' && item !== 'ins_unsure'),
              value
            ),
    }));
  }

  async function resolveZip(): Promise<boolean> {
    setZipError('');
    if (!/^\d{5}$/.test(answers.zipCode)) {
      setZipError('Enter a valid 5-digit ZIP code.');
      return false;
    }
    if (
      answers.location?.zip === answers.zipCode &&
      answers.location.stateFips &&
      answers.location.countyFips
    ) {
      return true;
    }

    try {
      const { data } = await apolloClient.query<GeocodeZipQuery, GeocodeZipQueryVariables>({
        query: GeocodeZipDocument,
        variables: { zip: answers.zipCode },
        fetchPolicy: 'network-only',
      });
      const location = data?.geocodeZip;
      if (!location) {
        setZipError('We could not verify that ZIP code. Check it and try again.');
        return false;
      }

      setAnswers((current) => ({
        ...current,
        location: quizLocationFromResult(location),
      }));
      return true;
    } catch (error) {
      setZipError(error instanceof Error ? error.message : 'Unable to verify that ZIP code.');
      return false;
    }
  }

  async function saveAnswers() {
    if (loadError) return;
    setSaving(true);
    setSaveError('');

    try {
      if (!user) {
        const storedAnswers: RecoveryQuizAnswers = {
          ...answers,
          name: readGuestName(),
        };
        localStorage.setItem('recovery_quiz_answers', JSON.stringify(storedAnswers));
        await refresh();
        navigate('/profile/situation', { replace: true });
        return;
      }

      const input: CreateSituationInput = {
        location: answers.location
          ? { ...answers.location, countryCode: 'US' }
          : { zip: answers.zipCode },
        timeline: answers.timeline,
        disaster: answers.disaster || null,
        helpTypes: answers.helpTypes.filter((value) => value !== 'unsure'),
        helpDetails: answers.helpDetails,
        insurance: answers.insurance,
        homeStatus: answers.homeStatus,
        primaryResidence: answers.primaryResidence,
        household: answers.household,
      };

      if (!situation || situation.id === 'local') {
        const { data } = await apolloClient.mutate<
          CreateSituationMutation,
          CreateSituationMutationVariables
        >({
          mutation: CreateSituationDocument,
          variables: { input },
        });
        if (!data?.createSituation) throw new Error('The server did not confirm your answers.');
      } else {
        const { data } = await apolloClient.mutate<
          UpdateSituationMutation,
          UpdateSituationMutationVariables
        >({
          mutation: UpdateSituationDocument,
          variables: { id: situation.id, input },
        });
        if (!data?.updateSituation) throw new Error('The server did not confirm your answers.');
      }

      await refresh();
      navigate('/profile/situation', { replace: true });
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : 'Unable to save your answers. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleContinue() {
    setZipError('');
    if (step === 0 && !(await resolveZip())) return;
    if (step === STEP_COUNT - 1) {
      await saveAnswers();
      return;
    }
    setStep((current) => current + 1);
  }

  function handleBack() {
    if (step === 0) {
      navigate('/profile/situation');
      return;
    }
    setStep((current) => current - 1);
  }

  return (
    <ProfilePageShell
      title='Edit your situation'
      backTo='/profile/situation'
      backLabel={step === 0 ? 'Back to my situation' : 'Back to previous question'}
      onBack={handleBack}
    >
      {loading ? (
        <Box sx={{ py: 4, display: 'flex', justifyContent: 'center' }}>
          <CircularProgress size={32} aria-label='Loading your situation' />
        </Box>
      ) : loadError ? (
        <Alert severity='error' sx={{ mb: 2 }}>
          We couldn’t load your saved situation. {loadError}
        </Alert>
      ) : (
        <Box sx={{ mt: 1 }}>
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
            <StepDots current={step} total={STEP_COUNT} />
          </Box>
          <Typography
            variant='body2'
            color='var(--text-secondary)'
            sx={{ mb: 2, textAlign: 'center' }}
          >
            Question {step + 1} of {STEP_COUNT}
          </Typography>

          {saveError && (
            <Alert severity='error' sx={{ mb: 2 }}>
              Unable to save your answers. {saveError}
            </Alert>
          )}

          {step === 0 && (
            <QuestionBlock
              title='Where are you located?'
              hint='We use your ZIP code to find disasters and help near you.'
            >
              <TextField
                label='ZIP code'
                placeholder='Ex. 90001'
                value={answers.zipCode}
                onChange={(event) => {
                  const zipCode = event.target.value.replace(/\D/g, '').slice(0, 5);
                  setAnswers((current) => ({
                    ...current,
                    zipCode,
                    location: null,
                    disaster: '',
                  }));
                }}
                inputProps={{ inputMode: 'numeric', maxLength: 5 }}
                autoComplete='postal-code'
                error={!!zipError}
                helperText={zipError || ' '}
                fullWidth
                autoFocus
              />
            </QuestionBlock>
          )}

          {step === 1 && (
            <QuestionBlock
              title='When did the disaster happen?'
              hint='A rough estimate is fine. Some deadlines depend on the date.'
            >
              <RadioGroup
                value={answers.timeline}
                onChange={(event) =>
                  setAnswers((current) => ({
                    ...current,
                    timeline: event.target.value,
                    disaster: '',
                  }))
                }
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
            </QuestionBlock>
          )}

          {step === 2 && (
            <QuestionBlock
              title='Which disaster affected you most?'
              hint='Choose a declared disaster in your area or select “I don’t see my event.”'
            >
              {disasterError && (
                <Alert severity='warning' sx={{ mb: 2 }}>
                  {disasterError}
                </Alert>
              )}
              <RadioGroup
                value={answers.disaster}
                onChange={(event) =>
                  setAnswers((current) => ({ ...current, disaster: event.target.value }))
                }
              >
                {disasters.map((disaster) => {
                  const date = disaster.incidentBeginDate
                    ? new Date(disaster.incidentBeginDate)
                    : null;
                  const dateLabel =
                    date && !Number.isNaN(date.getTime())
                      ? ` — ${date.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })}`
                      : '';
                  const title = disaster.title
                    .toLowerCase()
                    .replace(/\b([a-z])/g, (letter) => letter.toUpperCase());
                  return (
                    <FormControlLabel
                      key={disaster.id}
                      value={disaster.id}
                      control={<Radio />}
                      label={`${title}${dateLabel}`}
                      sx={{ mb: 0.5 }}
                    />
                  );
                })}
                <FormControlLabel
                  value='not_listed'
                  control={<Radio />}
                  label="I don't see my event"
                  sx={{ mb: 0.5 }}
                />
              </RadioGroup>
            </QuestionBlock>
          )}

          {step === 3 && (
            <QuestionBlock
              title='What do you need help with?'
              hint='Select everything that applies. Your choices determine the next question.'
            >
              <FormGroup>
                {helpTypeOptions.map((option) => (
                  <FormControlLabel
                    key={option.value}
                    control={
                      <Checkbox
                        checked={answers.helpTypes.includes(option.value)}
                        onChange={() => updateHelpTypes(option.value)}
                      />
                    }
                    label={option.label}
                    sx={{ mb: 0.5 }}
                  />
                ))}
              </FormGroup>
            </QuestionBlock>
          )}

          {step === 4 && (
            <QuestionBlock
              title='Tell us a bit more.'
              hint='These follow-up questions depend on the help you selected.'
            >
              {answers.helpTypes.includes('unsure') ? (
                <Typography variant='body2' color='var(--text-secondary)'>
                  We’ll start with general recovery guidance.
                </Typography>
              ) : (
                DETAIL_GROUPS.filter(({ category }) => answers.helpTypes.includes(category)).map(
                  (group) => (
                    <Box key={group.category} sx={{ mb: 2 }}>
                      <Typography variant='subtitle1' fontWeight={700} sx={{ mb: 0.5 }}>
                        {group.title}
                      </Typography>
                      {group.selection === 'single' ? (
                        <RadioGroup
                          value={
                            answers.helpDetails.find((value) => group.options.includes(value)) ?? ''
                          }
                          onChange={(event) =>
                            setAnswers((current) => ({
                              ...current,
                              helpDetails: [
                                ...current.helpDetails.filter(
                                  (value) => !group.options.includes(value)
                                ),
                                event.target.value,
                              ],
                            }))
                          }
                        >
                          {group.options.map((value) => (
                            <FormControlLabel
                              key={value}
                              value={value}
                              control={<Radio />}
                              label={optionLabel(value)}
                            />
                          ))}
                        </RadioGroup>
                      ) : (
                        group.options.map((value) => (
                          <FormControlLabel
                            key={value}
                            control={
                              <Checkbox
                                checked={answers.helpDetails.includes(value)}
                                onChange={() =>
                                  setAnswers((current) => ({
                                    ...current,
                                    helpDetails: toggle(current.helpDetails, value),
                                  }))
                                }
                              />
                            }
                            label={optionLabel(value)}
                          />
                        ))
                      )}
                      {group.extraOptions?.map((value) => (
                        <FormControlLabel
                          key={value}
                          control={
                            <Checkbox
                              checked={answers.helpDetails.includes(value)}
                              onChange={() =>
                                setAnswers((current) => ({
                                  ...current,
                                  helpDetails: toggle(current.helpDetails, value),
                                }))
                              }
                            />
                          }
                          label={optionLabel(value)}
                        />
                      ))}
                    </Box>
                  )
                )
              )}

              <Box sx={{ mt: 3 }}>
                <Typography variant='subtitle1' fontWeight={700} sx={{ mb: 0.5 }}>
                  Do you have any of these?
                </Typography>
                <FormGroup>
                  {INSURANCE_CHOICES.map((option) => (
                    <FormControlLabel
                      key={option.value}
                      control={
                        <Checkbox
                          checked={answers.insurance.includes(option.value)}
                          onChange={() => updateInsurance(option.value)}
                        />
                      }
                      label={option.label}
                    />
                  ))}
                </FormGroup>
              </Box>
            </QuestionBlock>
          )}

          {step === 5 && (
            <QuestionBlock
              title='Which best describes your home?'
              hint='This helps us show the kinds of help that may apply to you.'
            >
              <RadioGroup
                value={answers.homeStatus}
                onChange={(event) =>
                  setAnswers((current) => ({ ...current, homeStatus: event.target.value }))
                }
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
              <FormControlLabel
                control={
                  <Checkbox
                    checked={answers.primaryResidence}
                    onChange={(event) =>
                      setAnswers((current) => ({
                        ...current,
                        primaryResidence: event.target.checked,
                      }))
                    }
                  />
                }
                label='This is where I live most of the year'
                sx={{ mt: 1 }}
              />
            </QuestionBlock>
          )}

          {step === 6 && (
            <QuestionBlock title="Who's in your home?" hint='Select all that apply.'>
              <FormGroup>
                {householdOptions.map((option) => {
                  const justMe = answers.household.includes('just_me');
                  const alwaysEnabled = JUST_ME_COMPATIBLE;
                  const disabled = justMe && !alwaysEnabled.includes(option.value);
                  return (
                    <FormControlLabel
                      key={option.value}
                      control={
                        <Checkbox
                          checked={answers.household.includes(option.value)}
                          disabled={disabled}
                          onChange={() => {
                            if (option.value === 'just_me') {
                              setAnswers((current) => {
                                const wasJustMe = current.household.includes('just_me');
                                if (wasJustMe) {
                                  return {
                                    ...current,
                                    household: current.household.filter((v) => v !== 'just_me'),
                                  };
                                }
                                return {
                                  ...current,
                                  household: normalizeHousehold([
                                    'just_me',
                                    ...current.household,
                                  ]),
                                };
                              });
                            } else {
                              setAnswers((current) => ({
                                ...current,
                                household: toggle(current.household, option.value),
                              }));
                            }
                          }}
                        />
                      }
                      label={option.label}
                      sx={{ mb: 0.5 }}
                    />
                  );
                })}
              </FormGroup>
            </QuestionBlock>
          )}

          <Box sx={{ display: 'flex', gap: 1.5, mt: 3 }}>
            <Button variant='outlined' fullWidth disabled={saving} onClick={handleBack}>
              {step === 0 ? 'Cancel' : 'Back'}
            </Button>
            <Button
              variant='contained'
              fullWidth
              disabled={!canContinue || saving}
              onClick={() => void handleContinue()}
            >
              {saving ? (
                <CircularProgress size={20} aria-label='Saving answers' />
              ) : step === STEP_COUNT - 1 ? (
                'Save answers'
              ) : (
                'Next'
              )}
            </Button>
          </Box>
        </Box>
      )}
    </ProfilePageShell>
  );
}

function readGuestName() {
  try {
    const stored = localStorage.getItem('recovery_quiz_answers');
    if (!stored) return '';
    const value: unknown = JSON.parse(stored);
    if (
      typeof value === 'object' &&
      value !== null &&
      !Array.isArray(value) &&
      'name' in value &&
      typeof value.name === 'string'
    ) {
      return value.name;
    }
  } catch {
    return '';
  }
  return '';
}
