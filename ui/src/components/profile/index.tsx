import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth';
import { Alert, Box, Button, IconButton, Paper, Typography } from '../base-web';
import { ArrowBack, EditOutlined } from '../icons';
import { CardShell } from '../molecules/card-shell';
import { CONTENT_MAX_WIDTH, colors } from '../../theme';

export function ProfilePageShell({
  title,
  children,
  description,
  variant = 'screen',
  backTo = '/profile',
  backLabel = 'Back to profile',
}: {
  title: string;
  children: ReactNode;
  description?: string;
  variant?: 'screen' | 'question';
  backTo?: string;
  backLabel?: string;
}) {
  const navigate = useNavigate();
  return (
    <CardShell>
      <Box
        sx={{
          maxWidth: CONTENT_MAX_WIDTH,
          mx: 'auto',
          px: 3,
          pt: { xs: 2.5, md: 3 },
          pb: 2,
          width: '100%',
        }}
      >
        {variant === 'screen' ? (
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
            <IconButton
              aria-label={backLabel}
              onClick={() => navigate(backTo)}
              sx={{ width: 40, height: 40, color: colors.black, ml: -1 }}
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
              onClick={() => navigate(backTo)}
              sx={{ width: 40, height: 40, color: colors.black, ml: -1, mb: 1 }}
            >
              <ArrowBack />
            </IconButton>
            <Typography variant='h4' fontWeight={700} sx={{ mb: 1 }}>
              {title}
            </Typography>
            {description && (
              <Typography variant='body1' color='text.secondary' sx={{ mb: 3 }}>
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
  onEdit,
}: {
  title: string;
  value: ReactNode;
  onEdit: () => void;
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: 1.5,
        alignItems: 'flex-start',
        mb: 2,
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography variant='subtitle1' fontWeight={700} sx={{ mb: 0.5 }}>
          {title}
        </Typography>
        <Box sx={{ fontSize: '0.925rem', lineHeight: 1.6, color: colors.mediumGray }}>{value}</Box>
      </Box>
      <IconButton
        aria-label={`Edit ${title}`}
        onClick={onEdit}
        sx={{ width: 32, height: 32, color: colors.mediumGray, mt: -0.5, mr: -0.5 }}
      >
        <EditOutlined sx={{ fontSize: 18 }} />
      </IconButton>
    </Box>
  );
}
