import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useAuth } from '../../auth/useAuth';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  TextField,
  Typography,
} from '../../components/base-web';
import { EditOutlined } from '../../components/icons';
import {
  CreateSituationDocument,
  type CreateSituationMutation,
  type CreateSituationMutationVariables,
  GeocodeZipDocument,
  type GeocodeZipQuery,
  type GeocodeZipQueryVariables,
  UpdateSituationDocument,
  type UpdateSituationMutation,
  type UpdateSituationMutationVariables,
  UpdateUserDocument,
  type UpdateUserMutation,
  type UpdateUserMutationVariables,
} from '../../generated';
import { apolloClient } from '../../lib/apollo-client';
import { quizAnswersToInput, situationToQuizAnswers } from '../../lib/situation-utils';
import { useSituationRecord } from './data';
import { ProfileNotice, ProfilePageShell, SignInToEdit } from '../../components/profile';

type AccountField = 'name' | 'email' | 'password' | 'phone' | 'zip';

export default function AccountDetailsPage() {
  const { user, updateUserProfile } = useAuth();
  const { situation, loading: situationLoading, error: situationError } = useSituationRecord();
  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber ?? '');
  const [zipCode, setZipCode] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editing, setEditing] = useState<Record<AccountField, boolean>>({
    name: false,
    email: false,
    password: false,
    phone: false,
    zip: false,
  });
  const zipInitialized = useRef(false);

  useEffect(() => {
    setFirstName(user?.firstName ?? '');
    setEmail(user?.email ?? '');
    setPhoneNumber(user?.phoneNumber ?? '');
  }, [user]);

  useEffect(() => {
    if (!situationLoading && !zipInitialized.current) {
      setZipCode(situation?.location?.zip ?? '');
      zipInitialized.current = true;
    }
  }, [situation, situationLoading]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (!user) return;
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedZip = zipCode.trim();
    if (!firstName.trim()) {
      setError('Enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (normalizedZip && !/^\d{5}$/.test(normalizedZip)) {
      setError('Enter a valid 5-digit ZIP code.');
      return;
    }
    if (password && password.length < 6) {
      setError('Your new password must be at least 6 characters.');
      return;
    }

    const accountChanged =
      firstName.trim() !== (user.firstName ?? '') ||
      normalizedEmail !== user.email ||
      phoneNumber.trim() !== (user.phoneNumber ?? '') ||
      password.length > 0;
    const zipChanged = normalizedZip !== (situation?.location?.zip ?? '');
    if (zipChanged && situationError) {
      setError(
        'We could not verify your saved situation. Please try again before changing your ZIP code.'
      );
      return;
    }
    if (!accountChanged && !zipChanged) {
      setSuccess('Your account details are up to date.');
      return;
    }

    setSubmitting(true);
    try {
      if (accountChanged) {
        const input: UpdateUserMutationVariables['input'] = {
          firstName: firstName.trim(),
          email: normalizedEmail,
          phoneNumber: phoneNumber.trim() || null,
        };
        if (password) input.passwordHash = password;

        const { data } = await apolloClient.mutate<UpdateUserMutation, UpdateUserMutationVariables>(
          {
            mutation: UpdateUserDocument,
            variables: { id: user.id, input },
          }
        );
        const savedUser = data?.updateUser;
        if (!savedUser) throw new Error('The server did not return updated account details.');
        updateUserProfile({
          email: savedUser.email,
          firstName: savedUser.firstName,
          phoneNumber: savedUser.phoneNumber,
        });
        setPassword('');
      }

      if (zipChanged) {
        let location = null;
        if (normalizedZip) {
          const { data: geocodeData } = await apolloClient.query<
            GeocodeZipQuery,
            GeocodeZipQueryVariables
          >({
            query: GeocodeZipDocument,
            variables: { zip: normalizedZip },
            fetchPolicy: 'network-only',
          });
          const geocoded = geocodeData?.geocodeZip;
          if (!geocoded)
            throw new Error('We could not verify that ZIP code. Check it and try again.');

          location = {
            zip: geocoded.zip ?? normalizedZip,
            city: geocoded.city ?? null,
            stateCode: geocoded.stateCode ?? null,
            countryCode: 'US',
            stateFips: geocoded.stateFips ?? null,
            countyFips: geocoded.countyFips ?? null,
            countyName: geocoded.countyName ?? null,
            latitude: geocoded.latitude,
            longitude: geocoded.longitude,
            precision: geocoded.precision,
          };
        }

        if (situation && situation.id !== 'local') {
          const { data } = await apolloClient.mutate<
            UpdateSituationMutation,
            UpdateSituationMutationVariables
          >({
            mutation: UpdateSituationDocument,
            variables: { id: situation.id, input: { location } },
          });
          if (!data?.updateSituation)
            throw new Error('The server did not confirm the ZIP code update.');
        } else {
          const input =
            situation?.id === 'local'
              ? { ...quizAnswersToInput(situationToQuizAnswers(situation)), location }
              : { location };
          const { data } = await apolloClient.mutate<
            CreateSituationMutation,
            CreateSituationMutationVariables
          >({
            mutation: CreateSituationDocument,
            variables: { input },
          });
          if (!data?.createSituation)
            throw new Error('The server did not confirm the ZIP code update.');
        }
        setZipCode(normalizedZip);
      }

      setSuccess('Your account details have been saved.');
    } catch (saveError) {
      const message =
        saveError instanceof Error ? saveError.message : 'Something went wrong while saving.';
      setError(
        accountChanged && zipChanged
          ? `Some changes may have been saved. ${message}`
          : `Unable to save your account details. ${message}`
      );
    } finally {
      setSubmitting(false);
    }
  }

  function beginEdit(field: AccountField) {
    setEditing((current) => ({ ...current, [field]: true }));
    if (field === 'password') setPassword('');
  }

  return (
    <ProfilePageShell title='My account details'>
      {!user ? (
        <SignInToEdit />
      ) : (
        <Box sx={{ mt: 2 }}>
          {situationError && <ProfileNotice>{situationError}</ProfileNotice>}
          {error && (
            <Alert severity='error' sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          {success && (
            <Alert severity='success' sx={{ mb: 2 }}>
              {success}
            </Alert>
          )}
          <Box
            component='form'
            onSubmit={handleSubmit}
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 1.5,
              minHeight: 'calc(100dvh - 300px)',
            }}
          >
            <AccountFieldRow
              label='Name'
              value={firstName}
              onChange={setFirstName}
              editing={editing.name}
              onEdit={() => beginEdit('name')}
              autoComplete='given-name'
              required
            />
            <AccountFieldRow
              label='Email'
              value={email}
              type='email'
              onChange={setEmail}
              editing={editing.email}
              onEdit={() => beginEdit('email')}
              autoComplete='email'
              required
            />
            <AccountFieldRow
              label='Password'
              type={editing.password ? 'password' : 'text'}
              value={editing.password ? password : '••••••••••••••••••••'}
              onChange={setPassword}
              editing={editing.password}
              onEdit={() => beginEdit('password')}
              autoComplete='new-password'
            />
            <AccountFieldRow
              label='Phone number'
              value={phoneNumber}
              type='tel'
              onChange={setPhoneNumber}
              editing={editing.phone}
              onEdit={() => beginEdit('phone')}
              autoComplete='tel'
            />
            <AccountFieldRow
              label='Home ZIP code'
              value={zipCode}
              onChange={setZipCode}
              editing={editing.zip}
              onEdit={() => beginEdit('zip')}
              inputProps={{ inputMode: 'numeric', maxLength: 5, autoComplete: 'postal-code' }}
              disabled={situationLoading || !!situationError}
            />
            <Button
              type='submit'
              fullWidth
              disabled={submitting || situationLoading}
              sx={{ mt: 'auto', backgroundColor: 'var(--action-primary-default)', py: 1.25 }}
            >
              {submitting ? (
                <CircularProgress size={20} aria-label='Saving account details' />
              ) : (
                'Save'
              )}
            </Button>
          </Box>
        </Box>
      )}
    </ProfilePageShell>
  );
}

function AccountFieldRow({
  label,
  value,
  onChange,
  editing,
  onEdit,
  type = 'text',
  autoComplete,
  required = false,
  disabled = false,
  inputProps,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  editing: boolean;
  onEdit: () => void;
  type?: string;
  autoComplete?: string;
  required?: boolean;
  disabled?: boolean;
  inputProps?: { inputMode?: 'numeric' | 'text'; maxLength?: number; autoComplete?: string };
}) {
  return (
    <Box>
      <Typography
        variant='bodysmall'
        fontWeight={500}
        sx={{ mb: 0.5, color: 'var(--text-primary)' }}
      >
        {label}
      </Typography>
      <Box sx={{ position: 'relative' }}>
        <TextField
          value={value}
          onChange={(event) => onChange(event.currentTarget.value)}
          type={type}
          readOnly={!editing}
          required={required}
          disabled={disabled}
          aria-label={label}
          autoComplete={autoComplete}
          inputProps={inputProps}
          fullWidth
          sx={{ '& input': { paddingRight: '44px' } }}
        />
        <IconButton
          type='button'
          aria-label={`Edit ${label}`}
          onClick={onEdit}
          disabled={disabled}
          sx={{
            position: 'absolute',
            right: '4px',
            top: '50%',
            transform: 'translateY(-50%)',
            width: 32,
            height: 32,
            color: 'var(--text-tertiary)',
          }}
        >
          <EditOutlined sx={{ fontSize: 16 }} />
        </IconButton>
      </Box>
    </Box>
  );
}
