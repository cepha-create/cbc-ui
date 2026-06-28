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
import { LuSquare, LuLightbulb, LuChevronLeft, LuChevronRight, LuX } from 'react-icons/lu';
import { useState, useRef, useEffect } from 'react';
import type { Message } from './App';
import { ImageLightbox } from './ImageLightbox';
import { MarkdownMessage } from './MarkdownMessage';
import { MwalimuSpinner } from './components/MwalimuSpinner';

interface Props {
  messages: Message[];
  onSend:   (prompt: string, signal?: AbortSignal) => Promise<void>;
  loading?: boolean;
}

const TIPS = [
  'Ask to be tested on any topic — for example: "Test me on diffusion" or "Quiz me on the water cycle".',
  'Break topics down by asking "Explain [topic] step by step" to understand concepts more easily.',
  'Ask for examples to make abstract ideas concrete — try "Give me a real-life example of photosynthesis".',
  'If an explanation is unclear, just say "Explain that more simply" and Mwalimu will try again.',
  'Summarise what you have learned by asking "Give me a summary of everything we covered today".',
  'Ask "What are common mistakes students make with [topic]?" to avoid errors before your exam.',
];

function TipsPanel({ onClose }: { onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const prev = () => setIndex(i => (i - 1 + TIPS.length) % TIPS.length);
  const next = () => setIndex(i => (i + 1) % TIPS.length);

  return (
    <Box
      bg='bg.muted'
      borderWidth='1px'
      borderColor='border'
      borderRadius='xl'
      px='4'
      py='3'
      w='full'
      maxW='768px'
      mx='auto'
      mb='2'
    >
      <Flex align='flex-start' gap='2'>
        <Box color='teal.500' mt='0.5' flexShrink={0}>
          <LuLightbulb size={15} />
        </Box>
        <Text fontSize='sm' flex='1' lineHeight='1.6'>
          {TIPS[index]}
        </Text>
        <IconButton
          aria-label='Close tips'
          variant='ghost'
          size='2xs'
          borderRadius='full'
          onClick={onClose}
          mt='-0.5'
          flexShrink={0}
        >
          <LuX size={13} />
        </IconButton>
      </Flex>
      <Flex align='center' justify='space-between' mt='2' pl='5'>
        <HStack gap='1'>
          <IconButton
            aria-label='Previous tip'
            variant='outline'
            size='2xs'
            borderRadius='md'
            onClick={prev}
          >
            <LuChevronLeft size={13} />
          </IconButton>
          <IconButton
            aria-label='Next tip'
            variant='outline'
            size='2xs'
            borderRadius='md'
            onClick={next}
          >
            <LuChevronRight size={13} />
          </IconButton>
        </HStack>
        <Text fontSize='xs' color='fg.muted'>
          {index + 1} / {TIPS.length}
        </Text>
      </Flex>
    </Box>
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
  const [showTips,    setShowTips]    = useState(false);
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

  useEffect(() => { autoResize(); }, [inputValue]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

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

  const handleStop = () => { abortControllerRef.current?.abort(); };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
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
          <Box flex='1' position='relative' overflow='hidden'>

            {/* Full-panel overlay spinner — original Chakra spinner kept here */}
            {loading && (
              <Center position='absolute' inset={0} bg='bg.panel' zIndex={10}>
                <Spinner size='lg' color='teal.500' />
              </Center>
            )}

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
                        <Box
                          bg='teal.500'
                          color='white'
                          px='4'
                          py='2'
                          borderRadius='2xl'
                          maxW='80%'
                          fontSize='sm'
                        >
                          {m.user_prompt}
                        </Box>
                      </Flex>
                      <Flex justify='flex-start'>
                        {/* Lighter bg in dark mode for assistant bubble */}
                        <Box
                          bg={{ base: 'gray.100', _dark: 'gray.700' }}
                          px='4'
                          py='2'
                          borderRadius='2xl'
                          maxW='80%'
                          fontSize='sm'
                        >
                          {m.answer === null ? (
                            <MwalimuSpinner />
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

          <Box px={{ base: 4, md: 6 }} py='3' w='full' maxW='768px' mx='auto' flexShrink={0}>
            {showTips && <TipsPanel onClose={() => setShowTips(false)} />}
            <Flex align='center' gap='2'>
              <IconButton
                aria-label={showTips ? 'Hide tips' : 'Show tips'}
                variant={showTips ? 'solid' : 'ghost'}
                colorPalette={showTips ? 'teal' : undefined}
                size='sm'
                borderRadius='full'
                onClick={() => setShowTips(v => !v)}
                flexShrink={0}
              >
                <LuLightbulb size={16} />
              </IconButton>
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
                  style={{ paddingRight: '4.5rem' }}
                />
              </InputGroup>
            </Flex>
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