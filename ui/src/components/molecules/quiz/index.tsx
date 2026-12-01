import type { ReactNode } from 'react';
import { Box, Typography } from '../../base-web';
import { colors } from '../../../theme';

export function StepDots({
  current,
  total,
  keys,
}: {
  current: number;
  total: number;
  keys?: readonly string[];
}) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
      {Array.from({ length: total }, (_, i) => (
        <Box
          key={keys?.[i] ?? `step-${i}`}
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

export function QuestionBlock({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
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
