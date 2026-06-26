import { Flex, IconButton } from '@chakra-ui/react';
import { GradeMenu, SubjectMenu, ModeMenu } from './ChatGPTMenu';
import { Tooltip } from './components/ui/tooltip';
import { ColorModeButton } from './components/ui/color-mode';
import { SidebarIcon } from './icons/sidebar-icons';
import { useSidebarContext } from './sidebar-context';

export function TopSection({ grade, setGrade, subject, setSubject, mode, setMode }: any) {
  const { sideBarVisible, toggleSidebar } = useSidebarContext();

  return (
    <Flex justify='space-between' align='center' p='2' w='full' gap='1'>
      {/* LEFT: sidebar toggle */}
      <Flex align='center' flexShrink={0}>
        {!sideBarVisible && (
          <Tooltip content='Toggle sidebar' positioning={{ placement: 'right' }} showArrow>
            <IconButton variant='ghost' onClick={toggleSidebar}>
              <SidebarIcon fontSize='2xl' color='fg.muted' />
            </IconButton>
          </Tooltip>
        )}
      </Flex>

      {/* CENTER: menus — color mode hidden on mobile (shown in sidebar instead) */}
      <Flex
        justify='center'
        align='center'
        gap={{ base: '1', md: '2' }}
        flex='1'
        overflow='hidden'
      >
        <GradeMenu grade={grade} setGrade={setGrade} setSubject={setSubject} />
        <SubjectMenu grade={grade} subject={subject} setSubject={setSubject} />
        <ModeMenu mode={mode} setMode={setMode} />
        <Flex display={{ base: 'none', md: 'flex' }}>
          <ColorModeButton />
        </Flex>
      </Flex>

      {/* RIGHT: spacer */}
      <Flex minW={{ base: '0', md: '40px' }} flexShrink={0} />
    </Flex>
  );
}