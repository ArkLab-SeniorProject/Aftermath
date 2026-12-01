import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../../auth/useAuth';
import {
  GetSituationsByUserDocument,
  type GetSituationsByUserQuery,
  type GetSituationsByUserQueryVariables,
} from '../../generated';
import { apolloClient } from '../../lib/apollo-client';

export type SituationRecord = GetSituationsByUserQuery['getSituationsByUser'][number];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : [];
}

export function readLocalSituation(): SituationRecord | null {
  try {
    const raw = localStorage.getItem('recovery_quiz_answers');
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;

    return {
      __typename: 'Situation',
      id: 'local',
      userId: null,
      location:
        typeof parsed.zipCode === 'string' && parsed.zipCode
          ? { __typename: 'Location', zip: parsed.zipCode }
          : null,
      timeline: typeof parsed.timeline === 'string' ? parsed.timeline : '',
      disaster: typeof parsed.disaster === 'string' ? parsed.disaster : '',
      helpTypes: stringArray(parsed.helpTypes),
      helpDetails: stringArray(parsed.helpDetails),
      insurance: stringArray(parsed.insurance),
      homeStatus: typeof parsed.homeStatus === 'string' ? parsed.homeStatus : '',
      primaryResidence:
        typeof parsed.primaryResidence === 'boolean' ? parsed.primaryResidence : null,
      household: stringArray(parsed.household),
      femaApplied: null,
      createdAt: null,
      updatedAt: null,
    };
  } catch {
    return null;
  }
}

export function useSituationRecord() {
  const { user } = useAuth();
  const userId = user?.id;
  const [situation, setSituation] = useState<SituationRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestId = useRef(0);

  const refresh = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    setLoading(true);
    setError('');
    if (!userId) {
      setSituation(readLocalSituation());
      setLoading(false);
      return;
    }

    try {
      const { data } = await apolloClient.query<
        GetSituationsByUserQuery,
        GetSituationsByUserQueryVariables
      >({
        query: GetSituationsByUserDocument,
        variables: { userId },
        fetchPolicy: 'network-only',
      });
      if (currentRequestId === requestId.current) {
        setSituation(data?.getSituationsByUser[0] ?? readLocalSituation());
      }
    } catch (loadError) {
      if (currentRequestId === requestId.current) {
        setError(loadError instanceof Error ? loadError.message : 'Unable to load your situation.');
        setSituation(null);
      }
    } finally {
      if (currentRequestId === requestId.current) setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void refresh();
    return () => {
      requestId.current++;
    };
  }, [refresh]);

  return { situation, loading, error, refresh };
}

export const timelineOptions = [
  { value: 'happeningNow', label: "It's happening now or happened in the last few days" },
  { value: 'lt6months', label: 'Less than 6 months ago' },
  { value: '6to12months', label: '6 to 12 months ago' },
  { value: '1to3years', label: '1 to 3 years ago' },
  { value: 'gt3years', label: 'More than 3 years ago' },
  { value: 'unsure', label: "I'm not sure" },
];

export const helpTypeOptions = [
  { value: 'home_repair', label: 'Fixing my home' },
  { value: 'temporary_housing', label: 'Finding a place to stay' },
  { value: 'belongings_vehicles', label: 'Replacing my things' },
  { value: 'money_work', label: 'Covering bills and lost income' },
  { value: 'utilities', label: 'Getting power, water or heat back on' },
  { value: 'health_support', label: 'Paying for health care and finding support' },
  { value: 'unsure', label: "I'm not sure" },
];

export const helpDetailOptions = [
  ['needs_repairs', 'My home needs repairs, but I can still live there'],
  ['uninhabitable', "I can't safely live there right now"],
  ['destroyed', 'My home was destroyed'],
  ['debris', 'Trees or debris need to be cleared'],
  ['displaced', 'Staying with family or friends'],
  ['hotel_motel', 'Staying in a hotel or motel'],
  ['shelter', 'Staying in a shelter'],
  ['vehicle', 'Staying in my car'],
  ['nowhere_to_stay', "I don't have anywhere to stay right now"],
  ['moving', 'I need to move or store my things'],
  ['belongings', 'Furniture, clothing or appliances'],
  ['work_tools', 'Tools or equipment I need for work'],
  ['car', 'My car'],
  ['documents', 'Important papers or IDs'],
  ['lost_work', 'I lost work or income'],
  ['self_employed', "I work for myself and can't work right now"],
  ['bills', "I'm having trouble paying rent, a mortgage or bills"],
  ['food_now', "I can't afford enough food right now"],
  ['no_power', 'Power is out'],
  ['no_water', "Running water, or water that's safe to drink, is out"],
  ['no_heat', 'Heat or gas is out'],
  ['generator', "I'm using a generator or plan to use one"],
  ['medical', 'I or someone close to me was hurt in the disaster'],
  ['funeral', 'I need help paying for a funeral'],
  ['meds', 'I need to replace medicine or medical equipment'],
  ['talk', "I'd like someone to talk to"],
] as const;

export const insuranceOptions = [
  { value: 'ins_home', label: 'Home or renters insurance' },
  { value: 'ins_flood', label: 'Flood insurance' },
  { value: 'ins_car', label: 'Car insurance' },
];

export const homeOptions = [
  { value: 'own', label: 'I own my home' },
  { value: 'own_not_land', label: "I own my home but not the land it's on" },
  { value: 'rent', label: 'I rent my home' },
  { value: 'unstable_housing', label: "I don't have stable housing right now" },
  { value: 'prefer_not', label: 'Prefer not to say' },
];

export const householdOptions = [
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
