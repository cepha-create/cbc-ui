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
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { InputGroup } from '../components/ui/input-group';
import { saveSession, getDeviceId } from '../lib/auth';
import { useAuth } from '../context/useAuth';


interface LoginFields {
  email:    string;
  password: string;
}

export function Login() {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const API_BASE = import.meta.env.VITE_API_URL ?? '';


  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFields>();

  const onSubmit = async (data: LoginFields) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/auth/login`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email:     data.email,
          password:  data.password,
          device_id: getDeviceId(),
        }),
      });

      if (!res.ok) {
        setError('password', { message: 'Invalid email or password' });
        return;
      }

      const session = await res.json();
      saveSession(session);

      // Update context immediately so App.tsx doesn't redirect back to /login
      setUser({ user_id: session.user_id, email: data.email });

      navigate('/');
    } catch {
      setError('password', { message: 'Network error — please try again' });
    }
  };

  return (
    <Box maxW="sm" mx="auto" p={6}>
      <Stack gap={6}>
        <Heading size="lg" textAlign="center">Login</Heading>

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
                w='full'
                endElement={
                  <IconButton
                    variant='ghost'
                    size='sm'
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
                  {...register('password', { required: 'Password is required' })}
                  placeholder="Enter password"
                />
              </InputGroup>
              <Field.ErrorText>{errors.password?.message}</Field.ErrorText>
            </Field.Root>

            <Button
              mt={4}
              colorPalette="blue"
              loading={isSubmitting}
              type="submit"
              w="full"
            >
              Sign In
            </Button>
          </Stack>
        </form>

        <Text fontSize="sm" textAlign="center">
          Don't have an account?{' '}
          <Link asChild color="blue.500" fontWeight="medium">
            <RouterLink to="/register">Sign up</RouterLink>
          </Link>
        </Text>
      </Stack>
    </Box>
  );
}