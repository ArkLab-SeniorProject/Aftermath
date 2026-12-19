import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ForgotPasswordDocument,
  type ForgotPasswordMutation,
  type ForgotPasswordMutationVariables,
} from '../../generated';
import { apolloClient } from '../../lib/apollo-client';
import { Alert, Box, Button, FieldError, Link, TextField, Typography } from '../base-web';
import { AuthCard } from './auth-card';

type Step = 'email' | 'sent';

export function ForgotPasswordContent() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setEmailError('');

    const emailField = e.currentTarget.elements.namedItem('email');
    const isEmailValid = emailField instanceof HTMLInputElement && emailField.validity.valid;
    if (!isEmailValid) {
      setEmailError('Enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      await apolloClient.mutate<ForgotPasswordMutation, ForgotPasswordMutationVariables>({
        mutation: ForgotPasswordDocument,
        variables: { email: email.trim().toLowerCase() },
      });
      setStep('sent');
    } catch (err: any) {
      const message = err?.graphQLErrors?.[0]?.message ?? err?.message ?? '';
      if (message.includes('does not have an associated account')) {
        setEmailError('That email does not have an associated account.');
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthCard onBack={() => navigate('/login')}>
      {step === 'email' && (
        <>
          <Typography variant='h4' component='h1' sx={{ fontWeight: 700, mb: 1 }}>
            Forgot password?
          </Typography>
          <Typography variant='bodysmall' color='var(--text-secondary)' sx={{ mb: 3 }}>
            Enter the email address you used to create your account and we&rsquo;ll send you a link
            to reset your password.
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
              onChange={(e) => {
                setEmail(e.target.value);
                setEmailError('');
                setError('');
              }}
              required
              fullWidth
              disabled={loading}
              error={!!emailError}
              aria-describedby={emailError ? 'email-error' : undefined}
              sx={{ mb: emailError ? 0 : 3 }}
            />
            {emailError && (
              <FieldError id='email-error' sx={{ mb: 3 }}>
                {emailError}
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
              {loading ? 'Sending...' : 'Send reset link'}
            </Button>
          </Box>

          <Box sx={{ flex: 1 }} />

          <Typography variant='bodysmall' sx={{ textAlign: 'center', mt: 4 }}>
            Remember your password?{' '}
            <Link
              component='button'
              variant='bodysmall'
              underline='always'
              onClick={() => navigate('/login')}
              sx={{ color: 'var(--text-primary)', fontWeight: 600 }}
            >
              Sign in
            </Link>
          </Typography>
        </>
      )}

      {step === 'sent' && (
        <>
          <Typography variant='h4' component='h1' sx={{ fontWeight: 700, mb: 1 }}>
            Check your email.
          </Typography>
          <Typography
            variant='body'
            color='var(--text-secondary)'
            component='output'
            sx={{ mb: 3 }}
          >
            We sent a password reset link to {email}. Open it to set a new password. It can take a
            few minutes to arrive.
          </Typography>
          <Button
            variant='contained'
            size='large'
            fullWidth
            sx={{ py: 1.75 }}
            onClick={() => navigate('/login')}
          >
            Back to sign in
          </Button>
        </>
      )}
    </AuthCard>
  );
}

export default ForgotPasswordContent;
