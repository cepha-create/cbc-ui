import { useForm } from 'react-hook-form';
import { Box, Button, Heading, Input, Stack, Text, Field, Link } from '@chakra-ui/react';
import { Link as RouterLink } from 'react-router-dom';
import { useState } from 'react';

interface ForgotPasswordFields {
  email: string;
}

export function ForgotPassword() {
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState('');
  const API_BASE = import.meta.env.VITE_API_URL ?? '';

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFields>();

  const onSubmit = async (data: ForgotPasswordFields) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: data.email,
          redirect_to: 'https://mwalimumkononi.vercel.app/reset-password',
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError('email', { message: body?.detail ?? 'Unable to send reset email right now' });
        return;
      }

      const body = await res.json().catch(() => ({}));
      setMessage(body?.message ?? 'If that email is registered, a reset link has been sent.');
      setSubmitted(true);
    } catch {
      setError('email', { message: 'Network error — please try again' });
    }
  };

  if (submitted) {
    return (
      <Box maxW="sm" mx="auto" p={6}>
        <Stack gap={4}>
          <Box bg="green.50" color="green.800" borderRadius="md" p={4}>
            <Heading size="md" mb={2}>Check your inbox</Heading>
            <Text>{message}</Text>
          </Box>
          <Button asChild colorPalette="blue" w="full">
            <RouterLink to="/login">Back to sign in</RouterLink>
          </Button>
        </Stack>
      </Box>
    );
  }

  return (
    <Box maxW="sm" mx="auto" p={6}>
      <Stack gap={6}>
        <Heading size="lg" textAlign="center">Reset your password</Heading>
        <Text fontSize="sm" textAlign="center" color="gray.600">
          Enter the email linked to your account and we will send a reset link.
        </Text>

        <form onSubmit={handleSubmit(onSubmit)}>
          <Stack gap={4}>
            <Field.Root invalid={!!errors.email}>
              <Field.Label>Email</Field.Label>
              <Input
                {...register('email', { required: 'Email is required' })}
                placeholder="you@example.com"
                type="email"
              />
              <Field.ErrorText>{errors.email?.message}</Field.ErrorText>
            </Field.Root>

            <Button colorPalette="blue" loading={isSubmitting} type="submit" w="full">
              Send reset link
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