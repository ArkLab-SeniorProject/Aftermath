import type { ReactNode } from 'react';
import { cardShellMaxWidth, cardShellRadius, cardShellShadow, heroPattern } from '../../../theme';
import { Box } from '../../base-web';

export interface CardShellProps {
  children: ReactNode;
  heroHeight?: { xs: string; md: string };
  heroMinHeight?: { xs: number; md: number };
  maxWidth?: Record<string, number>;
  heroContent?: ReactNode;
  cardOverlap?: { xs: number; md: number };
  backgroundFixed?: boolean;
  bottomInset?: number;
}

export function CardShell({
  children,
  heroHeight = { xs: '12vh', md: '14vh' },
  heroMinHeight = { xs: 80, md: 100 },
  maxWidth = cardShellMaxWidth,
  heroContent,
  cardOverlap = { xs: -2, md: -3 },
  backgroundFixed = false,
  bottomInset = 0,
}: CardShellProps) {
  return (
    <Box
      sx={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'var(--action-primary-subtle)',
        backgroundImage: heroPattern,
        ...(backgroundFixed ? { backgroundAttachment: 'fixed' } : {}),
        ...(bottomInset ? { mb: `-${bottomInset}px` } : {}),
      }}
    >
      <Box
        sx={{
          flexShrink: 0,
          height: heroHeight,
          minHeight: heroMinHeight,
          ...(heroContent
            ? {
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'center',
                pt: { xs: 3, md: 5 },
              }
            : {}),
        }}
      >
        {heroContent}
      </Box>
      <Box
        sx={{
          position: 'relative',
          mt: cardOverlap,
          borderRadius: cardShellRadius,
          bgcolor: 'var(--surface-default)',
          zIndex: 1,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          maxWidth,
          mx: 'auto',
          width: '100%',
          boxShadow: cardShellShadow,
        }}
      >
        {children}
      </Box>
    </Box>
  );
}

export default CardShell;
