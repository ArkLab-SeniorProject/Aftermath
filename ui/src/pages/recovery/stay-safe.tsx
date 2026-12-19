import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth';
import { Box, IconButton, Link, Typography } from '../../components/base-web';
import { ArrowBack, Close } from '../../components/icons';
import { CardShell } from '../../components/molecules/card-shell';
import { QuizExitDialog } from '../../components/molecules/quiz';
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
  const { user } = useAuth();
  const [exitDialogOpen, setExitDialogOpen] = useState(false);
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
    <CardShell>
      <Box
        sx={{
          px: { xs: 3, sm: 4 },
          pt: { xs: 2.5, sm: 3 },
          pb: { xs: 4, sm: 5 },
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
            sx={{ color: 'var(--text-primary)', width: 40, height: 40 }}
          >
            <ArrowBack />
          </IconButton>
          <IconButton
            onClick={() => setExitDialogOpen(true)}
            aria-label='Close safety information'
            sx={{ color: 'var(--text-primary)', width: 40, height: 40 }}
          >
            <Close />
          </IconButton>
        </Box>

        <Typography
          variant='h4'
          component='h1'
          sx={{
            color: 'var(--text-primary)',
            fontSize: { xs: '2rem', sm: '2.25rem' },
            lineHeight: 1.2,
            fontWeight: 700,
            mb: 1.5,
          }}
        >
          Stay safe first
        </Typography>
        <Typography
          variant='body'
          sx={{
            color: 'var(--text-tertiary)',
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
                border: '1px solid var(--primary-200)',
                borderRadius: 16,
                background: 'var(--surface-default)',
                boxShadow: '0 2px 10px color-mix(in srgb, var(--neutral-950) 15%, transparent)',
              }}
            >
              <Typography
                variant='h6'
                component='h3'
                sx={{ color: 'var(--text-primary)', fontWeight: 700, mb: 0.75 }}
              >
                {resource.title}
              </Typography>
              <Typography
                variant='body'
                sx={{ color: 'var(--text-primary)', lineHeight: 1.5, mb: 2 }}
              >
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
                  bgcolor: 'var(--action-primary-default)',
                  color: 'var(--action-primary-on)',
                  fontSize: '1rem',
                  fontWeight: 600,
                  textAlign: 'center',
                  textDecoration: 'none',
                  '&:hover': {
                    bgcolor: 'var(--action-primary-hover)',
                    color: 'var(--action-primary-on)',
                  },
                }}
              >
                {resource.action}
              </Link>
            </Box>
          ))}
        </Box>
        <Typography
          variant='bodysmall'
          color='var(--text-secondary)'
          onClick={continueQuiz}
          sx={{
            textDecoration: 'underline',
            cursor: 'pointer',
            textAlign: 'center',
            py: 1,
          }}
        >
          Back to my questions
        </Typography>
        <Typography variant='caption' color='var(--text-secondary)' sx={{ textAlign: 'center' }}>
          When you're safe, keep building your plan.
        </Typography>
      </Box>
      <QuizExitDialog
        open={exitDialogOpen}
        onClose={() => setExitDialogOpen(false)}
        onSave={() => navigate(user ? '/' : '/create-account')}
        onLeave={() => navigate('/')}
      />
    </CardShell>
  );
}
