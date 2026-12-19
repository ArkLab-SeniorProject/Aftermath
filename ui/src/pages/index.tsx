import { useNavigate } from 'react-router-dom';
import { Box, Button, Link, Typography } from '../components/base-web';
import { CardShell } from '../components/molecules/card-shell';

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <CardShell
      heroHeight={{ xs: '32vh', md: '40vh' }}
      heroMinHeight={{ xs: 200, md: 300 }}
      maxWidth={{ md: 960, lg: 1100 }}
      cardOverlap={{ xs: -6, md: -8 }}
      heroContent={
        <Typography
          variant='h6'
          sx={{ color: 'var(--text-primary)', fontWeight: 700, letterSpacing: '0.02em' }}
        >
          Aftermath
        </Typography>
      }
    >
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          flex: 1,
          px: { xs: 3, sm: 4, md: 8 },
          pt: { xs: 4, md: 6 },
          pb: { xs: 3, md: 4 },
          gap: { md: 8 },
        }}
      >
        <Box sx={{ flex: { md: 1 }, maxWidth: { md: 520 } }}>
          <Typography
            variant='h3'
            component='h1'
            sx={{
              fontWeight: 700,
              fontSize: { xs: '2rem', sm: '2.4rem', md: '2.8rem' },
              lineHeight: 1.15,
              mb: { xs: 2.5, md: 3 },
              color: 'var(--text-primary)',
            }}
          >
            A clear path forward.
          </Typography>

          <Typography
            variant='body'
            sx={{
              color: 'var(--text-primary)',
              mb: 1.5,
              fontSize: { xs: '0.95rem', md: '1.05rem' },
            }}
          >
            After a natural disaster, figuring out what to do next can feel overwhelming.
          </Typography>

          <Typography
            variant='body'
            sx={{
              color: 'var(--text-primary)',
              mb: { xs: 4, md: 5 },
              fontSize: { xs: '0.95rem', md: '1.05rem' },
            }}
          >
            Answer a few questions, and we'll guide you through insurance, housing, and aid, one
            step at a time.
          </Typography>
          <Typography
            variant='body'
            sx={{
              color: 'var(--text-primary)',
              mb: { xs: 4, md: 5 },
              fontSize: { xs: '0.95rem', md: '1.05rem' },
            }}
          >
            You can also create a plan to get ready for a future disaster.
          </Typography>
        </Box>

        <Box
          sx={{
            flex: { md: 1 },
            display: 'flex',
            flexDirection: 'column',
            justifyContent: { md: 'center' },
            maxWidth: { md: 440 },
          }}
        >
          <Button
            variant='contained'
            size='large'
            fullWidth
            sx={{ py: 1.75, fontSize: '0.95rem', mb: 1.5 }}
            onClick={() => navigate('/recovery/quiz')}
          >
            Create my recovery plan
          </Button>

          <Button
            variant='outlined'
            size='large'
            fullWidth
            sx={{ py: 1.75, fontSize: '0.95rem', mb: 3 }}
            onClick={() => navigate('/preparedness/quiz')}
          >
            Create my preparedness plan
          </Button>

          <Typography
            variant='caption'
            sx={{
              textAlign: 'center',
              color: 'var(--text-secondary)',
              display: 'block',
              mb: 3,
              fontSize: '0.8rem',
            }}
          >
            We do not collect or share your personal information.
          </Typography>
        </Box>
      </Box>

      <Box sx={{ textAlign: 'center', pb: { xs: 4, md: 5 }, px: 3 }}>
        <Typography variant='bodysmall' sx={{ mb: 1, color: 'var(--text-primary)' }}>
          Already have an account?{' '}
          <Link
            component='button'
            variant='bodysmall'
            onClick={() => navigate('/login')}
            underline='always'
            sx={{ color: 'var(--text-primary)', fontWeight: 600 }}
          >
            Sign in
          </Link>
        </Typography>

        <Typography variant='bodysmall' sx={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
          Terms, privacy policy, and data use
        </Typography>
      </Box>
    </CardShell>
  );
}
