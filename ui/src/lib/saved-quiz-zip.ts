// Finds the ZIP code the user gave in the recovery quiz, so the map can open there.
//
// Where the quiz answers live (see pages/recovery/quiz.tsx and lib/sync-recovery-situation.ts):
//   - on this browser, in localStorage "recovery_quiz_answers" (guests, and logged-in users
//     whose answers haven't synced yet)
//   - on the server, as the logged-in user's saved situation (getSituationsByUser)
// The browser copy is checked first because it's the most recent answer on this device.
//
// Only the ZIP is used: a street address must never end up in the map URL or the search bar.

import {
  GetSituationsByUserDocument,
  type GetSituationsByUserQuery,
  type GetSituationsByUserQueryVariables,
} from '../generated';
import { apolloClient } from './apollo-client';

const QUIZ_STORAGE_KEY = 'recovery_quiz_answers';

function asZip(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const zip = value.trim().slice(0, 5);
  return /^\d{5}$/.test(zip) ? zip : null;
}

// ZIP from the quiz answers saved in this browser
function zipFromThisBrowser(): string | null {
  try {
    const stored = localStorage.getItem(QUIZ_STORAGE_KEY);
    if (!stored) return null;
    const answers = JSON.parse(stored) as {
      zipCode?: unknown;
      location?: { zip?: unknown } | null;
    };
    // location.zip is the ZIP the Census Geocoder confirmed; zipCode is what was typed
    return asZip(answers.location?.zip) ?? asZip(answers.zipCode);
  } catch {
    return null; // storage blocked or bad JSON: just open the map empty
  }
}

// ZIP from the logged-in user's saved situation
async function zipFromAccount(userId: string): Promise<string | null> {
  try {
    const { data } = await apolloClient.query<
      GetSituationsByUserQuery,
      GetSituationsByUserQueryVariables
    >({
      query: GetSituationsByUserDocument,
      variables: { userId },
      fetchPolicy: 'network-only', // pick up a quiz they just finished or edited
    });
    const situations = data?.getSituationsByUser ?? [];
    for (const situation of situations) {
      const zip = asZip(situation.location?.zip);
      if (zip) return zip;
    }
    return null;
  } catch {
    return null; // offline or server error: just open the map empty
  }
}

export async function findSavedQuizZip(userId: string | null): Promise<string | null> {
  const local = zipFromThisBrowser();
  if (local) return local;
  return userId ? zipFromAccount(userId) : null;
}
