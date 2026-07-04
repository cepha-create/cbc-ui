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
        // Network hiccup — ignore, try again next interval.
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
      bottom='4'
      left='50%'
      transform='translateX(-50%)'
      bg='teal.600'
      color='white'
      px='4'
      py='3'
      borderRadius='lg'
      shadow='lg'
      zIndex='banner'
    >
      <HStack gap='4'>
        <Text fontSize='sm'>A new version is available.</Text>
        <Button size='xs' colorPalette='whiteAlpha' onClick={() => window.location.reload()}>
          Reload
        </Button>
      </HStack>
    </Box>
  );
}