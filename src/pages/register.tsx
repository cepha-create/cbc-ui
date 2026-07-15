// src/pages/register.tsx

import { useForm } from 'react-hook-form';
import {
  Box,
  Button,
  Heading,
  Input,
  Stack,
  Text,
  Field,
  Link,
  IconButton,
} from '@chakra-ui/react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { InputGroup } from '../components/ui/input-group';
import { saveSession, getDeviceId } from '../lib/auth';
import { useAuth } from '../context/useAuth';

interface RegisterFields {
  email: string;
  password: string;
  referral_code?: string;
}

export function Register() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [confirmationNotice, setConfirmationNotice] = useState<string | null>(null);
  const API_BASE = import.meta.env.VITE_API_URL ?? '';

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFields>();

  const onSubmit = async (data: RegisterFields) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: data.email,
          password: data.password,
          device_id: getDeviceId(),
          // FEATURE: teacher referral program — optional code entered at
          // signup, attributed server-side in /register. Trimmed and
          // sent as undefined (not empty string) when blank, so the
          // backend's `if data.referral_code:` check behaves correctly.
          referral_code: data.referral_code?.trim().toUpperCase() || undefined,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError('email', {
          message: body?.detail ?? 'Registration failed — try a different email',
        });
        return;
      }

      const session = await res.json();

      if (session.access_token) {
        saveSession(session);
        setUser({ user_id: session.user_id, email: data.email });
        navigate('/');
      } else {
        setConfirmationNotice('Check your email to confirm your account before logging in.');
      }
    } catch {
      setError('email', { message: 'Network error — please try again' });
    }
  };

  if (confirmationNotice) {
    return (
      <Box maxW="sm" mx="auto" p={6}>
        <Stack gap={4}>
          <Box bg="blue.50" color="blue.800" borderRadius="md" p={4}>
            <Heading size="md" mb={2}>Almost there</Heading>
            <Text>{confirmationNotice}</Text>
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
        <Heading size="lg" textAlign="center">Create an account</Heading>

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

            <Field.Root invalid={!!errors.password}>
              <Field.Label>Password</Field.Label>
              <InputGroup
                w="full"
                endElement={
                  <IconButton
                    variant="ghost"
                    size="sm"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword(prev => !prev)}
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </IconButton>
                }
              >
                <Input
                  type={showPassword ? 'text' : 'password'}
                  {...register('password', {
                    required: 'Password is required',
                    minLength: { value: 8, message: 'Password must be at least 8 characters' },
                  })}
                  placeholder="Create a strong password"
                />
              </InputGroup>
              <Field.ErrorText>{errors.password?.message}</Field.ErrorText>
            </Field.Root>

            <Field.Root invalid={!!errors.referral_code}>
              <Field.Label>Teacher referral code (optional)</Field.Label>
              <Input
                {...register('referral_code')}
                placeholder="e.g. ASDX5"
              />
              <Field.ErrorText>{errors.referral_code?.message}</Field.ErrorText>
            </Field.Root>

            <Button mt={4} colorPalette="blue" loading={isSubmitting} type="submit" w="full">
              Sign Up
            </Button>
          </Stack>
        </form>

        <Text fontSize="sm" textAlign="center">
          Already have an account?{' '}
          <Link asChild color="blue.500" fontWeight="medium">
            <RouterLink to="/login">Sign in</RouterLink>
          </Link>
        </Text>
      </Stack>
    </Box>
  );
}