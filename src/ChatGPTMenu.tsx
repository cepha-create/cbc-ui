import { Button, useBreakpointValue } from '@chakra-ui/react';
import { MenuContent, MenuItem, MenuRoot, MenuTrigger } from '@/components/ui/menu';
import { ChevronDown, GraduationCap, BookOpen, Check, CheckSquare } from 'lucide-react';

const CURRICULUM = {
  'Grade 6': ['Science', 'SST', 'Kiswahili', 'Maths', 'CRE', 'Agriculture', 'Creative-Arts'],
  'Grade 7': ['English', 'Science', 'SST', 'Kiswahili', 'Pre-Technical', 'Maths', 'CRE', 'Agriculture', 'Creative-Arts'],
  'Grade 8': ['English', 'Science', 'SST', 'Kiswahili', 'Pre-Technical', 'Maths', 'CRE'],
  'Grade 9': ['English', 'Science', 'SST', 'Kiswahili', 'Pre-Technical', 'Maths', 'CRE', 'Agriculture', 'Creative-Arts'],
  
};

const gradeShort = (grade: string) => grade.replace('Grade ', 'G');
const subjectShort = (subject: string) => subject.slice(0, 3).toUpperCase();
const modeShort = (mode: string) => (mode === 'Learning' ? 'Learn' : 'Test');

const focusStyles = {
  _focus: { boxShadow: 'none', outline: 'none' },
  _focusVisible: { boxShadow: 'none', outline: 'none' },
};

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
          {...focusStyles}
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
          {...focusStyles}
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
          {...focusStyles}
        >
          <CheckSquare size={14} /> {label} <ChevronDown size={12} />
        </Button>
      </MenuTrigger>
      <MenuContent>
        <MenuItem value='Learning' onClick={() => setMode('Learning')}>
          Learning {mode === 'Learning' && <Check size={14} style={{ marginLeft: 'auto' }} />}
        </MenuItem>
      </MenuContent>
    </MenuRoot>
  );
};