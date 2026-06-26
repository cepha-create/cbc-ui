// src/pages/Credits.tsx

import {
  Box,
  Button,
  Input,
  Stack,
  Text,
  Heading,
  Badge,
  Spinner,
  HStack,
  Circle,
} from '@chakra-ui/react';
import { LuZap, LuCircleCheck, LuClock } from 'react-icons/lu';
import { useState, useEffect, useRef } from 'react';
import { apiFetch } from '../lib/auth';

interface Subscription {
  status:          'free' | 'paid';
  questions_used:  number;
  questions_limit: number;
  paid_at:         string | null;
  expires_at:      string | null;
}

export function Credits() {
  const [sub,         setSub]         = useState<Subscription | null>(null);
  const [phone,       setPhone]       = useState('');
  const [loading,     setLoading]     = useState(true);
  const [paying,      setPaying]      = useState(false);
  const [polling,     setPolling]     = useState(false);
  const [message,     setMessage]     = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Load subscription status on mount ────────────────────────────────────
  useEffect(() => {
    apiFetch('/api/v1/subscription')
      .then(r => r.json())
      .then((data: Subscription) => setSub(data))
      .catch(() => setMessage({ type: 'error', text: 'Failed to load subscription info.' }))
      .finally(() => setLoading(false));
  }, []);

  // ── Stop polling on unmount ───────────────────────────────────────────────
  useEffect(() => {
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, []);

  // ── Poll for payment confirmation every 3 seconds ─────────────────────────
  const startPolling = () => {
    setPolling(true);
    let attempts = 0;
    const MAX_ATTEMPTS = 40; // 40 × 3s = 2 minutes max

    pollRef.current = setInterval(async () => {
      attempts++;
      try {
        const res  = await apiFetch('/api/v1/subscription/poll');
        const data: Subscription = await res.json();

        if (data.status === 'paid') {
          clearInterval(pollRef.current!);
          setPolling(false);
          setSub(data);
          setMessage({ type: 'success', text: '🎉 Payment confirmed! You now have unlimited access for 28 days.' });
          return;
        }

        if (attempts >= MAX_ATTEMPTS) {
          clearInterval(pollRef.current!);
          setPolling(false);
          setMessage({
            type: 'error',
            text: 'Payment not confirmed yet. If you completed the payment, please refresh the page. Otherwise try again.',
          });
        }
      } catch {
        clearInterval(pollRef.current!);
        setPolling(false);
        setMessage({ type: 'error', text: 'Lost connection while waiting for payment. Please refresh the page.' });
      }
    }, 3000);
  };

  // ── Initiate STK push ─────────────────────────────────────────────────────
  const handlePay = async () => {
    if (!phone.trim()) {
      setMessage({ type: 'error', text: 'Please enter your phone number.' });
      return;
    }

    setMessage(null);
    setPaying(true);

    try {
      const res  = await apiFetch('/api/v1/subscription/initiate', {
        method: 'POST',
        body:   JSON.stringify({ phone: phone.trim() }),
      });
      const data = await res.json();

      if (!res.ok) {
        setMessage({ type: 'error', text: data.detail ?? 'Payment initiation failed. Please try again.' });
        return;
      }

      setMessage({
        type: 'info',
        text: '📲 Check your phone! Enter your M-Pesa PIN to complete payment. Waiting for confirmation...',
      });
      startPolling();
    } catch {
      setMessage({ type: 'error', text: 'Network error. Please check your connection and try again.' });
    } finally {
      setPaying(false);
    }
  };

  const formatDate = (iso: string | null) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-KE', {
      day: 'numeric', month: 'long', year: 'numeric',
    });
  };

  if (loading) {
    return (
      <Box py={10} display='flex' justifyContent='center'>
        <Spinner size='md' color='teal.500' />
      </Box>
    );
  }

  // ── Paid plan view ────────────────────────────────────────────────────────
  if (sub?.status === 'paid') {
    return (
      <Box>
        <Stack gap={5}>
          <Stack gap={1}>
            <Heading size='md'>Your Plan</Heading>
            <Text fontSize='sm' color='fg.muted'>
              Manage your MwalimuMkononi subscription
            </Text>
          </Stack>

          <Box
            borderWidth='1px'
            borderColor='teal.200'
            borderRadius='xl'
            p={4}
            bg='teal.50'
            _dark={{ bg: 'teal.950', borderColor: 'teal.800' }}
          >
            <HStack gap={3} mb={3}>
              <Circle size='10' bg='teal.500' color='white'>
                <LuCircleCheck size={20} />
              </Circle>
              <Stack gap={0}>
                <Text fontSize='md' fontWeight='semibold'>Premium Plan</Text>
                <Badge colorPalette='teal' size='sm' fontWeight='medium'>Active</Badge>
              </Stack>
            </HStack>

            <Stack gap={2} pl='1'>
              <Text fontSize='sm' color='fg.muted'>
                Unlimited questions, every subject, every grade.
              </Text>
              <HStack gap={1.5}>
                <LuClock size={14} />
                <Text fontSize='sm' color='fg.muted'>
                  Renews or expires on <Text as='span' fontWeight='medium' color='fg'>{formatDate(sub.expires_at)}</Text>
                </Text>
              </HStack>
            </Stack>
          </Box>
        </Stack>
      </Box>
    );
  }

  // ── Free plan view ────────────────────────────────────────────────────────
  const questionsLeft = Math.max(0, (sub?.questions_limit ?? 5) - (sub?.questions_used ?? 0));

  return (
    <Box>
      <Stack gap={5}>
        <Stack gap={1}>
          <Heading size='md'>Your Plan</Heading>
          <Text fontSize='sm' color='fg.muted'>
            Manage your MwalimuMkononi subscription
          </Text>
        </Stack>

        {/* Plan status */}
        <HStack gap={3}>
          <Circle size='10' bg='orange.400' color='white'>
            <LuZap size={20} />
          </Circle>
          <Stack gap={0}>
            <Text fontSize='md' fontWeight='semibold'>Free Plan</Text>
            <Text fontSize='sm' color='fg.muted'>
              {questionsLeft} question{questionsLeft !== 1 ? 's' : ''} remaining
            </Text>
          </Stack>
        </HStack>

        {/* Upgrade pitch */}
        <Box
          bg='teal.50'
          borderRadius='xl'
          p={4}
          borderWidth='1px'
          borderColor='teal.200'
          _dark={{ bg: 'teal.950', borderColor: 'teal.800' }}
        >
          <Stack gap={1}>
            <Text fontSize='sm' fontWeight='semibold' color='teal.700' _dark={{ color: 'teal.300' }}>
              Upgrade to Premium
            </Text>
            <Text fontSize='sm' color='fg.muted'>
              KSh 1,000 for 28 days of unlimited questions
            </Text>
          </Stack>
        </Box>

        {/* Payment form — hidden while polling */}
        {!polling && (
          <Stack gap={3}>
            <Stack gap={1}>
              <Text fontSize='sm' fontWeight='medium'>Phone number</Text>
              <Input
                placeholder='07XXXXXXXX'
                size='md'
                value={phone}
                onChange={e => setPhone(e.target.value)}
                type='tel'
                disabled={paying}
              />
            </Stack>
            <Button
              colorPalette='teal'
              size='md'
              w='full'
              onClick={handlePay}
              loading={paying}
              disabled={paying}
              fontWeight='semibold'
            >
              Pay with M-Pesa
            </Button>
          </Stack>
        )}

        {/* Polling indicator */}
        {polling && (
          <HStack gap={2} justify='center' py={2}>
            <Spinner size='sm' color='teal.500' />
            <Text fontSize='sm' color='fg.muted'>Waiting for payment confirmation...</Text>
          </HStack>
        )}

        {/* Status message */}
        {message && (
          <Box
            px={4}
            py={3}
            borderRadius='lg'
            bg={
              message.type === 'success' ? 'green.50' :
              message.type === 'error'   ? 'red.50'   : 'blue.50'
            }
            _dark={{
              bg:
                message.type === 'success' ? 'green.950' :
                message.type === 'error'   ? 'red.950'   : 'blue.950',
            }}
          >
            <Text
              fontSize='sm'
              lineHeight='1.5'
              color={
                message.type === 'success' ? 'green.700' :
                message.type === 'error'   ? 'red.700'   : 'blue.700'
              }
              _dark={{
                color:
                  message.type === 'success' ? 'green.300' :
                  message.type === 'error'   ? 'red.300'   : 'blue.300',
              }}
            >
              {message.text}
            </Text>
          </Box>
        )}
      </Stack>
    </Box>
  );
}