import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ResetPasswordWithTokenDocument,
  type ResetPasswordWithTokenMutation,
  type ResetPasswordWithTokenMutationVariables,
  ValidateResetTokenDocument,
  type ValidateResetTokenQuery,
  type ValidateResetTokenQueryVariables,
} from '../../generated';
import { apolloClient } from '../../lib/apollo-client';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  FieldError,
  TextField,
  Typography,
} from '../base-web';
import { AuthCard } from './auth-card';

type Step = 'validating' | 'form' | 'invalid' | 'success';

export function ResetPasswordContent() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('validating');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token) {
      setStep('invalid');
      return;
    }

    (async () => {
      try {
        const { data } = await apolloClient.query<
          ValidateResetTokenQuery,
          ValidateResetTokenQueryVariables
        >({
          query: ValidateResetTokenDocument,
          variables: { token },
          fetchPolicy: 'network-only',
        });
        setStep(data?.validateResetToken ? 'form' : 'invalid');
      } catch {
        setStep('invalid');
      }
    })();
  }, [token]);

  const handleReset = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setPasswordError('');
    setConfirmPasswordError('');

    const isPasswordValid = password.length >= 6;
    const passwordsMatch = password === confirmPassword;
    if (!isPasswordValid) setPasswordError('Enter a valid password');
    if (!passwordsMatch) setConfirmPasswordError('Passwords must match.');
    if (!isPasswordValid || !passwordsMatch) return;

    setLoading(true);
    try {
      await apolloClient.mutate<
        ResetPasswordWithTokenMutation,
        ResetPasswordWithTokenMutationVariables
      >({
        mutation: ResetPasswordWithTokenDocument,
        variables: { token: token as string, newPassword: password },
      });
      setStep('success');
    } catch {
      setError('Something went wrong. The link may have expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard onBack={() => navigate('/login')}>
      {step === 'validating' && (
        <Box sx={{ textAlign: 'center', py: 6 }}>
          <CircularProgress size={40} />
          <Typography variant='body' color='var(--text-secondary)' sx={{ mt: 2 }}>
            Verifying your reset link...
          </Typography>
        </Box>
      )}

      {step === 'invalid' && (
        <>
          <Typography variant='h4' component='h1' sx={{ fontWeight: 700, mb: 1 }}>
            Link expired
          </Typography>
          <FieldError sx={{ mb: 3 }}>
            This password reset link is invalid or has expired. Please request a new one.
          </FieldError>
          <Button
            variant='contained'
            size='large'
            fullWidth
            sx={{ py: 1.75 }}
            onClick={() => navigate('/forgot-password')}
          >
            Request a new link
          </Button>
        </>
      )}

      {step === 'form' && (
        <>
          <Typography variant='h4' component='h1' sx={{ fontWeight: 700, mb: 1 }}>
            Set a new password.
          </Typography>
          <Typography variant='bodysmall' color='var(--text-secondary)' sx={{ mb: 3 }}>
            Choose a new password for your account.
          </Typography>

          {error && (
            <Alert severity='error' sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Box
            component='form'
            onSubmit={handleReset}
            noValidate
            sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}
          >
            <Typography variant='bodysmall' sx={{ fontWeight: 500 }}>
              New password:
            </Typography>
            <TextField
              placeholder='Enter your new password'
              type='password'
              value={password}
              onChange={(e) => {
                const value = e.target.value;
                setPassword(value);
                setPasswordError(value.length >= 6 ? '' : passwordError);
                setConfirmPasswordError(value === confirmPassword ? '' : confirmPasswordError);
                setError('');
              }}
              required
              fullWidth
              disabled={loading}
              error={!!passwordError}
              aria-describedby={passwordError ? 'password-error' : undefined}
              sx={{ mb: passwordError ? 0 : 2 }}
            />
            {passwordError && (
              <FieldError id='password-error' sx={{ mb: 2 }}>
                {passwordError}
              </FieldError>
            )}

            <Typography variant='bodysmall' sx={{ fontWeight: 500 }}>
              Confirm password:
            </Typography>
            <TextField
              placeholder='Re-enter your password'
              type='password'
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                setConfirmPasswordError(e.target.value === password ? '' : confirmPasswordError);
                setError('');
              }}
              required
              fullWidth
              disabled={loading}
              error={!!confirmPasswordError}
              aria-describedby={confirmPasswordError ? 'confirm-password-error' : undefined}
              sx={{ mb: confirmPasswordError ? 0 : 3 }}
            />
            {confirmPasswordError && (
              <FieldError id='confirm-password-error' sx={{ mb: 3 }}>
                {confirmPasswordError}
              </FieldError>
            )}

            <Button
              type='submit'
              variant='contained'
              size='large'
              fullWidth
              disabled={loading}
              sx={{ py: 1.75 }}
            >
              {loading ? 'Resetting...' : 'Reset password'}
            </Button>
          </Box>
        </>
      )}

      {step === 'success' && (
        <>
          <Typography variant='h4' component='h1' sx={{ fontWeight: 700, mb: 1 }}>
            Password updated.
          </Typography>
          <Alert severity='success' sx={{ mb: 3 }}>
            Your password has been reset successfully.
          </Alert>
          <Button
            variant='contained'
            size='large'
            fullWidth
            sx={{ py: 1.75 }}
            onClick={() => navigate('/login')}
          >
            Sign in
          </Button>
        </>
      )}
    </AuthCard>
  );
}

export default ResetPasswordContent;
