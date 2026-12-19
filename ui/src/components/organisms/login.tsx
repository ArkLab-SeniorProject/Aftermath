import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/useAuth';
import {
  type SyncResult,
  dismissConflictAndKeepServer,
  overwriteSituationWithLocal,
  syncRecoverySituationIfNeeded,
} from '../../lib/sync-recovery-situation';
import type { RecoveryQuizAnswers } from '../../pages/recovery/quiz';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Link,
  FieldError,
  TextField,
  Typography,
} from '../base-web';
import { AuthCard } from './auth-card';

export function LoginContent() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [emailError, setEmailError] = useState(false);
  const [passwordError, setPasswordError] = useState(false);
  const [conflict, setConflict] = useState<{
    localAnswers: RecoveryQuizAnswers;
    situationId: string;
  } | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    const emailField = event.currentTarget.elements.namedItem('email');
    const passwordField = event.currentTarget.elements.namedItem('password');
    const isEmailValid = emailField instanceof HTMLInputElement && emailField.validity.valid;
    const isPasswordValid =
      passwordField instanceof HTMLInputElement && passwordField.validity.valid;
    setEmailError(!isEmailValid);
    setPasswordError(!isPasswordValid);

    if (!isEmailValid || !isPasswordValid) return;

    const success = await auth.login(email.trim(), password);
    if (success) {
      const result: SyncResult = await syncRecoverySituationIfNeeded();
      if (result.status === 'conflict') {
        setConflict({ localAnswers: result.localAnswers, situationId: result.situationId });
      } else {
        navigate('/resource-hub', { replace: true });
      }
    } else {
      setError('Invalid email or password');
    }
  };

  const handleKeepServer = () => {
    dismissConflictAndKeepServer();
    setConflict(null);
    navigate('/resource-hub', { replace: true });
  };

  const handleUseLocal = async () => {
    if (conflict) {
      try {
        await overwriteSituationWithLocal(conflict.situationId, conflict.localAnswers);
      } catch {
        /* best-effort */
      }
    }
    setConflict(null);
    navigate('/resource-hub', { replace: true });
  };

  return (
    <AuthCard onBack={() => navigate('/')}>
      <Dialog open={!!conflict} onClose={handleKeepServer}>
        <DialogTitle>Update your answers?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            You just completed a recovery quiz, but your account already has saved answers. Would
            you like to update to the new answers or keep your existing ones?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleKeepServer}>Keep existing</Button>
          <Button onClick={handleUseLocal} variant='contained'>
            Use new answers
          </Button>
        </DialogActions>
      </Dialog>

      <Typography variant='h4' component='h1' sx={{ fontWeight: 700, mb: 1 }}>
        Sign-in your account.
      </Typography>
      <Typography variant='bodysmall' color='var(--text-secondary)' sx={{ mb: 3 }}>
        Enter your email and password to see your plan.
      </Typography>

      {error && (
        <Alert severity='error' sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Box
        component='form'
        onSubmit={handleSubmit}
        noValidate
        sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}
      >
        <Typography variant='bodysmall' sx={{ fontWeight: 500 }}>
          Email address:
        </Typography>
        <TextField
          placeholder='jane@gmail.com'
          type='email'
          name='email'
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setEmailError(!event.target.validity.valid && emailError);
            setError('');
          }}
          required
          fullWidth
          disabled={auth.loading}
          error={emailError}
          aria-describedby={emailError ? 'email-error' : undefined}
          sx={{ mb: emailError ? 0 : 2 }}
        />
        {emailError && (
          <FieldError id='email-error' sx={{ mb: 2 }}>
            Enter a valid email address.
          </FieldError>
        )}

        <Typography variant='bodysmall' sx={{ fontWeight: 500 }}>
          Password:
        </Typography>
        <TextField
          placeholder='Enter your password'
          type='password'
          name='password'
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setPasswordError(!event.target.validity.valid && passwordError);
            setError('');
          }}
          required
          fullWidth
          disabled={auth.loading}
          error={passwordError}
          aria-describedby={passwordError ? 'password-error' : undefined}
          sx={{ mb: passwordError ? 0 : 3 }}
        />
        {passwordError && (
          <FieldError id='password-error' sx={{ mb: 3 }}>
            Enter a valid password.
          </FieldError>
        )}

        <Button
          type='submit'
          variant='contained'
          size='large'
          fullWidth
          disabled={auth.loading}
          sx={{ py: 1.75 }}
        >
          {auth.loading ? 'Signing in...' : 'Sign-in'}
        </Button>
      </Box>

      <Box sx={{ textAlign: 'center', mt: 2 }}>
        <Link
          component='button'
          variant='bodysmall'
          underline='always'
          onClick={() => navigate('/forgot-password')}
          sx={{ color: 'var(--text-primary)', fontWeight: 500 }}
        >
          Forgot your password?
        </Link>
      </Box>

      <Box sx={{ flex: 1 }} />

      <Typography variant='bodysmall' sx={{ textAlign: 'center', mt: 4 }}>
        New here?{' '}
        <Link
          component='button'
          variant='bodysmall'
          underline='always'
          onClick={() => navigate('/')}
          sx={{ color: 'var(--text-primary)', fontWeight: 600 }}
        >
          Choose a plan to get started.
        </Link>
      </Typography>
    </AuthCard>
  );
}

export default LoginContent;
