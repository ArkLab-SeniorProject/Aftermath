import { useNavigate } from 'react-router-dom';
import { Box, IconButton, Typography } from '../base-web';
import { ArrowBack, Close } from '../icons';
import { CardShell } from '../molecules/card-shell';

export function AuthCard({
  children,
  onBack,
}: {
  children: React.ReactNode;
  onBack?: () => void;
}) {
  const navigate = useNavigate();

  return (
    <CardShell>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: { xs: 2, md: 4 },
          pt: { xs: 2.5, md: 3 },
          pb: 1,
        }}
      >
        <IconButton onClick={onBack ?? (() => navigate(-1))} size='small' aria-label='back'>
          <ArrowBack />
        </IconButton>
        <IconButton onClick={() => navigate('/')} size='small' aria-label='close'>
          <Close />
        </IconButton>
      </Box>

      <Box
        sx={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          px: { xs: 3, md: 5 },
          pb: { xs: 3, md: 4 },
          width: '100%',
          maxWidth: 640,
          mx: 'auto',
        }}
      >
        {children}
      </Box>

      <Box sx={{ textAlign: 'center', pb: { xs: 4, md: 5 }, px: 3 }}>
        <Typography variant='bodysmall' sx={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
          Terms, privacy policy, and data use
        </Typography>
      </Box>
    </CardShell>
  );
}
