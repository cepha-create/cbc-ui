import {
  Box,
  Circle,
  Flex,
  HStack,
  IconButton,
  Stack,
  Text,
  useBreakpointValue,
  Dialog,
  Button,
} from '@chakra-ui/react';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { Tooltip } from './components/ui/tooltip';
import {
  NewChatIcon,
  SidebarIcon,
  LogoIcon,
} from './icons/sidebar-icons';
import { useSidebarContext } from './sidebar-context';
import { LuUser, LuLogOut, LuTrash2, LuZap } from 'react-icons/lu';
import { useAuth } from './context/useAuth';
import { ColorModeButton } from './components/ui/color-mode';
import { useState } from 'react';
import type { Thread } from './App';

interface Props {
  threads:        Thread[];
  activeThreadId: string | null;
  onSelectThread: (thread: Thread) => void;
  onNewChat:      () => void;
  onDeleteThread: (threadId: string) => void;
}

export function Sidebar({ threads, activeThreadId, onSelectThread, onNewChat, onDeleteThread }: Props) {
  const { sideBarVisible, toggleSidebar } = useSidebarContext();
  const { user, logout } = useAuth();
  const isMobile = useBreakpointValue({ base: true, md: false });
  const location = useLocation();
  const isOnCredits = location.pathname === '/credits';

  const [threadToDelete, setThreadToDelete] = useState<Thread | null>(null);
  const [deleting,       setDeleting]       = useState(false);

  const confirmDelete = async () => {
    if (!threadToDelete) return;
    setDeleting(true);
    await onDeleteThread(threadToDelete.id);
    setDeleting(false);
    setThreadToDelete(null);
  };

  return (
    <>
      {isMobile && sideBarVisible && (
        <Box
          position='fixed'
          inset='0'
          bg='blackAlpha.600'
          zIndex='overlay'
          onClick={toggleSidebar}
        />
      )}

      <Box
        bg='bg.muted'
        position={isMobile ? 'fixed' : 'relative'}
        zIndex={isMobile ? 'modal' : 'base'}
        h='100dvh'
        w={!sideBarVisible ? '0' : '260px'}
        overflow='hidden'
        transition='width 0.3s, transform 0.3s'
        shadow={isMobile && sideBarVisible ? 'lg' : 'none'}
      >
        <Stack h='full' px='3' py='2' gap='0'>
          {/* Top icons */}
          <Flex justify='space-between'>
            <Tooltip content='Close sidebar' positioning={{ placement: 'right' }} showArrow>
              <IconButton variant='ghost' onClick={toggleSidebar}>
                <SidebarIcon fontSize='2xl' color='fg.muted' />
              </IconButton>
            </Tooltip>

            <Tooltip content='New chat' showArrow>
              <IconButton variant='ghost' onClick={onNewChat}>
                <NewChatIcon fontSize='2xl' color='fg.muted' />
              </IconButton>
            </Tooltip>
          </Flex>

          {/* Brand row */}
          <Stack px='2' gap='0' pt='1' pb='2'>
            <HStack
              px='1'
              h='10'
              borderRadius='lg'
              w='100%'
              whiteSpace='nowrap'
              justify='space-between'
            >
              <HStack gap='2'>
                <Circle size='6' bg='transparent' borderWidth='1px' p='1'>
                  <LogoIcon boxSize='4' />
                </Circle>
                <Text fontSize='sm' fontWeight='md'>
                  MwalimuMkononi
                </Text>
              </HStack>
              {isMobile && <ColorModeButton />}
            </HStack>
          </Stack>

          {/* Upgrade / Credits link — pinned above history, always visible */}
          <Box px='1' pb='2'>
            <RouterLink
              to='/credits'
              style={{ textDecoration: 'none' }}
              onClick={() => { if (isMobile && sideBarVisible) toggleSidebar(); }}
            >
              <HStack
                px='3'
                py='2'
                borderRadius='lg'
                bg={isOnCredits ? 'bg.subtle' : 'transparent'}
                _hover={{ bg: 'bg.subtle' }}
                justify='space-between'
              >
                <HStack gap='2'>
                  <LuZap size={16} color='var(--chakra-colors-orange-400)' />
                  <Text fontSize='sm' fontWeight='medium'>Upgrade</Text>
                </HStack>
              </HStack>
            </RouterLink>
          </Box>

          {/* Divider between Upgrade and chat history */}
          <Box borderBottomWidth='1px' borderColor='border' mx='2' mb='2' />

          {/* Thread list */}
          <Stack flex='1' overflowY='auto' gap='1' px='1'>
            {threads.length === 0 && (
              <Text fontSize='xs' color='fg.subtle' px='2' pt='2'>
                No conversations yet
              </Text>
            )}
            {threads.map(thread => (
              <Box
                key={thread.id}
                px='3'
                py='2'
                borderRadius='lg'
                cursor='pointer'
                bg={activeThreadId === thread.id ? 'bg.subtle' : 'transparent'}
                _hover={{ bg: 'bg.subtle', '& .delete-btn': { opacity: 1 } }}
                onClick={() => {
                  onSelectThread(thread);
                  if (isMobile && sideBarVisible) toggleSidebar();
                }}
                position='relative'
              >
                <HStack justify='space-between'>
                  <Text
                    fontSize='sm'
                    fontWeight={activeThreadId === thread.id ? 'medium' : 'normal'}
                    truncate
                    flex='1'
                  >
                    {thread.name}
                  </Text>
                  <IconButton
                    className='delete-btn'
                    variant='ghost'
                    size='xs'
                    aria-label='Delete chat'
                    opacity={{ base: 1, md: 0 }}
                    flexShrink={0}
                    color='fg.muted'
                    _hover={{ color: 'red.500' }}
                    onClick={e => {
                      e.stopPropagation(); // don't select the thread
                      setThreadToDelete(thread);
                    }}
                  >
                    <LuTrash2 size={14} />
                  </IconButton>
                </HStack>
              </Box>
            ))}
          </Stack>

          {/* Bottom user section */}
          {user ? (
            <Box borderRadius='lg' px='1' py='2'>
              <HStack justify='space-between' whiteSpace='nowrap'>
                <HStack gap='2' overflow='hidden'>
                  <Circle size='8' fontSize='lg' borderWidth='1px' flexShrink={0}>
                    <LuUser size={16} />
                  </Circle>
                  <Stack gap='0' overflow='hidden'>
                    <Text fontSize='xs' fontWeight='medium' truncate maxW='140px'>
                      {user.email}
                    </Text>
                    <Text fontSize='xs' color='fg.subtle'>
                      Logged in
                    </Text>
                  </Stack>
                </HStack>

                <Tooltip content='Log out' showArrow>
                  <IconButton
                    variant='ghost'
                    size='sm'
                    aria-label='Log out'
                    onClick={logout}
                    flexShrink={0}
                  >
                    <LuLogOut size={16} />
                  </IconButton>
                </Tooltip>
              </HStack>
            </Box>
          ) : (
            <RouterLink to='/login' style={{ textDecoration: 'none' }}>
              <Box
                _hover={{ textDecor: 'none', layerStyle: 'fill.muted' }}
                borderRadius='lg'
                px='1'
                py='2'
              >
                <HStack whiteSpace='nowrap'>
                  <Circle size='8' fontSize='lg' borderWidth='1px'>
                    <LuUser size={16} />
                  </Circle>
                  <Stack gap='0' fontWeight='medium'>
                    <Text fontSize='sm'>Login</Text>
                    <Text fontSize='xs' color='fg.subtle'>
                      Access your saved progress
                    </Text>
                  </Stack>
                </HStack>
              </Box>
            </RouterLink>
          )}
        </Stack>
      </Box>

      {/* Delete confirmation dialog */}
      <Dialog.Root
        open={!!threadToDelete}
        onOpenChange={e => { if (!e.open) setThreadToDelete(null); }}
      >
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content maxW='sm'>
            <Dialog.Body p={6}>
              <Stack gap={4}>
                <Stack gap={1}>
                  <Text fontWeight='semibold' fontSize='lg'>Delete chat</Text>
                  <Text fontSize='sm' color='fg.muted'>
                    Are you sure you want to delete "{threadToDelete?.name}"? This cannot be undone.
                  </Text>
                </Stack>
                <HStack justify='flex-end' gap={3}>
                  <Button
                    variant='ghost'
                    onClick={() => setThreadToDelete(null)}
                    disabled={deleting}
                  >
                    Cancel
                  </Button>
                  <Button
                    colorPalette='red'
                    onClick={confirmDelete}
                    loading={deleting}
                  >
                    Delete
                  </Button>
                </HStack>
              </Stack>
            </Dialog.Body>
          </Dialog.Content>
        </Dialog.Positioner>
      </Dialog.Root>
    </>
  );
}