// src/pages/login.tsx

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
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useState, useRef } from 'react';
import { InputGroup } from '../components/ui/input-group';
import { saveSession, getDeviceId } from '../lib/auth';
import { useAuth } from '../context/useAuth';
import { useSearchParams } from 'react-router-dom';

interface LoginFields {
  email: string;
  password: string;
}

export function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { setUser } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resendState, setResendState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const API_BASE = import.meta.env.VITE_API_URL ?? '';
  const expiredNotice = searchParams.get('reason') === 'expired'
    ? 'Your session expired. Please log in again.'
    : null;
  const notice = (location.state as { notice?: string } | null)?.notice ?? expiredNotice;

  // FIX: Supabase auth logs showed two "Login: Login" events firing at the
  // exact same timestamp for a single login action (likely Enter key +
  // button click both triggering handleSubmit before isSubmitting could
  // disable the button). Two near-simultaneous /login calls each revoke
  // the other's session server-side, leaving the frontend holding a
  // token pair that Supabase immediately treats as already-superseded —
  // producing a refresh_token_already_used 409 on the very next refresh.
  // This ref-based lock guarantees only one login request is ever in
  // flight, regardless of what triggered the submit.
  const submittingRef = useRef(false);

  const {
    register,
    handleSubmit,
    getValues,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFields>();

  const onSubmit = async (data: LoginFields) => {
    if (submittingRef.current) return;
    submittingRef.current = true;

    setNeedsVerification(false);
    setResendState('idle');

    try {
      const res = await fetch(`${API_BASE}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: data.email,
          password: data.password,
          device_id: getDeviceId(),
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));

        // FIX: backend now returns a distinct "email_not_confirmed" detail
        // instead of the generic invalid-credentials message, so unverified
        // users see an actionable message + a way to resend the email
        // instead of thinking their password is wrong.
        if (body?.detail === 'email_not_confirmed') {
          setNeedsVerification(true);
          setError('password', {
            message: 'Please verify your email before logging in.',
          });
          return;
        }

        setError('password', { message: body?.detail ?? 'Invalid email or password' });
        return;
      }

      const session = await res.json();
      saveSession(session);
      setUser({ user_id: session.user_id, email: data.email });
      navigate('/');
    } catch {
      setError('password', { message: 'Network error — please try again' });
    } finally {
      submittingRef.current = false;
    }
  };

  const handleResend = async () => {
    const email = getValues('email');
    if (!email) return;

    setResendState('sending');
    try {
      await fetch(`${API_BASE}/api/v1/auth/resend-verification`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      setResendState('sent');
    } catch {
      setResendState('idle');
    }
  };

  return (
    <Box maxW="sm" mx="auto" p={6}>
      <Stack gap={6}>
        <Heading size="lg" textAlign="center">Login</Heading>

        {notice ? (
          <Box bg="blue.50" color="blue.800" borderRadius="md" p={4}>
            <Text fontSize="sm">{notice}</Text>
          </Box>
        ) : null}

        {needsVerification ? (
          <Box bg="orange.50" color="orange.800" borderRadius="md" p={4}>
            <Stack gap={2}>
              <Text fontSize="sm">
                Your email hasn't been verified yet. Check your inbox for the confirmation link.
              </Text>
              <Button
                size="sm"
                variant="outline"
                colorPalette="orange"
                onClick={handleResend}
                loading={resendState === 'sending'}
                disabled={resendState === 'sent'}
              >
                {resendState === 'sent' ? 'Verification email sent' : 'Resend verification email'}
              </Button>
            </Stack>
          </Box>
        ) : null}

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
              {/*
                FIX (UI): the show/hide icon appeared to render as two
                overlapping eye glyphs while typing. Root cause: on every
                keystroke the form re-renders, and Chakra's IconButton was
                re-mounting/re-reconciling the swapped Eye/EyeOff children
                without a stable key, combined with an inherited transition
                on svg elements — fast repeated re-renders during typing
                could catch that swap mid-transition, showing both icons
                overlapped for a frame. Giving each icon an explicit key and
                removing the transition on just this icon makes the swap
                instant and stable, with no change to toggle logic itself.
              */}
              <InputGroup
                w="full"
                endElement={
                  <IconButton
                    variant="ghost"
                    size="sm"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword(prev => !prev)}
                    tabIndex={-1}
                    transition="none"
                  >
                    {showPassword ? (
                      <EyeOff key="eye-off" size={16} style={{ transition: 'none' }} />
                    ) : (
                      <Eye key="eye" size={16} style={{ transition: 'none' }} />
                    )}
                  </IconButton>
                }
              >
                <Input
                  type={showPassword ? 'text' : 'password'}
                  {...register('password', { required: 'Password is required' })}
                  placeholder="Enter password"
                />
              </InputGroup>
              <Field.ErrorText>{errors.password?.message}</Field.ErrorText>
            </Field.Root>

            <Button mt={4} colorPalette="blue" loading={isSubmitting} type="submit" w="full">
              Sign In
            </Button>
          </Stack>
        </form>

        <Stack gap={2} align="center">
          <Text fontSize="sm" textAlign="center">
            <Link asChild color="blue.500" fontWeight="medium">
              <RouterLink to="/forgot-password">Forgot password?</RouterLink>
            </Link>
          </Text>

          <Text fontSize="sm" textAlign="center">
            Don't have an account?{' '}
            <Link asChild color="blue.500" fontWeight="medium">
              <RouterLink to="/register">Sign up</RouterLink>
            </Link>
          </Text>
        </Stack>
      </Stack>
    </Box>
  );
}