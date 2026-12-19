import type { ReactNode } from 'react';
import { Box, Button, Dialog, IconButton, Typography } from '../../base-web';
import { Close } from '../../icons';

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
      <Typography variant='h4' color='var(--text-primary)' sx={{ mb: 1.5 }}>
        {title}
      </Typography>
      {hint && (
        <Typography
          variant='body'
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

export function QuizExitDialog({
  open,
  onClose,
  onSave,
  onLeave,
  saving = false,
}: {
  open: boolean;
  onClose: () => void;
  onSave: () => void;
  onLeave: () => void;
  saving?: boolean;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      disableEscapeKeyDown
      backdropColor='color-mix(in srgb, var(--primary-900) 85%, transparent)'
      size='min(360px, calc(100vw - 56px))'
      sx={{ p: 2.5 }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
        <Typography
          variant='bodysmall'
          component='h2'
          sx={{
            fontSize: '20px !important',
            lineHeight: '28px !important',
            fontWeight: 600,
            mb: 0,
          }}
        >
          Leave before you finish?
        </Typography>
        <IconButton onClick={onClose} size='small' aria-label='Close confirmation'>
          <Close />
        </IconButton>
      </Box>
      <Typography variant='bodysmall' sx={{ color: 'var(--text-secondary)', mb: 1.75 }}>
        If you leave now, your answers won&apos;t be saved. Create a free account to save them and
        finish later.
      </Typography>
      <Button fullWidth size='large' disabled={saving} onClick={onSave} sx={{ py: 1.25, mb: 1 }}>
        Save my answers
      </Button>
      <Button
        fullWidth
        size='large'
        variant='outlined'
        disabled={saving}
        onClick={onClose}
        sx={{ py: 1.25, mb: 0.5 }}
      >
        Keep answering
      </Button>
      <Button
        fullWidth
        variant='text'
        disabled={saving}
        onClick={onLeave}
        sx={{
          color: 'var(--red-700)',
          textDecoration: 'underline',
          py: 0.75,
        }}
      >
        <Typography variant='bodysmall' component='span'>
          Leave without saving
        </Typography>
      </Button>
    </Dialog>
  );
}
