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
import {
  CreateSituationDocument,
  type CreateSituationInput,
  type CreateSituationMutation,
  type CreateSituationMutationVariables,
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
import { colors } from '../../theme';

const HOME_OPTIONS = [
  ['own', 'I own my home'],
  ['own_not_land', "I own my home but not the land it's on"],
  ['rent', 'I rent my home'],
  ['unstable_housing', "I don't have stable housing right now"],
  ['prefer_not', 'Prefer not to say'],
] as const;

const HOUSEHOLD_OPTIONS = [
  ['just_me', 'Just me'],
  ['partner', 'A partner or spouse'],
  ['kids', 'Children'],
  ['older', 'Someone 65 or older, including me'],
  ['medical_needs', 'Someone with medical needs, including me'],
  ['access_needs', 'Someone with a disability, including me'],
  ['family', 'Other family or friends'],
  ['roommates', 'Roommates'],
  ['pets', 'Pets'],
  ['prefer_not', 'Prefer not to say'],
] as const;

const RECOVERY_STORAGE_KEY = 'recovery_quiz_answers';
const PREPAREDNESS_STORAGE_KEY = 'preparedness_quiz_answers';
const QUESTION_COUNT = 4;
const STEP_KEYS = ['location', 'home', 'household', 'name'] as const;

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
  primaryResidence: true,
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
    household: Array.isArray(rawHousehold)
      ? rawHousehold.filter((value): value is string => typeof value === 'string')
      : [],
    primaryResidence:
      typeof recovery?.primaryResidence === 'boolean'
        ? recovery.primaryResidence
        : typeof preparedness?.primaryResidence === 'boolean'
          ? preparedness.primaryResidence
          : true,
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

function StepDots({ current, total }: { current: number; total: number }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
      {STEP_KEYS.slice(0, total).map((key, index) => (
        <Box
          key={key}
          sx={{
            height: 8,
            borderRadius: 4,
            bgcolor: colors.black,
            width: index === current ? 24 : 8,
            transition: 'width 0.2s ease',
          }}
        />
      ))}
    </Box>
  );
}

function QuizCard({ children }: { children: React.ReactNode }) {
  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: '#EAF4F8',
        backgroundImage:
          'linear-gradient(155deg, transparent 0 24%, rgba(108, 157, 177, 0.18) 24.1%, transparent 24.4%), linear-gradient(25deg, transparent 0 67%, rgba(108, 157, 177, 0.16) 67.1%, transparent 67.4%), linear-gradient(145deg, transparent 0 82%, rgba(108, 157, 177, 0.14) 82.1%, transparent 82.4%)',
      }}
    >
      <Box
        sx={{
          flexShrink: 0,
          height: { xs: '18vh', md: '20vh' },
          minHeight: { xs: 120, md: 160 },
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
          pt: { xs: 2, md: 4 },
        }}
      >
        <Typography
          variant='h6'
          sx={{ color: colors.black, fontWeight: 700, letterSpacing: '0.02em' }}
        >
          Aftermath
        </Typography>
      </Box>
      <Box
        sx={{
          position: 'relative',
          mt: { xs: -2, md: -3 },
          borderRadius: { xs: '24px 24px 0 0', md: '32px 32px 0 0' },
          bgcolor: 'background.paper',
          zIndex: 1,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          maxWidth: { md: 720, lg: 800 },
          mx: 'auto',
          width: '100%',
          boxShadow: { md: '0 -4px 24px rgba(0,0,0,0.08)' },
        }}
      >
        {children}
      </Box>
    </Box>
  );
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
    <Box>
      <Typography
        variant='h5'
        sx={{ fontWeight: 700, fontSize: { xs: '1.5rem', md: '1.75rem' }, mb: 1.5 }}
      >
        {title}
      </Typography>
      {hint && (
        <Typography variant='body2' color='text.secondary' sx={{ mb: 3 }}>
          {hint}
        </Typography>
      )}
      {children}
    </Box>
  );
}

export default function PreparednessQuiz() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<PreparednessAnswers>(EMPTY_ANSWERS);
  const [situationId, setSituationId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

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
      setStep(QUESTION_COUNT);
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
  const displayName = answers.name.trim() || 'friend';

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

  if (step === QUESTION_COUNT) {
    return (
      <QuizCard>
        {saveError && (
          <Alert severity='warning' sx={{ mx: 3, mt: 3 }}>
            {saveError}
          </Alert>
        )}
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            flex: 1,
            px: 3,
            pt: { xs: 6, md: 8 },
            pb: 6,
          }}
        >
          <Typography variant='h4' fontWeight={700} sx={{ mb: 1.5, textAlign: 'center' }}>
            Thank you, {displayName}. We&rsquo;ve put together your first steps for getting ready.
          </Typography>
          <Typography
            variant='body2'
            color='text.secondary'
            sx={{ mb: 4, textAlign: 'center', maxWidth: 360 }}
          >
            You can change your answers any time in Profile.
          </Typography>
          <Button
            variant='contained'
            size='large'
            fullWidth
            sx={{ py: 1.75, maxWidth: 400 }}
            onClick={() => navigate('/preparedness/checklist')}
          >
            See my plan
          </Button>

          {!user && (
            <>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  width: '100%',
                  maxWidth: 400,
                  my: 2,
                }}
              >
                <Box sx={{ flex: 1, borderBottom: '1px solid', borderColor: 'divider' }} />
                <Typography variant='body2' color='text.secondary' sx={{ px: 2 }}>
                  OR
                </Typography>
                <Box sx={{ flex: 1, borderBottom: '1px solid', borderColor: 'divider' }} />
              </Box>
              <Button
                variant='outlined'
                size='large'
                fullWidth
                sx={{ py: 1.75, maxWidth: 400 }}
                onClick={() => navigate('/create-account')}
              >
                Create an account
              </Button>
              <Typography
                variant='caption'
                color='text.secondary'
                sx={{ mt: 1, textAlign: 'center' }}
              >
                Create an account to save your progress.
              </Typography>
            </>
          )}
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
        <IconButton onClick={() => navigate('/')} size='small' aria-label='close'>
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
          <Question
            title='Where are you located?'
            hint='We use your ZIP code to find information and resources for your area.'
          >
            <TextField
              label='Enter your zipcode'
              placeholder='Ex. 90001'
              value={answers.zip}
              onChange={(event) =>
                setAnswers((current) => ({
                  ...current,
                  zip: event.target.value.replace(/\D/g, '').slice(0, 5),
                }))
              }
              inputProps={{ inputMode: 'numeric', maxLength: 5 }}
              autoComplete='postal-code'
              fullWidth
              autoFocus
            />
          </Question>
        )}
        {step === 1 && (
          <Question
            title='Which best describes your home?'
            hint='This helps us show the kinds of help that may apply to you.'
          >
            <RadioGroup
              value={answers.home}
              onChange={(event) =>
                setAnswers((current) => ({ ...current, home: event.target.value }))
              }
            >
              {HOME_OPTIONS.map(([value, label]) => (
                <FormControlLabel key={value} value={value} control={<Radio />} label={label} />
              ))}
            </RadioGroup>
          </Question>
        )}
        {step === 2 && (
          <Question
            title='Who’s in your home?'
            hint='This helps us point you to help that fits everyone in your home. Select all that apply.'
          >
            <FormGroup>
              {HOUSEHOLD_OPTIONS.map(([value, label]) => (
                <FormControlLabel
                  key={value}
                  control={
                    <Checkbox
                      checked={answers.household.includes(value)}
                      onChange={() => toggleHousehold(value)}
                    />
                  }
                  label={label}
                  sx={{ mb: 0.5 }}
                />
              ))}
            </FormGroup>
          </Question>
        )}
        {step === 3 && (
          <Question
            title='What would you like us to call you?'
            hint='Sharing your first name or nickname is optional. This helps us tailor the website to you.'
          >
            <Typography variant='body2' sx={{ mb: 1, fontWeight: 500 }}>
              Name or nickname
            </Typography>
            <TextField
              placeholder='Ex. Dahlia'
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
          disabled={!canContinue || saving}
          onClick={() => (step === QUESTION_COUNT - 1 ? void save() : setStep(step + 1))}
          sx={{ py: 1.75, mb: 1.5 }}
        >
          {saving ? 'Saving…' : 'Next'}
        </Button>
        <Button
          variant='outlined'
          size='large'
          fullWidth
          disabled={saving}
          onClick={() => void handleSaveAndExit()}
          sx={{ py: 1.75 }}
        >
          Save and come back later
        </Button>
      </Box>
    </QuizCard>
  );
}
