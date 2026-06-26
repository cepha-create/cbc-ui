import { Button, useBreakpointValue } from '@chakra-ui/react';
import { MenuContent, MenuItem, MenuRoot, MenuTrigger } from '@/components/ui/menu';
import { ChevronDown, GraduationCap, BookOpen, Check, CheckSquare } from 'lucide-react';

const CURRICULUM = {
  'Grade 6': ['Mathematics', 'English', 'Kiswahili'],
  'Grade 7': ['Mathematics', 'Science', 'Social Studies'],
  'Grade 8': ['Mathematics', 'Science', 'Social Studies'],
};

const gradeShort = (grade: string) => grade.replace('Grade ', 'G');
const subjectShort = (subject: string) => subject.slice(0, 3).toUpperCase();
const modeShort = (mode: string) => (mode === 'Learning' ? 'Learn' : 'Test');

export const GradeMenu = ({ grade, setGrade, setSubject }: any) => {
  const label = useBreakpointValue({ base: gradeShort(grade), md: grade });

  return (
    <MenuRoot>
      <MenuTrigger asChild>
        <Button
          variant='outline'
          size={{ base: 'xs', md: 'sm' }}
          borderRadius='full'
          gap={1}
          minW='0'
          px={{ base: 2, md: 3 }}
        >
          <GraduationCap size={14} /> {label} <ChevronDown size={12} />
        </Button>
      </MenuTrigger>
      <MenuContent>
        {Object.keys(CURRICULUM).map((g) => (
          <MenuItem
            value={g}
            key={g}
            onClick={() => {
              setGrade(g);
              setSubject(CURRICULUM[g as keyof typeof CURRICULUM][0]);
            }}
          >
            {g} {grade === g && <Check size={14} style={{ marginLeft: 'auto' }} />}
          </MenuItem>
        ))}
      </MenuContent>
    </MenuRoot>
  );
};

export const SubjectMenu = ({ grade, subject, setSubject }: any) => {
  const label = useBreakpointValue({ base: subjectShort(subject), md: subject });

  return (
    <MenuRoot>
      <MenuTrigger asChild>
        <Button
          variant='outline'
          size={{ base: 'xs', md: 'sm' }}
          borderRadius='full'
          gap={1}
          minW='0'
          px={{ base: 2, md: 3 }}
        >
          <BookOpen size={14} /> {label} <ChevronDown size={12} />
        </Button>
      </MenuTrigger>
      <MenuContent>
        {CURRICULUM[grade as keyof typeof CURRICULUM].map((s: string) => (
          <MenuItem value={s} key={s} onClick={() => setSubject(s)}>
            {s} {subject === s && <Check size={14} style={{ marginLeft: 'auto' }} />}
          </MenuItem>
        ))}
      </MenuContent>
    </MenuRoot>
  );
};

export const ModeMenu = ({ mode, setMode }: any) => {
  const label = useBreakpointValue({ base: modeShort(mode), md: mode });

  return (
    <MenuRoot>
      <MenuTrigger asChild>
        <Button
          variant='outline'
          size={{ base: 'xs', md: 'sm' }}
          borderRadius='full'
          gap={1}
          minW='0'
          px={{ base: 2, md: 3 }}
        >
          <CheckSquare size={14} /> {label} <ChevronDown size={12} />
        </Button>
      </MenuTrigger>
      <MenuContent>
        <MenuItem value='Learning' onClick={() => setMode('Learning')}>
          Learning {mode === 'Learning' && <Check size={14} style={{ marginLeft: 'auto' }} />}
        </MenuItem>
        <MenuItem value='Testing' onClick={() => setMode('Testing')}>
          Testing {mode === 'Testing' && <Check size={14} style={{ marginLeft: 'auto' }} />}
        </MenuItem>
      </MenuContent>
    </MenuRoot>
  );
};