import { useForm } from 'react-hook-form';
import { Box, Button, Heading, Input, Stack, Text, Field, Link } from '@chakra-ui/react';
import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import { useState } from 'react';

interface ResetPasswordFields {
  password: string;
}

// FIX (Bug 2): Supabase's recovery redirect puts the token in the URL hash
// fragment (#access_token=...&type=recovery), not the query string.
// useSearchParams() only reads query params, so it can never see this —
// the token must be parsed from window.location.hash manually.
function getAccessTokenFromUrl(): string {
  if (window.location.hash) {
    const hashParams = new URLSearchParams(window.location.hash.slice(1));
    const fromHash = hashParams.get('access_token');
    if (fromHash) return fromHash;
  }
  return '';
}

export function ResetPassword() {
  const [searchParams] = useSearchParams();
  const [success, setSuccess] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const API_BASE = import.meta.env.VITE_API_URL ?? '';

  // Query params kept as a fallback in case the link is ever constructed
  // with ?access_token=... directly; hash fragment is the actual source
  // for Supabase-issued recovery links.
  const accessToken =
    searchParams.get('access_token') ??
    searchParams.get('token') ??
    getAccessTokenFromUrl();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFields>();

  const onSubmit = async (data: ResetPasswordFields) => {
    if (!accessToken) {
      setErrorText('This reset link is invalid or expired. Please request a new one.');
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/v1/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          access_token: accessToken,
          new_password: data.password,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError('password', { message: body?.detail ?? 'Unable to update your password' });
        return;
      }

      setSuccess(true);
    } catch {
      setError('password', { message: 'Network error — please try again' });
    }
  };

  if (success) {
    return (
      <Box maxW="sm" mx="auto" p={6}>
        <Stack gap={4}>
          <Box bg="green.50" color="green.800" borderRadius="md" p={4}>
            <Heading size="md" mb={2}>Password updated</Heading>
            <Text>Your password has been reset successfully.</Text>
          </Box>
          <Button asChild colorPalette="blue" w="full">
            <RouterLink to="/login">Sign in now</RouterLink>
          </Button>
        </Stack>
      </Box>
    );
  }

  return (
    <Box maxW="sm" mx="auto" p={6}>
      <Stack gap={6}>
        <Heading size="lg" textAlign="center">Choose a new password</Heading>

        {errorText ? (
          <Box bg="red.50" color="red.700" borderRadius="md" p={4}>
            <Text>{errorText}</Text>
          </Box>
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)}>
          <Stack gap={4}>
            <Field.Root invalid={!!errors.password}>
              <Field.Label>New password</Field.Label>
              <Input
                {...register('password', {
                  required: 'Password is required',
                  minLength: { value: 8, message: 'Password must be at least 8 characters' },
                })}
                placeholder="Enter a new password"
                type="password"
              />
              <Field.ErrorText>{errors.password?.message}</Field.ErrorText>
            </Field.Root>

            <Button colorPalette="blue" loading={isSubmitting} type="submit" w="full">
              Update password
            </Button>
          </Stack>
        </form>

        <Text fontSize="sm" textAlign="center">
          <Link asChild color="blue.500" fontWeight="medium">
            <RouterLink to="/login">Back to login</RouterLink>
          </Link>
        </Text>
      </Stack>
    </Box>
  );
}