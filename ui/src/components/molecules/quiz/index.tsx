import type { ReactNode } from 'react';
import { Box, Typography } from '../../base-web';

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
            bgcolor: 'var(--text-primary)',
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
        variant='h4'
        color='var(--text-primary)'
        sx={{ mb: 1.5 }}
      >
        {title}
      </Typography>
      {hint && (
        <Typography
          variant='body1'
          color='var(--text-secondary)'
          sx={{ mb: 3, whiteSpace: 'pre-line' }}
        >
          {hint}
        </Typography>
      )}
      {children}
    </Box>
  );
}
