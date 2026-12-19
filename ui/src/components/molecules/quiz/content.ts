export const QUIZ_CONTENT = {
  location: {
    title: 'Where are you located?',
    hint: 'We use your ZIP code to find disasters and help near you.',
    label: 'Enter your zipcode',
    placeholder: 'Ex. 90001',
  },
  home: {
    title: 'Which best describes your home?',
    hint: 'This helps us show the kinds of help that may apply to you.',
  },
  household: {
    title: 'Who’s in your home?',
    hint: 'This helps us point you to help that fits everyone in your home. Select all that apply.',
  },
  name: {
    title: 'What would you like us to call you?',
    hint: 'Sharing your first name or nickname is optional. This helps us tailor the website to you.',
    label: 'Name or nickname',
    placeholder: 'Ex. Dahlia',
  },
  primaryResidence: 'This is where I live most of the year',
} as const;

export const HOME_OPTIONS = [
  { value: 'own', label: 'I own my home' },
  {
    value: 'own_not_land',
    label: "I own my home but not the land it's on (like a manufactured home)",
  },
  { value: 'rent', label: 'I rent my home' },
  { value: 'unstable_housing', label: "I don't have stable housing right now" },
  { value: 'prefer_not', label: 'Prefer not to say' },
] as const;

export const HOUSEHOLD_OPTIONS = [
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
] as const;
