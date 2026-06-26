import {
  Box,
  Center,
  Heading,
  IconButton,
  Textarea,
  Text,
  VStack,
  HStack,
  Circle,
  Flex,
  Spinner,
} from '@chakra-ui/react';
import { keyframes } from '@emotion/react';
import { InputGroup } from './components/ui/input-group';
import { EnterIcon } from './icons/other-icons';
import { LogoIcon } from './icons/sidebar-icons';
import { LuSquare } from 'react-icons/lu';
import { useState, useRef, useEffect } from 'react';
import type { Message } from './App';
import { ImageLightbox } from './ImageLightbox';
import { MarkdownMessage } from './MarkdownMessage';

interface Props {
  messages: Message[];
  onSend:   (prompt: string, signal?: AbortSignal) => Promise<void>;
  loading?: boolean;
}

const bounce = keyframes`
  0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
  40%           { transform: scale(1);   opacity: 1;   }
`;

function TypingDots() {
  return (
    <HStack gap='1' py='1'>
      {[0, 1, 2].map(i => (
        <Box
          key={i}
          w='6px'
          h='6px'
          borderRadius='full'
          bg='fg.muted'
          css={{
            animation: `${bounce} 1.4s infinite ease-in-out`,
            animationDelay: `${i * 0.16}s`,
          }}
        />
      ))}
    </HStack>
  );
}

const hiddenScrollbar = {
  '&::-webkit-scrollbar': { display: 'none' },
  scrollbarWidth: 'none' as const,
  msOverflowStyle: 'none' as const,
};

export function MiddleSection({ messages, onSend, loading }: Props) {
  const [inputValue, setInputValue] = useState('');
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [sending,     setSending]     = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const MAX_TEXTAREA_HEIGHT = 160;
  const autoResize = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`;
  };

  useEffect(() => {
    autoResize();
  }, [inputValue]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    const prompt = inputValue.trim();
    if (!prompt || sending) return;

    setInputValue('');
    setSending(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      await onSend(prompt, controller.signal);
    } finally {
      abortControllerRef.current = null;
      setSending(false);
    }
  };

  const handleStop = () => {
    abortControllerRef.current?.abort();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const renderEndButton = () => (
    <IconButton
      fontSize='2xl'
      size='sm'
      borderRadius='full'
      disabled={!sending && (inputValue.trim() === '' || loading)}
      onClick={sending ? handleStop : handleSend}
      aria-label={sending ? 'Stop request' : 'Send message'}
      colorPalette={sending ? 'red' : undefined}
    >
      {sending ? <LuSquare /> : <EnterIcon fontSize='2xl' />}
    </IconButton>
  );

  return (
    <>
      <style>{`
        @media (pointer: fine) {
          .chat-image-thumb:hover { opacity: 0.88; transform: scale(1.01); }
        }
      `}</style>
      
      <Flex
        direction='column'
        h='full'
        w='full'
        maxW='900px'
        mx='auto'
        px={{ base: 2, md: 4 }}
        py={{ base: 2, md: 4 }}
        overflow='hidden'
      >
        <Flex
          direction='column'
          h='full'
          w='full'
          borderWidth='1px'
          borderColor='border'
          borderRadius='2xl'
          overflow='hidden'
          bg='bg.panel'
        >
          {/* STRUCTURAL FIX: Isolate the overlay from the scrollable area */}
          <Box flex='1' position='relative' overflow='hidden'>
            
            {/* The Overlay Spinner - Stays perfectly pinned over the container */}
            {loading && (
              <Center position='absolute' inset={0} bg='bg.panel' zIndex={10}>
                <Spinner size='lg' color='teal.500' />
              </Center>
            )}

            {/* Scrollable Content Area - Sits underneath the pinned overlay */}
            <Box h='full' w='full' overflowY='auto' px={{ base: 4, md: 6 }} py='4' css={hiddenScrollbar}>
              {messages.length === 0 ? (
                <Center h='full' w='full'>
                  <VStack gap={{ base: 5, md: 8 }} w='full' maxW='768px'>
                    <Circle size={{ base: '14', md: '20' }} bg='transparent' borderWidth='1px' p='3'>
                      <LogoIcon boxSize={{ base: '7', md: '10' }} color='teal.500' />
                    </Circle>
                    <Heading size={{ base: 'xl', md: '3xl' }} textAlign='center' lineHeight='shorter'>
                      How can I help you learn today?
                    </Heading>
                  </VStack>
                </Center>
              ) : (
                <VStack gap='6' w='full' maxW='768px' mx='auto' align='stretch'>
                  {messages.map(m => (
                    <VStack key={m.id} align='stretch' gap='3'>
                      <Flex justify='flex-end'>
                        <Box bg='teal.500' color='white' px='4' py='2' borderRadius='2xl' maxW='80%' fontSize='sm'>
                          {m.user_prompt}
                        </Box>
                      </Flex>
                      <Flex justify='flex-start'>
                        <Box bg='bg.muted' px='4' py='2' borderRadius='2xl' maxW='80%' fontSize='sm'>
                          {m.answer === null ? (
                            <TypingDots />
                          ) : m.error ? (
                            <Text color='red.500' fontWeight='medium'>{m.answer}</Text>
                          ) : (
                            <>
                              <MarkdownMessage content={m.answer ?? ''} />
                              {m.image_payload && (() => {
                                const imgSrc = m.image_payload!.startsWith('data:')
                                  ? m.image_payload!
                                  : `data:image/jpeg;base64,${m.image_payload}`;
                                return (
                                  <Box mt='2'>
                                    <img
                                      src={imgSrc}
                                      alt='Agent response'
                                      onClick={() => setLightboxSrc(imgSrc)}
                                      style={{
                                        maxWidth: '100%',
                                        borderRadius: '8px',
                                        cursor: 'pointer',
                                        transition: 'opacity 0.15s ease, transform 0.15s ease',
                                      }}
                                      className='chat-image-thumb'
                                    />
                                  </Box>
                                );
                              })()}
                            </>
                          )}
                        </Box>
                      </Flex>
                    </VStack>
                  ))}
                  <div ref={bottomRef} />
                </VStack>
              )}
            </Box>
          </Box>

          {/* Persistent Input Bar - Never re-renders/unmounts */}
          <Box px={{ base: 4, md: 6 }} py='3' w='full' maxW='768px' mx='auto' flexShrink={0}>
            <InputGroup w='full' endElement={renderEndButton()}>
              <Textarea
                ref={textareaRef}
                placeholder='Ask Mwalimu...'
                variant='subtle'
                size='lg'
                borderRadius='3xl'
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={sending || loading}
                rows={1}
                resize='none'
                overflowY='auto'
                maxH={`${MAX_TEXTAREA_HEIGHT}px`}
                py='4'
                pl='5'
                wordBreak='break-word'
                css={hiddenScrollbar}
                // Using an inline style makes this immune to Chakra UI component variant overrides
                style={{ paddingRight: '4.5rem' }} 
              />
            </InputGroup>
          </Box>
        </Flex>
      </Flex>

      <ImageLightbox
        src={lightboxSrc ?? ''}
        isOpen={!!lightboxSrc}
        onClose={() => setLightboxSrc(null)}
      />
    </>
  );
}