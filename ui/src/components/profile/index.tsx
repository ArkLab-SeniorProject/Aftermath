import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth';
import { CONTENT_MAX_WIDTH } from '../../theme';
import { Alert, Box, Button, IconButton, Paper, Typography } from '../base-web';
import { ArrowBack } from '../icons';
import { CardShell } from '../molecules/card-shell';

export function ProfilePageShell({
  title,
  children,
  description,
  variant = 'screen',
  backTo = '/profile',
  backLabel = 'Back to profile',
  onBack,
}: {
  title: string;
  children: ReactNode;
  description?: string;
  variant?: 'screen' | 'question';
  backTo?: string;
  backLabel?: string;
  onBack?: () => void;
}) {
  const navigate = useNavigate();
  const handleBack = onBack ?? (() => navigate(backTo));
  return (
    <CardShell backgroundFixed bottomInset={72}>
      <Box
        sx={{
          maxWidth: CONTENT_MAX_WIDTH,
          mx: 'auto',
          px: 3,
          pt: { xs: 2.5, md: 3 },
          pb: 10,
          width: '100%',
        }}
      >
        {variant === 'screen' ? (
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <IconButton
              aria-label={backLabel}
              onClick={handleBack}
              sx={{ width: 40, height: 40, color: 'var(--text-primary)', ml: -1 }}
            >
              <ArrowBack />
            </IconButton>
            <Typography variant='h5' fontWeight={700} sx={{ ml: 1 }}>
              {title}
            </Typography>
          </Box>
        ) : (
          <>
            <IconButton
              aria-label={backLabel}
              onClick={handleBack}
              sx={{ width: 40, height: 40, color: 'var(--text-primary)', ml: -1, mb: 1 }}
            >
              <ArrowBack />
            </IconButton>
            <Typography variant='h4' fontWeight={700} sx={{ mb: 1 }}>
              {title}
            </Typography>
            {description && (
              <Typography variant='body1' color='var(--text-secondary)' sx={{ mb: 3 }}>
                {description}
              </Typography>
            )}
          </>
        )}
        {children}
      </Box>
    </CardShell>
  );
}

export function ProfileNotice({ children }: { children: ReactNode }) {
  return (
    <Alert severity='error' sx={{ my: 2 }}>
      {children}
    </Alert>
  );
}

export function SignInToEdit() {
  const { user } = useAuth();
  const navigate = useNavigate();
  if (user) return null;
  return (
    <Paper sx={{ p: 3, mt: 2, textAlign: 'center' }}>
      <Typography variant='body1' gutterBottom>
        Sign in to manage your account and saved situation.
      </Typography>
      <Button variant='contained' onClick={() => navigate('/login')}>
        Sign in
      </Button>
    </Paper>
  );
}

export function SectionCard({
  title,
  value,
}: {
  title: string;
  value: ReactNode;
}) {
  return (
    <Box
      sx={{
        mb: 2,
        pb: 2,
        borderBottom: '1px solid var(--border-default)',
      }}
    >
      <Typography variant='subtitle1' fontWeight={700} sx={{ mb: 0.5 }}>
        {title}
      </Typography>
      <Box sx={{ fontSize: '0.925rem', lineHeight: 1.6, color: 'var(--text-tertiary)' }}>
        {value}
      </Box>
    </Box>
  );
}
