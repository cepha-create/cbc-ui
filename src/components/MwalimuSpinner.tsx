import { keyframes } from '@emotion/react';
import { Box, Flex, Text } from '@chakra-ui/react';
import { useEffect, useState } from 'react';

const brainBob = keyframes`
  0%, 100% { transform: translateY(0); }
  50%       { transform: translateY(-3px); }
`;
const dotBounce = keyframes`
  0%, 80%, 100% { transform: scale(0.6); opacity: 0.35; }
  40%           { transform: scale(1);   opacity: 1;    }
`;
const fadeIn = keyframes`
  from { opacity: 0; }
  to   { opacity: 1; }
`;

const TAGLINES = [
  'Thinking...',
  'Almost there...',
  'On it...',
  'Loading your answer...',
];

export function MwalimuSpinner() {
  const [tagIndex, setTagIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTagIndex(i => (i + 1) % TAGLINES.length), 2000);
    return () => clearInterval(id);
  }, []);

  return (
    <Flex
      direction='column'
      align='center'
      justify='center'
      gap='3'
      py='6'
      role='status'
      aria-label='Loading response'
      css={{ animation: `${fadeIn} 0.3s ease` }}
    >
      <Flex
        w='52px'
        h='52px'
        borderRadius='full'
        bg='teal.50'
        border='2px solid'
        borderColor='teal.400'
        align='center'
        justify='center'
        flexShrink={0}
      >
        <svg
          width='26'
          height='26'
          viewBox='0 0 24 24'
          fill='none'
          stroke='#0F6E56'
          strokeWidth='1.5'
          strokeLinecap='round'
          strokeLinejoin='round'
          aria-hidden='true'
          style={{ animation: `${brainBob} 2s ease-in-out infinite` }}
        >
          <path d='M9.5 2a2.5 2.5 0 0 1 5 0' />
          <path d='M14.5 2c1.5 0 2.5 1.5 2.5 3 0 .8-.3 1.6-.8 2.1.5.5.8 1.3.8 2.1 0 1.5-1 2.8-2.5 3.2V16' />
          <path d='M9.5 2C8 2 7 3.5 7 5c0 .8.3 1.6.8 2.1C7.3 7.6 7 8.4 7 9.2c0 1.5 1 2.8 2.5 3.2V16' />
          <path d='M9.5 16h5' />
          <path d='M8 16c0 2.2 1.8 4 4 4s4-1.8 4-4' />
        </svg>
      </Flex>

      <Flex gap='1.5' aria-hidden='true'>
        {[0, 0.2, 0.4].map((delay, i) => (
          <Box
            key={i}
            w='6px'
            h='6px'
            borderRadius='full'
            bg='teal.400'
            css={{ animation: `${dotBounce} 1.4s ease-in-out infinite`, animationDelay: `${delay}s` }}
          />
        ))}
      </Flex>

      <Text fontSize='xs' color='fg.muted'>
        {TAGLINES[tagIndex]}
      </Text>
    </Flex>
  );
}