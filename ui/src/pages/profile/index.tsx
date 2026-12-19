import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Paper,
  Typography,
} from '../../components/base-web';
import { CONTENT_MAX_WIDTH, heroPattern, radii } from '../../theme';

function getGuestDisplayName() {
  for (const key of ['preparedness_quiz_answers', 'recovery_quiz_answers']) {
    try {
      const stored = localStorage.getItem(key);
      if (!stored) continue;
      const value: unknown = JSON.parse(stored);
      if (
        typeof value === 'object' &&
        value !== null &&
        !Array.isArray(value) &&
        'name' in value &&
        typeof value.name === 'string' &&
        value.name.trim()
      ) {
        return value.name.trim();
      }
    } catch {}
  }
  return '';
}

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);

  const displayName =
    user?.firstName?.trim() || user?.email.split('@')[0] || getGuestDisplayName() || 'there';

  return (
    <Box
      sx={{
        width: '100%',
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'var(--action-primary-subtle)',
        backgroundImage: heroPattern,
        backgroundAttachment: 'fixed',
        mb: '-72px',
      }}
    >
      <Box>
        <Box
          sx={{
            maxWidth: CONTENT_MAX_WIDTH,
            mx: 'auto',
            width: '100%',
            px: 3,
            pt: 2.5,
            pb: 2.5,
            minHeight: 128,
          }}
        >
          <Typography
            variant='overline'
            sx={{ display: 'block', fontWeight: 500, color: 'var(--text-primary)', mb: 0.5 }}
          >
            Hello, {displayName}
          </Typography>
          <Typography variant='h3' fontWeight={700}>
            Your profile
          </Typography>
        </Box>
      </Box>

      <Box sx={{ flex: 1, width: '100%', bgcolor: 'var(--surface-default)' }}>
        <Box
          sx={{
            maxWidth: CONTENT_MAX_WIDTH,
            mx: 'auto',
            width: '100%',
            px: 3,
            pt: 3,
            pb: 10,
          }}
        >
          {user ? (
            <>
              <ProfileNavigationCard
                title='Account details'
                description='Name, email, and password'
                onClick={() => navigate('/profile/account')}
              />
              <ProfileNavigationCard
                title='My situation'
                description='Questionnaire answers'
                onClick={() => navigate('/profile/situation')}
              />
            </>
          ) : (
            <Paper
              sx={{
                p: 3,
                mb: 1,
                color: 'var(--action-primary-on)',
                bgcolor: 'var(--action-primary-default)',
                borderRadius: radii.card,
              }}
            >
              <Typography variant='h6' fontWeight={700} gutterBottom>
                Save your progress
              </Typography>
              <Typography
                variant='bodysmall'
                sx={{ mb: 1.5, color: 'var(--text-inverse-secondary)' }}
              >
                Create a free account to keep your questionnaire answers, guides, and progress, and
                pick up where you left off on any device.
              </Typography>
              <Button
                fullWidth
                onClick={() => navigate('/create-account')}
                sx={{
                  py: 1.25,
                  borderRadius: radii.pill,
                  bgcolor: 'var(--neutral-50)',
                  color: 'var(--text-primary)',
                  '&:hover': { bgcolor: 'var(--action-primary-subtle)' },
                }}
              >
                Create an account
              </Button>
              <Typography
                variant='bodysmall'
                sx={{ mt: 1.5, textAlign: 'center', color: 'var(--text-inverse-primary)' }}
              >
                Already have an account?{' '}
                <Button
                  variant='text'
                  onClick={() => navigate('/login')}
                  sx={{
                    minWidth: 0,
                    p: 0,
                    color: 'inherit',
                    textDecoration: 'underline',
                    verticalAlign: 'baseline',
                  }}
                >
                  Log in
                </Button>
              </Typography>
            </Paper>
          )}
          {!user && (
            <ProfileNavigationCard
              title='My situation'
              description='Questionnaire answers'
              onClick={() => navigate('/profile/situation')}
            />
          )}

          <Box sx={{ mt: 2 }}>
            <Typography variant='h6' fontWeight={700} gutterBottom>
              Support for you
            </Typography>
            <Typography variant='subtitle1' fontWeight={500}>
              Counseling and crisis lines:
            </Typography>
            <ContactList />
            <Typography variant='subtitle1' fontWeight={500}>
              Local groups and help near you:
            </Typography>
            <ContactList />
          </Box>

          <Box sx={{ mt: 2 }}>
            <Typography
              variant='h5'
              fontWeight={700}
              color='var(--action-primary-default)'
              gutterBottom
            >
              About Aftermath
            </Typography>
            <AboutLink
              label='How we verify our information'
              path='/about/verify'
              navigate={navigate}
            />
            <AboutLink label='Frequent asked questions' path='/about/faqs' navigate={navigate} />
            <AboutLink
              label='Terms, privacy policy, and data use'
              path='/about/terms'
              navigate={navigate}
            />
            <AboutLink label='Account deletion' path='/about/delete-account' navigate={navigate} />
          </Box>

          {user && (
            <>
              <Button
                fullWidth
                onClick={() => setLogoutDialogOpen(true)}
                sx={{ mt: 3, backgroundColor: 'var(--action-primary-default)', py: 1.25 }}
              >
                Logout
              </Button>

              <Dialog
                open={logoutDialogOpen}
                onClose={() => setLogoutDialogOpen(false)}
                disableEscapeKeyDown
                size='min(360px, calc(100vw - 32px))'
                sx={{
                  p: 2,
                  border: '4px solid var(--action-primary-default)',
                  borderRadius: radii.control,
                  boxShadow: 'none',
                }}
              >
                <DialogTitle sx={{ fontSize: '1rem', fontWeight: 500, mb: 1 }}>
                  Are you logging out?
                </DialogTitle>
                <DialogContent>
                  <DialogContentText>
                    You can log back in at any time, we will save your progress.
                  </DialogContentText>
                </DialogContent>
                <DialogActions sx={{ gap: 1 }}>
                  <Button variant='outlined' fullWidth onClick={() => setLogoutDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    fullWidth
                    onClick={() => {
                      logout();
                      navigate('/', { replace: true });
                    }}
                  >
                    Logout
                  </Button>
                </DialogActions>
              </Dialog>
            </>
          )}
        </Box>
      </Box>
    </Box>
  );
}

function ProfileNavigationCard({
  title,
  description,
  onClick,
}: {
  title: string;
  description: string;
  onClick: () => void;
}) {
  return (
    <Paper
      component='button'
      onClick={onClick}
      sx={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        p: 2,
        mb: 1,
        color: 'var(--text-primary)',
        backgroundColor: 'var(--action-primary-subtle)',
        border: '1px solid var(--primary-200)',
        borderRadius: radii.card,
        textAlign: 'left',
        cursor: 'pointer',
        fontFamily: 'inherit',
        '&:hover': { backgroundColor: 'var(--action-primary-subtle)' },
      }}
    >
      <Box sx={{ flex: 1 }}>
        <Typography variant='subtitle1' fontWeight={700}>
          {title}
        </Typography>
        <Typography variant='bodysmall' sx={{ color: 'var(--text-tertiary)' }}>
          {description}
        </Typography>
      </Box>
      <Typography aria-hidden='true' sx={{ fontSize: 32, fontWeight: 300, lineHeight: 1 }}>
        ›
      </Typography>
    </Paper>
  );
}

function ContactList() {
  return (
    <Box component='ul' sx={{ mt: 0, mb: 1, pl: 2.5, fontSize: '0.875rem', lineHeight: 1.8 }}>
      <li>Name: xxx-xxx-xxxx</li>
      <li>Name: xxx-xxx-xxxx</li>
    </Box>
  );
}

function AboutLink({
  label,
  path,
  navigate,
}: {
  label: string;
  path: string;
  navigate: ReturnType<typeof useNavigate>;
}) {
  return (
    <Box
      component='button'
      onClick={() => navigate(path)}
      sx={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
        p: 0,
        py: 1,
        border: 0,
        borderBottom: '1px solid var(--border-default)',
        background: 'transparent',
        color: 'var(--text-primary)',
        font: 'inherit',
        textAlign: 'left',
        cursor: 'pointer',
      }}
    >
      <Typography variant='bodysmall'>{label}</Typography>
      <Typography aria-hidden='true' sx={{ fontSize: 24, lineHeight: 1 }}>
        ›
      </Typography>
    </Box>
  );
}
