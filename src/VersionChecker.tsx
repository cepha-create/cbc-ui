// src/VersionChecker.tsx

import { useEffect, useRef, useState } from 'react';
import { Box, Text, Button, HStack } from '@chakra-ui/react';

const POLL_INTERVAL = 5 * 60 * 1000; // 5 minutes

export function VersionChecker() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const currentVersion = useRef<string | null>(null);

  useEffect(() => {
    const checkVersion = async () => {
      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();

        if (currentVersion.current === null) {
          // First check on page load — just record the baseline, don't alert.
          currentVersion.current = data.version;
        } else if (data.version !== currentVersion.current) {
          setUpdateAvailable(true);
        }
      } catch {
        // Network hiccup — ignore, try again next interval..
      }
    };

    checkVersion();
    const interval = setInterval(checkVersion, POLL_INTERVAL);
    return () => clearInterval(interval);
  }, []);

  if (!updateAvailable) return null;

  return (
    <Box
      position='fixed'
      bottom='6'
      left='50%'
      transform='translateX(-50%)'
      bg='rgba(20, 20, 20, 0.85)'
      backdropFilter='blur(12px)'
      border='1px solid rgba(255, 255, 255, 0.08)'
      color='white'
      px='5'
      py='3'
      borderRadius='2xl'
      shadow='2xl'
      zIndex='banner'
    >
      <HStack gap='4'>
        <Box
          w='2'
          h='2'
          borderRadius='full'
          bg='teal.400'
          boxShadow='0 0 8px 2px rgba(45, 212, 191, 0.6)'
          flexShrink={0}
        />
        <Text fontSize='sm' fontWeight='medium' whiteSpace='nowrap'>
          A new version is available
        </Text>
        <Button
          size='xs'
          borderRadius='full'
          px='4'
          bg='teal.400'
          color='black'
          fontWeight='semibold'
          _hover={{ bg: 'teal.300' }}
          _active={{ bg: 'teal.500' }}
          onClick={() => window.location.reload()}
        >
          Reload
        </Button>
      </HStack>
    </Box>
  );
}