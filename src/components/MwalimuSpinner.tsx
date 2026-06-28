import { keyframes } from '@emotion/react';
import { Box, Flex, Text } from '@chakra-ui/react';
import { useEffect, useState } from 'react';

// Soft pulsating ring effect for the icon
const pulseGlow = keyframes`
  0% { box-shadow: 0 0 0 0 rgba(49, 151, 149, 0.3); }
  70% { box-shadow: 0 0 0 6px rgba(49, 151, 149, 0); }
  100% { box-shadow: 0 0 0 0 rgba(49, 151, 149, 0); }
`;

// Classic wave bounce for the dots
const dotBounce = keyframes`
  0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
  40% { transform: translateY(-4px); opacity: 1; }
`;

const TAGLINES = ['Thinking...', 'Almost there...', 'On it...', 'Loading your answer...'];

export function MwalimuSpinner() {
  const [tagIndex, setTagIndex] = useState(0);
  
  useEffect(() => {
    const id = setInterval(() => setTagIndex(i => (i + 1) % TAGLINES.length), 2500);
    return () => clearInterval(id);
  }, []);

  return (
    <Flex
      align='center'
      gap='3'
      py='2.5'
      px='4'
      bg='white'
      borderRadius='2xl'
      borderTopLeftRadius='sm' // Makes it look like a received message bubble
      boxShadow='sm'
      border='1px solid'
      borderColor='gray.100'
      w='fit-content'
      role='status'
      aria-label='Loading response'
    >
      {/* Icon Wrapper with Pulse */}
      <Flex
        w='30px'
        h='30px'
        borderRadius='full'
        bg='teal.50'
        align='center'
        justify='center'
        flexShrink={0}
        css={{ animation: `${pulseGlow} 2s infinite` }}
      >
        <svg
          width='16'
          height='16'
          viewBox='0 0 24 24'
          fill='none'
          stroke='#319795' // teal.500 to match Chakra's default teal
          strokeWidth='2'
          strokeLinecap='round'
          strokeLinejoin='round'
          aria-hidden='true'
        >
          <path d='M9.5 2a2.5 2.5 0 0 1 5 0' />
          <path d='M14.5 2c1.5 0 2.5 1.5 2.5 3 0 .8-.3 1.6-.8 2.1.5.5.8 1.3.8 2.1 0 1.5-1 2.8-2.5 3.2V16' />
          <path d='M9.5 2C8 2 7 3.5 7 5c0 .8.3 1.6.8 2.1C7.3 7.6 7 8.4 7 9.2c0 1.5 1 2.8 2.5 3.2V16' />
          <path d='M9.5 16h5' />
          <path d='M8 16c0 2.2 1.8 4 4 4s4-1.8 4-4' />
        </svg>
      </Flex>

      {/* Bouncing Dots */}
      <Flex gap='1.5' aria-hidden='true' ml='1'>
        {[0, 0.15, 0.3].map((delay, i) => (
          <Box
            key={i}
            w='4px'
            h='4px'
            borderRadius='full'
            bg='teal.500'
            css={{ animation: `${dotBounce} 1.2s ease-in-out infinite`, animationDelay: `${delay}s` }}
          />
        ))}
      </Flex>

      {/* Dynamic Text */}
      <Text fontSize='sm' fontWeight='500' color='gray.500' ml='2' minW='120px'>
        {TAGLINES[tagIndex]}
      </Text>
    </Flex>
  );
}