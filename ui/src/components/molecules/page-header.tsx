import { useAuth } from '../../auth/useAuth';
import { Box, Typography } from '../base-web';
import { fontSizes } from '../../theme';

function useDisplayName() {
  const { user } = useAuth();
  if (user) {
    return user.firstName?.trim() || user.email?.split('@')[0] || 'friend';
  }
  try {
    const stored = localStorage.getItem('recovery_quiz_answers');
    if (stored) {
      const answers = JSON.parse(stored);
      if (answers.name?.trim()) return answers.name.trim();
    }
  } catch {}
  return 'friend';
}

export function PageHeader({ title }: { title: string }) {
  const displayName = useDisplayName();

  return (
    <Box sx={{ mb: 2.5 }}>
      <Typography
        sx={{
          mb: 0.5,
          fontSize: fontSizes.sm,
          lineHeight: 1.4,
          textTransform: 'uppercase',
        }}
      >
        Hello, {displayName}
      </Typography>
      <Typography
        variant='h4'
        sx={{ fontSize: fontSizes['2xl'], lineHeight: 1.25, fontWeight: 600 }}
      >
        {title}
      </Typography>
    </Box>
  );
}
