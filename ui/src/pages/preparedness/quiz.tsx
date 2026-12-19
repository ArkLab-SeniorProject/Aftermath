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
  IconButton,
  Radio,
  RadioGroup,
  TextField,
  Typography,
} from '../../components/base-web';
import { ArrowBack, Close } from '../../components/icons';
import { CardShell } from '../../components/molecules/card-shell';
import { QuestionBlock, QuizExitDialog, StepDots } from '../../components/molecules/quiz';
import {
  HOME_OPTIONS,
  HOUSEHOLD_OPTIONS,
  QUIZ_CONTENT,
} from '../../components/molecules/quiz/content';
import {
  CreateSituationDocument,
  type CreateSituationInput,
  type CreateSituationMutation,
  type CreateSituationMutationVariables,
  GeocodeZipDocument,
  type GeocodeZipQuery,
  type GeocodeZipQueryVariables,
  GetSituationsByUserDocument,
  type GetSituationsByUserQuery,
  type GetSituationsByUserQueryVariables,
  type LocationInput,
  UpdateSituationDocument,
  type UpdateSituationInput,
  type UpdateSituationMutation,
  type UpdateSituationMutationVariables,
} from '../../generated';
import { apolloClient } from '../../lib/apollo-client';
import { ZIP_CODE_VERIFICATION_ERROR } from '../../lib/situation-utils';

const JUST_ME_COMPATIBLE = ['just_me', 'access_needs', 'pets', 'older', 'medical_needs'];

function normalizeHousehold(household: string[]): string[] {
  if (!household.includes('just_me')) return household;
  return household.filter((v) => JUST_ME_COMPATIBLE.includes(v));
}

const RECOVERY_STORAGE_KEY = 'recovery_quiz_answers';
const PREPAREDNESS_STORAGE_KEY = 'preparedness_quiz_answers';
const QUESTION_COUNT = 4;
type SituationRecord = GetSituationsByUserQuery['getSituationsByUser'][number];

interface PreparednessAnswers {
  zip: string;
  home: string;
  household: string[];
  primaryResidence: boolean;
  name: string;
  location: LocationInput | null;
}

const EMPTY_ANSWERS: PreparednessAnswers = {
  zip: '',
  home: '',
  household: [],
  primaryResidence: false,
  name: '',
  location: null,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readStoredObject(key: string): Record<string, unknown> | null {
  try {
    const stored = localStorage.getItem(key);
    if (!stored) return null;
    const value: unknown = JSON.parse(stored);
    return isRecord(value) ? value : null;
  } catch {
    return null;
  }
}

function toLocationInput(location: SituationRecord['location']): LocationInput | null {
  if (!location) return null;
  return {
    zip: location.zip,
    city: location.city,
    state: location.state,
    stateCode: location.stateCode,
    countryCode: location.countryCode,
    stateFips: location.stateFips,
    countyFips: location.countyFips,
    countyName: location.countyName,
    latitude: location.latitude,
    longitude: location.longitude,
    precision: location.precision,
  };
}

function readLocalAnswers(): PreparednessAnswers {
  const recovery = readStoredObject(RECOVERY_STORAGE_KEY);
  const preparedness = readStoredObject(PREPAREDNESS_STORAGE_KEY);
  const recoveryLocation = recovery?.location;
  const precision: LocationInput['precision'] =
    isRecord(recoveryLocation) &&
    (recoveryLocation.precision === 'address' || recoveryLocation.precision === 'zip')
      ? recoveryLocation.precision
      : undefined;
  const location =
    isRecord(recoveryLocation) && typeof recoveryLocation.zip === 'string'
      ? {
          zip: recoveryLocation.zip,
          city: typeof recoveryLocation.city === 'string' ? recoveryLocation.city : undefined,
          stateCode:
            typeof recoveryLocation.stateCode === 'string' ? recoveryLocation.stateCode : undefined,
          stateFips:
            typeof recoveryLocation.stateFips === 'string' ? recoveryLocation.stateFips : undefined,
          countyFips:
            typeof recoveryLocation.countyFips === 'string'
              ? recoveryLocation.countyFips
              : undefined,
          countyName:
            typeof recoveryLocation.countyName === 'string'
              ? recoveryLocation.countyName
              : undefined,
          latitude:
            typeof recoveryLocation.latitude === 'number' ? recoveryLocation.latitude : undefined,
          longitude:
            typeof recoveryLocation.longitude === 'number' ? recoveryLocation.longitude : undefined,
          precision,
        }
      : null;

  const rawHousehold = recovery?.household ?? preparedness?.household;
  return {
    zip:
      (typeof recovery?.zipCode === 'string' && recovery.zipCode) ||
      (typeof preparedness?.zip === 'string' ? preparedness.zip : ''),
    home:
      (typeof recovery?.homeStatus === 'string' && recovery.homeStatus) ||
      (typeof preparedness?.home === 'string' ? preparedness.home : ''),
    household: normalizeHousehold(
      Array.isArray(rawHousehold)
        ? rawHousehold.filter((value): value is string => typeof value === 'string')
        : []
    ),
    primaryResidence:
      typeof recovery?.primaryResidence === 'boolean'
        ? recovery.primaryResidence
        : typeof preparedness?.primaryResidence === 'boolean'
          ? preparedness.primaryResidence
          : false,
    name:
      (typeof recovery?.name === 'string' && recovery.name) ||
      (typeof preparedness?.name === 'string' ? preparedness.name : ''),
    location,
  };
}

function getRecoveryOnlyInput(): Pick<
  CreateSituationInput,
  'timeline' | 'disaster' | 'helpTypes' | 'helpDetails' | 'insurance'
> {
  const draft = readStoredObject(RECOVERY_STORAGE_KEY);
  const stringValue = (value: unknown) => (typeof value === 'string' ? value : undefined);
  const stringArray = (value: unknown) =>
    Array.isArray(value)
      ? value.filter((item): item is string => typeof item === 'string')
      : undefined;

  return {
    timeline: stringValue(draft?.timeline),
    disaster: stringValue(draft?.disaster),
    helpTypes: stringArray(draft?.helpTypes),
    helpDetails: stringArray(draft?.helpDetails),
    insurance: stringArray(draft?.insurance),
  };
}

function saveLocalAnswers(answers: PreparednessAnswers) {
  const recoveryDraft = readStoredObject(RECOVERY_STORAGE_KEY) ?? {};
  const recoveryZip = typeof recoveryDraft.zipCode === 'string' ? recoveryDraft.zipCode : '';
  const recoveryLocation =
    recoveryZip === answers.zip && isRecord(recoveryDraft.location)
      ? recoveryDraft.location
      : answers.location?.zip === answers.zip
        ? answers.location
        : { zip: answers.zip };

  localStorage.setItem(
    RECOVERY_STORAGE_KEY,
    JSON.stringify({
      ...recoveryDraft,
      zipCode: answers.zip,
      location: recoveryLocation,
      homeStatus: answers.home,
      primaryResidence: answers.primaryResidence,
      household: answers.household,
      name: answers.name,
    })
  );
  localStorage.setItem(
    PREPAREDNESS_STORAGE_KEY,
    JSON.stringify({
      zip: answers.zip,
      home: answers.home,
      household: answers.household,
      primaryResidence: answers.primaryResidence,
      name: answers.name,
      updatedAt: new Date().toISOString(),
    })
  );
}

function getLocationInput(answers: PreparednessAnswers): LocationInput {
  return answers.location?.zip === answers.zip ? answers.location : { zip: answers.zip };
}

function QuizCard({ children }: { children: React.ReactNode }) {
  return <CardShell>{children}</CardShell>;
}

function Question({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <QuestionBlock title={title} hint={hint}>
      {children}
    </QuestionBlock>
  );
}

export default function PreparednessQuiz() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<PreparednessAnswers>(EMPTY_ANSWERS);
  const [situationId, setSituationId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [resolvedFor, setResolvedFor] = useState<string | null>(null);
  const [exitDialogOpen, setExitDialogOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const localAnswers = readLocalAnswers();
      if (user) {
        try {
          const { data } = await apolloClient.query<
            GetSituationsByUserQuery,
            GetSituationsByUserQueryVariables
          >({
            query: GetSituationsByUserDocument,
            variables: { userId: user.id },
            fetchPolicy: 'network-only',
          });
          const situation = data?.getSituationsByUser[0];
          if (!cancelled && situation) {
            setSituationId(situation.id);
            const location = toLocationInput(situation.location);
            setAnswers({
              zip: situation.location?.zip ?? localAnswers.zip,
              home: situation.homeStatus ?? localAnswers.home,
              household: situation.household?.length ? situation.household : localAnswers.household,
              primaryResidence: situation.primaryResidence ?? localAnswers.primaryResidence,
              name: localAnswers.name,
              location,
            });
          } else if (!cancelled) {
            setAnswers(localAnswers);
          }
        } catch (error) {
          console.error('[PreparednessQuiz] failed to load situation:', error);
          if (!cancelled) {
            setAnswers(localAnswers);
            setSaveError('We couldn’t load your saved situation. Please try again before saving.');
          }
        }
      } else if (!cancelled) {
        setAnswers(localAnswers);
      }

      if (!cancelled) setLoading(false);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const toggleHousehold = (value: string) => {
    setAnswers((current) => ({
      ...current,
      household: current.household.includes(value)
        ? current.household.filter((item) => item !== value)
        : [...current.household, value],
    }));
  };

  const resolveLocation = async (): Promise<boolean> => {
    const zip = answers.zip.trim();
    if (resolvedFor === zip && answers.location) return true;

    setLocating(true);
    setLocationError(null);
    try {
      const { data } = await apolloClient.query<GeocodeZipQuery, GeocodeZipQueryVariables>({
        query: GeocodeZipDocument,
        variables: { zip },
        fetchPolicy: 'network-only',
      });
      const result = data?.geocodeZip ?? null;
      if (!result) {
        setLocationError(ZIP_CODE_VERIFICATION_ERROR);
        return false;
      }

      setAnswers((current) => ({
        ...current,
        location: {
          zip: result.zip ?? zip,
          city: result.city,
          stateCode: result.stateCode,
          stateFips: result.stateFips,
          countyFips: result.countyFips,
          countyName: result.countyName,
          latitude: result.latitude,
          longitude: result.longitude,
          precision: result.precision,
        },
      }));
      setResolvedFor(zip);
      return true;
    } catch (error) {
      console.error('[PreparednessQuiz] location lookup failed:', error);
      setLocationError(ZIP_CODE_VERIFICATION_ERROR);
      return false;
    } finally {
      setLocating(false);
    }
  };

  const handleNext = async () => {
    if (step === 0 && !(await resolveLocation())) return;
    setStep((current) => current + 1);
  };

  const persistAnswers = async () => {
    let localSaveFailed = false;
    try {
      saveLocalAnswers(answers);
    } catch (error) {
      if (!user) throw error;
      console.error('[PreparednessQuiz] failed to save local draft:', error);
      localSaveFailed = true;
    }

    if (!user) return;

    const location = getLocationInput(answers);
    if (situationId) {
      const input: UpdateSituationInput = {
        location,
        homeStatus: answers.home,
        primaryResidence: answers.primaryResidence,
        household: answers.household,
        ...getRecoveryOnlyInput(),
      };
      await apolloClient.mutate<UpdateSituationMutation, UpdateSituationMutationVariables>({
        mutation: UpdateSituationDocument,
        variables: { id: situationId, input },
      });
      if (localSaveFailed) {
        setSaveError(
          'Your situation was saved, but your name could not be saved in this browser for the other quiz.'
        );
      }
      return;
    }

    const input: CreateSituationInput = {
      location,
      homeStatus: answers.home,
      primaryResidence: answers.primaryResidence,
      household: answers.household,
    };
    const { data } = await apolloClient.mutate<
      CreateSituationMutation,
      CreateSituationMutationVariables
    >({
      mutation: CreateSituationDocument,
      variables: { input },
    });
    const createdId = data?.createSituation.id;
    if (!createdId) throw new Error('Situation was not returned after saving.');
    setSituationId(createdId);
    if (localSaveFailed) {
      setSaveError(
        'Your situation was saved, but your name could not be saved in this browser for the other quiz.'
      );
    }
  };

  const save = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      await persistAnswers();
      navigate('/preparedness');
    } catch (error) {
      console.error('[PreparednessQuiz] failed to save answers:', error);
      setSaveError('We couldn’t save your answers. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAndExit = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      await persistAnswers();
      navigate(user ? '/' : '/create-account');
    } catch (error) {
      console.error('[PreparednessQuiz] failed to save answers:', error);
      setSaveError('We couldn’t save your answers. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const canContinue = [
    answers.zip.trim().length === 5,
    !!answers.home,
    answers.household.length > 0,
    true,
  ][step];

  if (loading) {
    return (
      <QuizCard>
        <Box
          sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1, py: 8 }}
        >
          <CircularProgress aria-label='Loading your answers' />
        </Box>
      </QuizCard>
    );
  }

  return (
    <QuizCard>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: { xs: 2, md: 4 },
          pt: { xs: 2.5, md: 3 },
          pb: 1,
        }}
      >
        <IconButton
          onClick={() => (step ? setStep(step - 1) : navigate('/'))}
          size='small'
          aria-label='back'
        >
          <ArrowBack />
        </IconButton>
        <StepDots current={step} total={QUESTION_COUNT} />
        <IconButton onClick={() => setExitDialogOpen(true)} size='small' aria-label='close'>
          <Close />
        </IconButton>
      </Box>

      <Box
        sx={{
          flex: 1,
          px: { xs: 3, md: 5 },
          pt: { xs: 2, md: 3 },
          pb: 2,
          width: '100%',
          maxWidth: 640,
          mx: 'auto',
        }}
      >
        {saveError && (
          <Alert severity='error' sx={{ mb: 2 }}>
            {saveError}
          </Alert>
        )}
        {step === 0 && (
          <Question title={QUIZ_CONTENT.location.title} hint={QUIZ_CONTENT.location.hint}>
            <TextField
              label={QUIZ_CONTENT.location.label}
              placeholder={QUIZ_CONTENT.location.placeholder}
              value={answers.zip}
              onChange={(event) => {
                const zip = event.target.value.replace(/\D/g, '').slice(0, 5);
                setLocationError(null);
                setResolvedFor(null);
                setAnswers((current) => ({
                  ...current,
                  zip,
                  location: null,
                }));
              }}
              inputProps={{ inputMode: 'numeric', maxLength: 5 }}
              autoComplete='postal-code'
              error={!!locationError}
              fullWidth
              autoFocus
            />
            {locationError && (
              <Typography
                variant='bodysmall'
                sx={{ color: 'var(--red-500)', fontStyle: 'italic', mt: 0.5 }}
              >
                {locationError}
              </Typography>
            )}
          </Question>
        )}
        {step === 1 && (
          <Question title={QUIZ_CONTENT.home.title} hint={QUIZ_CONTENT.home.hint}>
            <RadioGroup
              value={answers.home}
              onChange={(event) =>
                setAnswers((current) => ({ ...current, home: event.target.value }))
              }
            >
              {HOME_OPTIONS.map(({ value, label }) => (
                <FormControlLabel key={value} value={value} control={<Radio />} label={label} />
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
              label={QUIZ_CONTENT.primaryResidence}
              sx={{ mt: 1 }}
            />
          </Question>
        )}
        {step === 2 && (
          <Question title={QUIZ_CONTENT.household.title} hint={QUIZ_CONTENT.household.hint}>
            <FormGroup>
              {HOUSEHOLD_OPTIONS.map(({ value, label }) => {
                const justMe = answers.household.includes('just_me');
                const alwaysEnabled = JUST_ME_COMPATIBLE;
                const disabled = justMe && !alwaysEnabled.includes(value);
                return (
                  <FormControlLabel
                    key={value}
                    control={
                      <Checkbox
                        checked={answers.household.includes(value)}
                        disabled={disabled}
                        onChange={() => {
                          if (value === 'just_me') {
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
                                household: normalizeHousehold(['just_me', ...current.household]),
                              };
                            });
                          } else {
                            toggleHousehold(value);
                          }
                        }}
                      />
                    }
                    label={label}
                    sx={{ mb: 0.5 }}
                  />
                );
              })}
            </FormGroup>
          </Question>
        )}
        {step === 3 && (
          <Question title={QUIZ_CONTENT.name.title} hint={QUIZ_CONTENT.name.hint}>
            <Typography variant='bodysmall' sx={{ mb: 1, fontWeight: 500 }}>
              {QUIZ_CONTENT.name.label}
            </Typography>
            <TextField
              placeholder={QUIZ_CONTENT.name.placeholder}
              value={answers.name}
              onChange={(event) =>
                setAnswers((current) => ({ ...current, name: event.target.value }))
              }
              fullWidth
              autoFocus
            />
          </Question>
        )}
      </Box>

      <Box
        sx={{
          px: { xs: 3, md: 5 },
          pb: { xs: 3, md: 4 },
          pt: 1,
          width: '100%',
          maxWidth: 640,
          mx: 'auto',
        }}
      >
        <Button
          variant='contained'
          size='large'
          fullWidth
          disabled={!canContinue || saving || locating}
          onClick={() => (step === QUESTION_COUNT - 1 ? void save() : void handleNext())}
          sx={{ py: 1.75, mb: 1.5 }}
        >
          {locating ? (
            <CircularProgress size={24} color='inherit' aria-label='Finding your location' />
          ) : saving ? (
            'Saving…'
          ) : step === QUESTION_COUNT - 1 ? (
            'See my plan'
          ) : (
            'Next'
          )}
        </Button>
        <Typography
          variant='bodysmall'
          color='text.secondary'
          onClick={() => void handleSaveAndExit()}
          sx={{
            textDecoration: 'underline',
            cursor: saving ? 'default' : 'pointer',
            opacity: saving ? 0.5 : 1,
            textAlign: 'center',
            py: 1,
          }}
        >
          Save and come back later
        </Typography>
      </Box>
      <QuizExitDialog
        open={exitDialogOpen}
        onClose={() => setExitDialogOpen(false)}
        onSave={() => void handleSaveAndExit()}
        onLeave={() => navigate('/')}
        saving={saving}
      />
    </QuizCard>
  );
}
