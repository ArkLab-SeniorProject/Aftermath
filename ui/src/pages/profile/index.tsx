import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth';
import {
  Avatar,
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
import { PersonOutline } from '../../components/icons';
import { CONTENT_MAX_WIDTH, colors, heroPattern, radii } from '../../theme';

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);

  const displayName = user?.firstName?.trim() || user?.email.split('@')[0] || 'there';

  return (
    <Box sx={{ width: '100%' }}>
      <Box sx={{ backgroundColor: colors.paleBlue, backgroundImage: heroPattern }}>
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
            sx={{ display: 'block', fontWeight: 500, color: colors.black, mb: 0.5 }}
          >
            Hello, {displayName}
          </Typography>
          <Typography variant='h3' fontWeight={700}>
            Your profile
          </Typography>
        </Box>
      </Box>

      <Box
        sx={{
          maxWidth: CONTENT_MAX_WIDTH,
          mx: 'auto',
          width: '100%',
          px: 3,
          pt: 3,
          pb: 2,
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
              <Typography variant='h5' fontWeight={700} color='primary.main' gutterBottom>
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
              <AboutLink
                label='Account deletion'
                path='/about/delete-account'
                navigate={navigate}
              />
            </Box>

            <Button
              fullWidth
              onClick={() => setLogoutDialogOpen(true)}
              sx={{ mt: 3, backgroundColor: colors.teal, py: 1.25 }}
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
                border: `4px solid ${colors.teal}`,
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
        ) : (
          <Paper sx={{ p: 3, textAlign: 'center' }}>
            <Avatar sx={{ width: 64, height: 64, mx: 'auto', mb: 2, bgcolor: 'grey.300' }}>
              <PersonOutline sx={{ fontSize: 36 }} />
            </Avatar>
            <Typography variant='h6' fontWeight={700} gutterBottom>
              You're not signed in
            </Typography>
            <Typography variant='body2' color='text.secondary' sx={{ mb: 2 }}>
              Sign in or create an account to manage your details and save your situation.
            </Typography>
            <Button variant='contained' onClick={() => navigate('/login')} sx={{ mr: 1, mb: 1 }}>
              Sign in
            </Button>
            <Button variant='outlined' onClick={() => navigate('/create-account')}>
              Create account
            </Button>
          </Paper>
        )}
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
        color: colors.white,
        backgroundColor: colors.teal,
        border: 0,
        borderRadius: radii.card,
        textAlign: 'left',
        cursor: 'pointer',
        fontFamily: 'inherit',
        '&:hover': { backgroundColor: colors.teal },
      }}
    >
      <Box sx={{ flex: 1 }}>
        <Typography variant='subtitle1' fontWeight={700}>
          {title}
        </Typography>
        <Typography variant='body2' sx={{ color: 'rgba(255,255,255,0.82)' }}>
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
        borderBottom: `1px solid ${colors.border}`,
        background: 'transparent',
        color: colors.black,
        font: 'inherit',
        textAlign: 'left',
        cursor: 'pointer',
      }}
    >
      <Typography variant='body2'>{label}</Typography>
      <Typography aria-hidden='true' sx={{ fontSize: 24, lineHeight: 1 }}>
        ›
      </Typography>
    </Box>
  );
}
