import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Box, Button, IconButton, Link, Typography } from '../../components/base-web';
import { ArrowBack, Close } from '../../components/icons';
import type { RecoveryQuizAnswers } from './quiz';

interface StaySafeRouteState {
  answers?: RecoveryQuizAnswers;
  situationId?: string | null;
}

const safetyResources = [
  {
    title: 'Follow your local emergency officials',
    description: 'They share evacuation orders, road closures and where to go.',
    action: 'Find latest local information',
    href: 'https://www.ready.gov/alerts',
  },
  {
    title: 'Find a shelter',
    description: 'See open shelters near you on the map.',
    action: 'Find shelters near you',
    href: 'https://www.redcross.org/get-help/disaster-relief-and-recovery-services/find-an-open-shelter.html',
  },
  {
    title: 'Talk to someone',
    description: 'The Disaster Distress Helpline (DDH) is free, confidential and open 24/7.',
    action: '1-800-985-5990',
    href: 'tel:1-800-985-5990',
  },
];

export default function StaySafe() {
  const location = useLocation();
  const navigate = useNavigate();
  const state = location.state as StaySafeRouteState | null;

  if (!state?.answers || state.answers.timeline !== 'happeningNow') {
    return <Navigate to='/recovery/quiz' replace />;
  }

  const resumeQuiz = () => {
    navigate('/recovery/quiz', {
      state: { answers: state.answers, situationId: state.situationId, step: 1 },
    });
  };

  const continueQuiz = () => {
    navigate('/recovery/quiz', {
      state: { answers: state.answers, situationId: state.situationId, step: 2 },
    });
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: '#EAF4F8',
        backgroundImage:
          'linear-gradient(155deg, transparent 0 24%, rgba(108, 157, 177, 0.18) 24.1%, transparent 24.4%), linear-gradient(25deg, transparent 0 67%, rgba(108, 157, 177, 0.16) 67.1%, transparent 67.4%), linear-gradient(145deg, transparent 0 82%, rgba(108, 157, 177, 0.14) 82.1%, transparent 82.4%)',
      }}
    >
      <Box sx={{ flexShrink: 0, height: { xs: '16vh', sm: '18vh' }, minHeight: 112 }} />
      <Box
        sx={{
          flex: 1,
          maxWidth: 800,
          mx: 'auto',
          width: '100%',
          px: { xs: 3, sm: 4 },
          pt: { xs: 2, sm: 3 },
          pb: { xs: 4, sm: 5 },
          borderRadius: '32px 32px 0 0',
          bgcolor: '#FFFFFF',
          boxShadow: '0 -4px 24px rgba(28, 62, 77, 0.08)',
        }}
      >
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            mb: { xs: 3, sm: 4 },
          }}
        >
          <IconButton
            onClick={resumeQuiz}
            aria-label='Back to disaster timing question'
            sx={{ color: '#183B49', width: 40, height: 40 }}
          >
            <ArrowBack />
          </IconButton>
          <IconButton
            onClick={() => navigate('/')}
            aria-label='Close safety information'
            sx={{ color: '#183B49', width: 40, height: 40 }}
          >
            <Close />
          </IconButton>
        </Box>

        <Typography
          variant='h4'
          component='h1'
          sx={{
            color: '#183B49',
            fontSize: { xs: '2rem', sm: '2.25rem' },
            lineHeight: 1.2,
            fontWeight: 700,
            mb: 1.5,
          }}
        >
          Stay safe first
        </Typography>
        <Typography
          variant='body1'
          sx={{
            color: '#626B70',
            fontSize: '1rem',
            lineHeight: 1.5,
            mb: 3.5,
          }}
        >
          Aftermath helps with recovery once the danger has passed. If you&rsquo;re in danger now,
          call 911.
        </Typography>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {safetyResources.map((resource) => (
            <Box
              key={resource.title}
              sx={{
                p: { xs: 2, sm: 2.5 },
                border: '1px solid #A8CCD9',
                borderRadius: 3,
                boxShadow: '0 5px 12px rgba(24, 59, 73, 0.1)',
              }}
            >
              <Typography
                variant='h6'
                component='h2'
                sx={{ color: '#183B49', fontWeight: 700, mb: 0.75 }}
              >
                {resource.title}
              </Typography>
              <Typography variant='body2' sx={{ color: '#626B70', lineHeight: 1.5, mb: 2 }}>
                {resource.description}
              </Typography>
              <Link
                href={resource.href}
                target={resource.href.startsWith('tel:') ? undefined : '_blank'}
                rel={resource.href.startsWith('tel:') ? undefined : 'noopener noreferrer'}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '100%',
                  minHeight: 44,
                  px: 2,
                  borderRadius: 999,
                  bgcolor: '#073344',
                  color: '#FFFFFF',
                  fontSize: '1rem',
                  fontWeight: 600,
                  textAlign: 'center',
                  textDecoration: 'none',
                  '&:hover': { bgcolor: '#104B5E', color: '#FFFFFF' },
                }}
              >
                {resource.action}
              </Link>
            </Box>
          ))}
        </Box>
        <Button
          variant='contained'
          size='large'
          fullWidth
          sx={{ mt: 3, py: 1.75 }}
          onClick={continueQuiz}
        >
          Next
        </Button>
      </Box>
    </Box>
  );
}
