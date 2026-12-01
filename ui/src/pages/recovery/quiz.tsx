import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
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
  type CreateSituationMutation,
  type CreateSituationMutationVariables,
  type DisasterOption,
  GeocodeAddressDocument,
  type GeocodeAddressQuery,
  type GeocodeAddressQueryVariables,
  type GeocodeResult,
  GeocodeZipDocument,
  type GeocodeZipQuery,
  type GeocodeZipQueryVariables,
  GetDisastersForLocationDocument,
  type GetDisastersForLocationQuery,
  type GetDisastersForLocationQueryVariables,
  GetSituationsByUserDocument,
  type GetSituationsByUserQuery,
  type GetSituationsByUserQueryVariables,
  UpdateSituationDocument,
  type UpdateSituationMutation,
  type UpdateSituationMutationVariables,
} from '../../generated';
import { apolloClient } from '../../lib/apollo-client';
import {
  deriveQuizStep,
  quizAnswersToInput,
  situationToQuizAnswers,
} from '../../lib/situation-utils';
import { colors } from '../../theme';

const TOTAL_STEPS_LOGGED_IN = 7; // steps 0-6
const TOTAL_STEPS_LOGGED_OUT = 9; // steps 0-6 + name (7) + ending (8)

const TIMELINE_OPTIONS = [
  { value: 'happeningNow', label: "It's happening now or happened in the last few days" },
  { value: 'lt6months', label: 'Less than 6 months' },
  { value: '6to12months', label: '6 to 12 months' },
  { value: '1to3years', label: '1 to 3 years' },
  { value: 'gt3years', label: 'More than 3 years' },
  { value: 'unsure', label: "I'm not sure" },
];

interface RecoveryQuizRouteState {
  answers?: RecoveryQuizAnswers;
  situationId?: string | null;
  step?: number;
}

type DisasterChoice = Pick<DisasterOption, 'id' | 'title' | 'incidentBeginDate'>;

const HELP_OPTIONS = [
  {
    value: 'home_repair',
    label: 'Fixing my home',
    description: 'Repairing, rebuilding or cleaning up your home.',
  },
  {
    value: 'temporary_housing',
    label: 'Finding a place to stay',
    description: 'Finding and paying for a safe place to stay.',
  },
  {
    value: 'belongings_vehicles',
    label: 'Replacing my things',
    description: 'Replacing what was damaged or lost, like furniture, tools or your car.',
  },
  {
    value: 'money_work',
    label: 'Covering bills and lost income',
    description:
      'Getting by when a disaster affects your income, like covering bills or getting food.',
  },
  {
    value: 'utilities',
    label: 'Getting power, water or heat back on',
    description: 'Staying safe while services are out, and getting them back on.',
  },
  {
    value: 'health_support',
    label: 'Paying for health care and finding support',
    description: 'Guidance on medical needs and costs, and someone to talk to.',
  },
  {
    value: 'unsure',
    label: "I'm not sure",
    description: "We'll show you where to start.",
  },
];

const HOME_OPTIONS = [
  { value: 'own', label: 'I own my home' },
  { value: 'own_not_land', label: "I own my home but not the land it's on" },
  { value: 'rent', label: 'I rent my home' },
  {
    value: 'unstable_housing',
    label: "I don't have stable housing right now",
    description: 'For example, staying with family or friends, in a shelter, or in a car',
  },
  { value: 'prefer_not', label: 'Prefer not to say' },
];

const HOUSEHOLD_OPTIONS = [
  { value: 'just_me', label: 'Just me' },
  { value: 'partner', label: 'A partner or spouse' },
  { value: 'kids', label: 'Children' },
  { value: 'older', label: 'Someone 65 or older, including me' },
  { value: 'medical_needs', label: 'Someone with medical needs, including me' },
  { value: 'access_needs', label: 'Someone with a disability, including me' },
  { value: 'family', label: 'Other family or friends' },
  { value: 'roommates', label: 'Roommates' },
  { value: 'pets', label: 'Pets' },
  { value: 'prefer_not', label: 'Prefer not to say' },
];

type DetailOption = [value: string, label: string];

type DetailGroup = {
  category: string;
  label: string;
  selection: 'single' | 'multiple';
  hint?: string;
  options: DetailOption[];
  checkboxOptions?: DetailOption[];
};

const DETAIL_GROUPS: DetailGroup[] = [
  {
    category: 'home_repair',
    label: 'What happened to your home?',
    selection: 'single',
    options: [
      ['needs_repairs', 'My home needs repairs, but I can still live there'],
      ['uninhabitable', "I can't safely live there right now"],
      ['destroyed', 'My home was destroyed'],
      ['debris', 'Trees or debris need to be cleared'],
    ],
  },
  {
    category: 'temporary_housing',
    label: 'Where are you staying right now?',
    selection: 'single',
    options: [
      ['displaced', 'With family or friends'],
      ['hotel_motel', 'In a hotel or motel'],
      ['shelter', 'In a shelter'],
      ['vehicle', 'In my car'],
      ['nowhere_to_stay', "I don't have anywhere to stay right now"],
    ],
    checkboxOptions: [['moving', 'I also need to move or store my things']],
  },
  {
    category: 'belongings_vehicles',
    label: 'What was damaged or lost?',
    selection: 'multiple',
    options: [
      ['belongings', 'Furniture, clothing or appliances'],
      ['work_tools', 'Tools or equipment I need for work'],
      ['car', 'My car'],
      ['documents', 'Important papers or IDs'],
    ],
  },
  {
    category: 'money_work',
    label: "What's going on with your work or money?",
    selection: 'multiple',
    options: [
      ['lost_work', 'I lost work or income'],
      ['self_employed', "I work for myself and can't work right now"],
      ['bills', "I'm having trouble paying rent, a mortgage or bills"],
      ['food_now', "I can't afford enough food right now"],
    ],
  },
  {
    category: 'utilities',
    label: "What's out at your home right now?",
    selection: 'multiple',
    hint: "Choose each one that's out, even if a generator is covering it for now.",
    options: [
      ['no_power', 'Power'],
      ['no_water', "Running water, or water that's safe to drink"],
      ['no_heat', 'Heat or gas'],
      ['generator', "I'm using a generator or plan to use one"],
    ],
  },
  {
    category: 'health_support',
    label: 'Which of these apply to you?',
    selection: 'multiple',
    options: [
      ['medical', 'I or someone close to me was hurt in the disaster'],
      ['funeral', 'I need help paying for a funeral'],
      ['meds', 'I need to replace medicine or medical equipment'],
      ['talk', "I'd like someone to talk to"],
    ],
  },
];

function normalizeHelpDetails(helpDetails: string[]): string[] {
  let normalized = helpDetails;
  for (const group of DETAIL_GROUPS) {
    if (group.selection !== 'single') continue;
    const selected = helpDetails.find((value) =>
      group.options.some(([option]) => option === value)
    );
    if (selected) {
      normalized = [
        ...normalized.filter((value) => !group.options.some(([option]) => option === value)),
        selected,
      ];
    }
  }
  return normalized;
}

export interface QuizLocation {
  zip?: string | null;
  city?: string | null;
  stateCode?: string | null;
  stateFips?: string | null;
  countyFips?: string | null;
  countyName?: string | null;
  latitude: number;
  longitude: number;
  precision: 'address' | 'zip';
}

export interface RecoveryQuizAnswers {
  zipCode: string;
  location: QuizLocation | null;
  timeline: string;
  disaster: string;
  helpTypes: string[];
  helpDetails: string[];
  insurance: string[];
  primaryResidence: boolean;
  homeStatus: string;
  household: string[];
  name: string;
}

const EMPTY_ANSWERS: RecoveryQuizAnswers = {
  zipCode: '',
  location: null,
  timeline: '',
  disaster: '',
  helpTypes: [],
  helpDetails: [],
  insurance: [],
  primaryResidence: true,
  homeStatus: '',
  household: [],
  name: '',
};

const ANON_STORAGE_KEY = 'recovery_quiz_answers';

function loadAnonDraft(): RecoveryQuizAnswers | null {
  try {
    const stored = localStorage.getItem(ANON_STORAGE_KEY);
    if (!stored) return null;

    const parsed: unknown = JSON.parse(stored);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;

    const draft = parsed as Partial<RecoveryQuizAnswers>;
    const stringArray = (value: unknown): string[] =>
      Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

    return {
      ...EMPTY_ANSWERS,
      ...draft,
      zipCode: typeof draft.zipCode === 'string' ? draft.zipCode : '',
      location: draft.location && typeof draft.location === 'object' ? draft.location : null,
      timeline: typeof draft.timeline === 'string' ? draft.timeline : '',
      disaster: typeof draft.disaster === 'string' ? draft.disaster : '',
      helpTypes: stringArray(draft.helpTypes),
      helpDetails: normalizeHelpDetails(stringArray(draft.helpDetails)),
      insurance: stringArray(draft.insurance),
      primaryResidence: typeof draft.primaryResidence === 'boolean' ? draft.primaryResidence : true,
      homeStatus: typeof draft.homeStatus === 'string' ? draft.homeStatus : '',
      household: stringArray(draft.household),
      name: typeof draft.name === 'string' ? draft.name : '',
    };
  } catch {
    /* ignore */
  }
  return null;
}

function loadSavedQuizName(): string {
  const recoveryName = loadAnonDraft()?.name.trim();
  if (recoveryName) return recoveryName;

  try {
    const stored = localStorage.getItem('preparedness_quiz_answers');
    if (!stored) return '';
    const parsed: unknown = JSON.parse(stored);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return '';
    const name = (parsed as { name?: unknown }).name;
    return typeof name === 'string' ? name : '';
  } catch {
    return '';
  }
}

function saveAnonDraft(answers: RecoveryQuizAnswers) {
  try {
    localStorage.setItem(ANON_STORAGE_KEY, JSON.stringify(answers));
  } catch {
    /* ignore */
  }
}

function clearAnonDraft() {
  try {
    localStorage.removeItem(ANON_STORAGE_KEY);
    localStorage.removeItem('recovery_quiz_complete');
    localStorage.removeItem('recovery_quiz_draft_step');
  } catch {
    /* ignore */
  }
}

async function saveSituationToServer(
  situationId: string | null,
  answers: RecoveryQuizAnswers
): Promise<string | null> {
  const input = quizAnswersToInput(answers);
  if (situationId) {
    await apolloClient.mutate<UpdateSituationMutation, UpdateSituationMutationVariables>({
      mutation: UpdateSituationDocument,
      variables: { id: situationId, input },
    });
    return situationId;
  }
  const { data } = await apolloClient.mutate<
    CreateSituationMutation,
    CreateSituationMutationVariables
  >({
    mutation: CreateSituationDocument,
    variables: { input },
  });
  return data?.createSituation.id ?? null;
}

function toQuizLocation(result: GeocodeResult): QuizLocation {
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

const DOT_KEYS = Array.from({ length: TOTAL_STEPS_LOGGED_OUT - 1 }, (_, i) => `step-${i}`);

function StepDots({ current, total }: { current: number; total: number }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
      {DOT_KEYS.slice(0, total).map((key, i) => (
        <Box
          key={key}
          sx={{
            height: 8,
            borderRadius: 4,
            bgcolor: colors.black,
            width: i === current ? 24 : 8,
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
          sx={{
            color: colors.black,
            fontWeight: 700,
            letterSpacing: '0.02em',
          }}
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

function StepWrapper({
  question,
  hint,
  children,
}: {
  question: string;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <Box>
      <Typography
        variant='h5'
        sx={{
          fontWeight: 700,
          fontSize: { xs: '1.5rem', md: '1.75rem' },
          mb: 1.5,
        }}
      >
        {question}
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

export default function RecoveryQuiz() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<RecoveryQuizAnswers>(EMPTY_ANSWERS);
  const [situationId, setSituationId] = useState<string | null>(null);

  // Geocoder state
  const [street, setStreet] = useState('');
  const [resolvedFor, setResolvedFor] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [locationNote, setLocationNote] = useState<string | null>(null);

  // FEMA disaster state
  const [disasterOptions, setDisasterOptions] = useState<DisasterChoice[]>([]);
  const [disastersLoading, setDisastersLoading] = useState(false);
  const [disastersFailed, setDisastersFailed] = useState(false);

  const totalSteps = user ? TOTAL_STEPS_LOGGED_IN : TOTAL_STEPS_LOGGED_OUT;
  const isSubmitStep = !!user && step === 6;

  const stateFips = answers.location?.stateFips;
  const countyFips = answers.location?.countyFips;
  const timeline = answers.timeline;

  // Load FEMA disasters for the user's county and timeline
  useEffect(() => {
    if (step !== 2) return;
    if (!stateFips || !countyFips) {
      setDisasterOptions([]);
      setDisastersFailed(true);
      return;
    }
    let cancelled = false;
    setDisastersLoading(true);
    setDisastersFailed(false);
    apolloClient
      .query<GetDisastersForLocationQuery, GetDisastersForLocationQueryVariables>({
        query: GetDisastersForLocationDocument,
        variables: { stateFips, countyFips, timeline },
      })
      .then(({ data }) => {
        if (!cancelled) setDisasterOptions(data?.getDisastersForLocation ?? []);
      })
      .catch((err) => {
        console.error('[RecoveryQuiz] disaster lookup failed:', err);
        if (!cancelled) setDisastersFailed(true);
      })
      .finally(() => {
        if (!cancelled) setDisastersLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [step, stateFips, countyFips, timeline]);

  // Load existing situation or anonymous draft on mount
  useEffect(() => {
    let cancelled = false;

    async function load() {
      let loaded = false;
      const resumeState = location.state as RecoveryQuizRouteState | null;

      if (
        resumeState?.answers &&
        typeof resumeState.step === 'number' &&
        Number.isInteger(resumeState.step)
      ) {
        setSituationId(resumeState.situationId ?? null);
        setAnswers({
          ...resumeState.answers,
          helpDetails: normalizeHelpDetails(resumeState.answers.helpDetails),
        });
        setStep(resumeState.step);
        loaded = true;
      }

      if (user && !loaded) {
        try {
          const { data } = await apolloClient.query<
            GetSituationsByUserQuery,
            GetSituationsByUserQueryVariables
          >({
            query: GetSituationsByUserDocument,
            variables: { userId: user.id },
            fetchPolicy: 'network-only',
          });
          if (!cancelled && data?.getSituationsByUser.length) {
            const record = data.getSituationsByUser[0];
            const restored = situationToQuizAnswers(record);
            setSituationId(record.id);
            setAnswers({
              ...restored,
              name: loadSavedQuizName(),
              helpDetails: normalizeHelpDetails(restored.helpDetails),
            });
            setStep(deriveQuizStep(restored, true));
            loaded = true;
          }
        } catch {
          // fall through to anonymous draft
        }
      }

      if (!cancelled && !loaded) {
        const draft = loadAnonDraft();
        if (draft) {
          setAnswers(draft);
          setStep(deriveQuizStep(draft, false));
        }
      }

      if (!cancelled) setLoading(false);
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [location.state, user]);

  // Geocode address/ZIP to get county FIPS codes
  const resolveLocation = async (): Promise<boolean> => {
    const zip = answers.zipCode.trim();
    const trimmedStreet = street.trim();
    const key = `${trimmedStreet}|${zip}`;
    if (resolvedFor === key && answers.location) return true;

    setLocating(true);
    setLocationError(null);
    setLocationNote(null);
    try {
      let result: GeocodeResult | null = null;
      if (trimmedStreet) {
        const { data } = await apolloClient.query<
          GeocodeAddressQuery,
          GeocodeAddressQueryVariables
        >({
          query: GeocodeAddressDocument,
          variables: { address: `${trimmedStreet}, ${zip}` },
          fetchPolicy: 'network-only',
        });
        result = data?.geocodeAddress ?? null;
        if (!result) {
          setLocationNote("We couldn't match that street address, so we're using your ZIP code.");
        }
      }
      if (!result) {
        const { data } = await apolloClient.query<GeocodeZipQuery, GeocodeZipQueryVariables>({
          query: GeocodeZipDocument,
          variables: { zip },
        });
        result = data?.geocodeZip ?? null;
      }
      if (!result) {
        setLocationError("We couldn't find that ZIP code. Please check it and try again.");
        return false;
      }

      const location = toQuizLocation(result);
      setAnswers((prev) => ({
        ...prev,
        location,
        disaster: prev.location?.countyFips === location.countyFips ? prev.disaster : '',
      }));
      setResolvedFor(key);
      return true;
    } catch (err) {
      console.error('[RecoveryQuiz] location lookup failed:', err);
      setAnswers((prev) => ({ ...prev, location: null }));
      setResolvedFor(null);
      return true;
    } finally {
      setLocating(false);
    }
  };

  const persistAnswers = async (answersToSave: RecoveryQuizAnswers) => {
    if (user) {
      try {
        const id = await saveSituationToServer(situationId, answersToSave);
        if (id) setSituationId(id);
        clearAnonDraft();
      } catch {
        saveAnonDraft(answersToSave);
      }
    } else {
      saveAnonDraft(answersToSave);
    }
  };

  const handleNext = async () => {
    if (step === 0 && !(await resolveLocation())) return;
    if (step === 1 && answers.timeline === 'happeningNow') {
      await persistAnswers(answers);
      navigate('/recovery/stay-safe', { state: { answers, situationId } });
      return;
    }
    if (step < totalSteps - 1) {
      setStep((s) => s + 1);
    }
  };

  const handleBack = () => {
    if (step > 0) setStep((s) => s - 1);
    else navigate('/');
  };

  const handleClose = () => {
    void persistAnswers(answers);
    navigate('/');
  };

  const handleFinish = () => {
    void persistAnswers(answers);
    navigate('/dashboard');
  };

  const handleSaveAndExit = () => {
    if (user) {
      void persistAnswers(answers);
      navigate('/');
    } else {
      saveAnonDraft(answers);
      navigate('/create-account');
    }
  };

  const toggleMulti = (
    field: 'helpTypes' | 'helpDetails' | 'insurance' | 'household',
    value: string
  ) => {
    setAnswers((prev) => ({
      ...prev,
      [field]: prev[field].includes(value)
        ? prev[field].filter((v: string) => v !== value)
        : [...prev[field], value],
    }));
  };

  const canContinue = (): boolean => {
    switch (step) {
      case 0:
        return answers.zipCode.trim().length === 5 && !locating;
      case 1:
        return !!answers.timeline;
      case 2:
        return !!answers.disaster;
      case 3:
        return answers.helpTypes.length > 0;
      case 4:
        return true;
      case 5:
        return !!answers.homeStatus;
      case 6:
        return answers.household.length > 0;
      case 7:
        return true;
      default:
        return false;
    }
  };

  const displayName = answers.name.trim() || 'friend';

  if (loading) {
    return (
      <QuizCard>
        <Box
          sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1, py: 8 }}
        >
          <CircularProgress />
        </Box>
      </QuizCard>
    );
  }

  if (!user && step === 8) {
    return (
      <QuizCard>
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
            Thank you, {displayName}. We&rsquo;ve put together your first steps.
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
            onClick={handleFinish}
          >
            See my plan
          </Button>

          {/* OR divider */}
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
            onClick={() => {
              saveAnonDraft(answers);
              navigate('/create-account');
            }}
          >
            Create an account
          </Button>
          <Typography variant='caption' color='text.secondary' sx={{ mt: 1, textAlign: 'center' }}>
            Create an account to save your progress.
          </Typography>
        </Box>
      </QuizCard>
    );
  }

  return (
    <QuizCard>
      {/* Navigation bar: back, dots, close */}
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
        <IconButton onClick={handleBack} size='small' aria-label='back'>
          <ArrowBack />
        </IconButton>
        <StepDots current={step} total={totalSteps - 1} />
        <IconButton onClick={handleClose} size='small' aria-label='close'>
          <Close />
        </IconButton>
      </Box>

      {/* Question content */}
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
        {step === 0 && (
          <StepWrapper
            question='Where are you located?'
            hint='We use your location to find disasters and help near you. A street address is optional but more accurate. We never save it.'
          >
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <TextField
                label='Enter your street address (optional)'
                placeholder='Ex. 123 Main St'
                value={street}
                onChange={(e) => setStreet(e.target.value.slice(0, 150))}
                autoComplete='street-address'
                fullWidth
                autoFocus
              />
              <TextField
                label='Enter your zipcode'
                placeholder='Ex. 90001'
                value={answers.zipCode}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '').slice(0, 5);
                  setAnswers((prev) => ({ ...prev, zipCode: val }));
                  setLocationError(null);
                }}
                inputProps={{ inputMode: 'numeric', maxLength: 5 }}
                autoComplete='postal-code'
                error={!!locationError}
                helperText={locationError ?? ' '}
                fullWidth
              />
            </Box>
          </StepWrapper>
        )}

        {step === 1 && (
          <StepWrapper
            question='When did the disaster happen?'
            hint='A rough estimate is fine. Some deadlines depend on the date.'
          >
            {locationNote && (
              <Alert severity='info' sx={{ mb: 2 }}>
                {locationNote}
              </Alert>
            )}
            <RadioGroup
              value={answers.timeline}
              onChange={(e) =>
                setAnswers((prev) => ({
                  ...prev,
                  timeline: e.target.value,
                  disaster: prev.timeline === e.target.value ? prev.disaster : '',
                }))
              }
            >
              {TIMELINE_OPTIONS.map((opt) => (
                <FormControlLabel
                  key={opt.value}
                  value={opt.value}
                  control={<Radio />}
                  label={opt.label}
                  sx={{ mb: 1 }}
                />
              ))}
            </RadioGroup>
          </StepWrapper>
        )}

        {step === 2 && (
          <StepWrapper
            question='Which disaster affected you most?'
            hint={disasterHint(answers, disasterOptions, disastersLoading, disastersFailed)}
          >
            {disastersLoading && (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
                <CircularProgress size={28} aria-label='Loading disasters' />
              </Box>
            )}
            {!disastersLoading && (
              <RadioGroup
                value={answers.disaster}
                onChange={(e) => setAnswers((prev) => ({ ...prev, disaster: e.target.value }))}
              >
                {disasterOptions.map((d) => (
                  <FormControlLabel
                    key={d.id}
                    value={d.id}
                    control={<Radio />}
                    label={formatDisasterLabel(d)}
                    sx={{ mb: 0.5 }}
                  />
                ))}
                <FormControlLabel
                  value='not_listed'
                  control={<Radio />}
                  label="I don't see my event"
                  sx={{ mb: 0.5 }}
                />
              </RadioGroup>
            )}
          </StepWrapper>
        )}

        {step === 3 && (
          <StepWrapper
            question='What do you need help with?'
            hint='Select all that apply. You can always change this later in your Profile.'
          >
            <FormGroup>
              {HELP_OPTIONS.map((opt) => (
                <FormControlLabel
                  key={opt.value}
                  control={
                    <Checkbox
                      checked={answers.helpTypes.includes(opt.value)}
                      onChange={() => toggleMulti('helpTypes', opt.value)}
                    />
                  }
                  label={
                    <Box>
                      <Typography variant='body1' sx={{ fontWeight: 500 }}>
                        {opt.label}
                      </Typography>
                      {'description' in opt && opt.description && (
                        <Typography
                          variant='body2'
                          color='text.secondary'
                          sx={{ fontSize: '0.85rem' }}
                        >
                          {opt.description}
                        </Typography>
                      )}
                    </Box>
                  }
                  sx={{ mb: 1.5, alignItems: 'flex-start' }}
                />
              ))}
            </FormGroup>
          </StepWrapper>
        )}

        {step === 4 && (
          <StepWrapper
            question='Tell us a bit more.'
            hint="Choose everything that's true for you right now, so we can show the guides that fit. You can change your answers any time in your profile."
          >
            <FormGroup>
              {answers.helpTypes.includes('unsure') ? (
                <Typography variant='body2' color='text.secondary' sx={{ mb: 2 }}>
                  We&apos;ll start with general recovery guidance.
                </Typography>
              ) : (
                DETAIL_GROUPS.filter(({ category }) => answers.helpTypes.includes(category)).map(
                  (group) => (
                    <Box key={group.category} sx={{ mb: 2 }}>
                      <Typography variant='subtitle1' fontWeight={600} sx={{ mb: 0.5 }}>
                        {group.label}
                      </Typography>
                      {'hint' in group && group.hint && (
                        <Typography variant='body2' color='text.secondary' sx={{ mb: 1 }}>
                          {group.hint}
                        </Typography>
                      )}
                      {group.selection === 'single' ? (
                        <RadioGroup
                          value={
                            answers.helpDetails.find((value) =>
                              group.options.some(([option]) => option === value)
                            ) ?? ''
                          }
                          onChange={(event) => {
                            const options = group.options.map(([value]) => value);
                            setAnswers((prev) => ({
                              ...prev,
                              helpDetails: [
                                ...prev.helpDetails.filter((value) => !options.includes(value)),
                                event.target.value,
                              ],
                            }));
                          }}
                        >
                          {group.options.map(([value, label]) => (
                            <FormControlLabel
                              key={value}
                              value={value}
                              control={<Radio />}
                              label={label}
                            />
                          ))}
                        </RadioGroup>
                      ) : (
                        group.options.map(([value, label]) => (
                          <FormControlLabel
                            key={value}
                            control={
                              <Checkbox
                                checked={answers.helpDetails.includes(value)}
                                onChange={() => toggleMulti('helpDetails', value)}
                              />
                            }
                            label={label}
                          />
                        ))
                      )}
                      {group.checkboxOptions?.map(([value, label]) => (
                        <FormControlLabel
                          key={value}
                          control={
                            <Checkbox
                              checked={answers.helpDetails.includes(value)}
                              onChange={() => toggleMulti('helpDetails', value)}
                            />
                          }
                          label={label}
                        />
                      ))}
                    </Box>
                  )
                )
              )}
              <Typography variant='subtitle1' fontWeight={600}>
                Do you have any of these?
              </Typography>
              {[
                ['ins_home', 'Home or renters insurance'],
                ['ins_flood', 'Flood insurance'],
                ['ins_car', 'Car insurance'],
                ['ins_none', 'None of these'],
                ['ins_unsure', "I'm not sure"],
              ].map(([value, label]) => (
                <FormControlLabel
                  key={value}
                  control={
                    <Checkbox
                      checked={answers.insurance.includes(value)}
                      onChange={() => toggleMulti('insurance', value)}
                    />
                  }
                  label={label}
                />
              ))}
            </FormGroup>
          </StepWrapper>
        )}

        {step === 5 && (
          <StepWrapper
            question='Which best describes your home?'
            hint='This helps us show the kinds of help that may apply to you.'
          >
            <RadioGroup
              value={answers.homeStatus}
              onChange={(e) => setAnswers((prev) => ({ ...prev, homeStatus: e.target.value }))}
            >
              {HOME_OPTIONS.map((opt) => (
                <FormControlLabel
                  key={opt.value}
                  value={opt.value}
                  control={<Radio />}
                  label={
                    'description' in opt && opt.description ? (
                      <Box>
                        <Typography variant='body1' sx={{ fontWeight: 500 }}>
                          {opt.label}
                        </Typography>
                        <Typography
                          variant='body2'
                          color='text.secondary'
                          sx={{ fontSize: '0.85rem' }}
                        >
                          {opt.description}
                        </Typography>
                      </Box>
                    ) : (
                      opt.label
                    )
                  }
                  sx={{
                    mb: 1.5,
                    ...('description' in opt && opt.description
                      ? { alignItems: 'flex-start' }
                      : {}),
                  }}
                />
              ))}
            </RadioGroup>
            <FormControlLabel
              control={
                <Checkbox
                  checked={answers.primaryResidence}
                  onChange={(event) =>
                    setAnswers((prev) => ({ ...prev, primaryResidence: event.target.checked }))
                  }
                />
              }
              label='This is where I live most of the year'
              sx={{ mt: 1 }}
            />
          </StepWrapper>
        )}

        {step === 6 && (
          <StepWrapper
            question='Who’s in your home?'
            hint='This helps us point you to help that fits everyone in your home. Select all that apply.'
          >
            <FormGroup>
              {HOUSEHOLD_OPTIONS.map((opt) => (
                <FormControlLabel
                  key={opt.value}
                  control={
                    <Checkbox
                      checked={answers.household.includes(opt.value)}
                      onChange={() => toggleMulti('household', opt.value)}
                    />
                  }
                  label={opt.label}
                  sx={{ mb: 0.5 }}
                />
              ))}
            </FormGroup>
          </StepWrapper>
        )}

        {!user && step === 7 && (
          <StepWrapper
            question='What would you like us to call you?'
            hint='Sharing your first name or nickname is optional. This helps us tailor the website to you.'
          >
            <Typography variant='body2' sx={{ mb: 1, fontWeight: 500 }}>
              Name or nickname
            </Typography>
            <TextField
              placeholder='Ex. Dahlia'
              value={answers.name}
              onChange={(e) => setAnswers((prev) => ({ ...prev, name: e.target.value }))}
              fullWidth
              autoFocus
            />
            <Button
              variant='outlined'
              size='large'
              fullWidth
              sx={{ mt: 2, py: 1.5 }}
              onClick={() => {
                setAnswers((prev) => ({ ...prev, name: '' }));
                handleNext();
              }}
            >
              Skip
            </Button>
          </StepWrapper>
        )}
      </Box>

      {/* Bottom buttons */}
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
          disabled={!canContinue()}
          onClick={isSubmitStep ? handleFinish : handleNext}
          sx={{ py: 1.75, mb: 1.5 }}
        >
          {locating ? (
            <CircularProgress size={24} color='inherit' aria-label='Finding your location' />
          ) : isSubmitStep ? (
            'Submit'
          ) : (
            'Next'
          )}
        </Button>
        <Button
          variant='outlined'
          size='large'
          fullWidth
          onClick={handleSaveAndExit}
          sx={{ py: 1.75 }}
        >
          Save and come back later
        </Button>
      </Box>
    </QuizCard>
  );
}

function placeName(location: QuizLocation | null): string | null {
  if (!location?.countyName) return null;
  return location.stateCode ? `${location.countyName}, ${location.stateCode}` : location.countyName;
}

function disasterHint(
  answers: RecoveryQuizAnswers,
  options: DisasterChoice[],
  loading: boolean,
  failed: boolean
): string {
  const place = placeName(answers.location);
  if (loading) return 'Looking up disasters declared in your area…';
  if (failed || !place) {
    return `We couldn't look up disasters for ${answers.zipCode} right now. Choose "I don't see my event" to keep going.`;
  }
  if (options.length === 0) {
    return `We didn't find federally declared disasters in ${place} during that time. Choose "I don't see my event" to keep going.`;
  }
  return `These federally declared disasters cover ${place} around that time. Pick the one that affected you most.`;
}

function toTitleCase(text: string): string {
  return text.toLowerCase().replace(/\b([a-z])/g, (c) => c.toUpperCase());
}

function formatDisasterLabel(d: DisasterChoice): string {
  const title = toTitleCase(d.title);
  if (!d.incidentBeginDate) return title;
  const date = new Date(d.incidentBeginDate);
  if (Number.isNaN(date.getTime())) return title;
  const when = date.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return `${title} — ${when}`;
}
