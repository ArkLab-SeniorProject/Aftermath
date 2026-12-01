import { LightTheme, createTheme } from 'baseui';

export const CONTENT_MAX_WIDTH = 600;

export const colors = {
  black: '#1A1A1A',
  darkGray: '#3A3A3A',
  mediumGray: '#6B6B6B',
  dimGray: '#575757',
  lightGray: '#F5F5F5',
  white: '#FFFFFF',
  teal: '#062F41',
  tealAccent: '#14506B',
  tealDark: '#064052',
  paleBlue: '#EAF4F8',
  blue: '#145394',
  purple: '#5E3A9D',
  border: '#E0E0E0',
  heroGray: '#C8C8C8',
  surface: '#FFFFFF',
  canvas: '#F5F5F5',
  focus: '#062F41',
  inputBorder: '#8A8A8A',
  disabled: '#9E9E9E',
  disabledText: '#5D5D5D',
  disabledSurface: '#E5E5E5',
  selectedSurface: '#EAF4F8',
  lightBorder: '#D5D5D5',
  mutedSurface: '#E8E8E8',
  progressTrack: '#E7E7E7',
  lavenderBorder: '#DED9E6',
  sectionBg: '#F7FBFC',
  sectionBorder: '#E3EFF2',
  error: '#B3261E',
  errorText: '#8B1D16',
  errorSurface: '#FCE8E6',
  success: '#176B37',
  successSurface: '#E6F4EA',
  warning: '#7A4D00',
  warningSurface: '#FFF4D6',
  info: '#174EA6',
  infoSurface: '#E8F0FE',
  alertBg: '#FBECEC',
  alertIconBg: '#E8897F',
  alertIconText: '#542A27',
};

export const categoryColors = {
  health:     { bg: '#FBE8FA', text: '#A40079' },
  repairs:    { bg: '#E3EFFF', text: '#145394' },
  housing:    { bg: '#E7E9FF', text: '#272B9D' },
  belongings: { bg: '#F9E4EF', text: '#A51F50' },
} as const;

export const artworkPatterns = {
  guide:
    'repeating-linear-gradient(180deg, transparent 0 8px, rgba(102, 71, 133, 0.08) 8px 10px), linear-gradient(135deg, #F3EDFA, #E8DEF3)',
  blue:
    'repeating-linear-gradient(0deg, transparent 0 19px, rgba(57, 110, 169, 0.14) 19px 20px), repeating-linear-gradient(90deg, transparent 0 21px, rgba(57, 110, 169, 0.14) 21px 22px), linear-gradient(135deg, #E3F0FF, #D7E9FC)',
} as const;

export const fontSizes = {
  xs: '12px',
  sm: '13px',
  base: '14px',
  md: '15px',
  lg: '16px',
  xl: '18px',
  '2xl': '28px',
} as const;

export const heroPattern =
  'linear-gradient(155deg, transparent 0 24%, rgba(108, 157, 177, 0.18) 24.1%, transparent 24.4%), linear-gradient(25deg, transparent 0 67%, rgba(108, 157, 177, 0.16) 67.1%, transparent 67.4%), linear-gradient(145deg, transparent 0 82%, rgba(108, 157, 177, 0.14) 82.1%, transparent 82.4%)';

export const radii = {
  control: '10px',
  card: '16px',
  pill: '999px',
};

export const cardShellRadius = { xs: '24px 24px 0 0', md: '32px 32px 0 0' };
export const cardShellShadow = { md: '0 -4px 24px rgba(0,0,0,0.08)' };
export const cardShellMaxWidth = { md: 720, lg: 800 };

export const baseWebTheme = createTheme({
  colors: {
    ...LightTheme.colors,
    primary: colors.teal,
    primaryA: colors.teal,
    primaryB: colors.white,
    accent: colors.mediumGray,
    borderAccent: colors.teal,
    borderSelected: colors.teal,
    buttonPrimaryFill: colors.teal,
    buttonPrimaryText: colors.white,
    buttonPrimaryHover: '#0A3B50',
    buttonPrimaryActive: '#041F2B',
    buttonPrimarySelectedFill: colors.teal,
    buttonPrimarySelectedText: colors.white,
    buttonPrimaryLoadingFill: colors.teal,
    buttonPrimarySpinnerForeground: colors.white,
    tickFillSelected: colors.teal,
    tickFillSelectedHover: colors.teal,
    tickFillSelectedHoverActive: colors.teal,
  },
});
