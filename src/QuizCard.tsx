import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Text,
  Badge,
  Textarea,
  Input,
  Table,
} from '@chakra-ui/react';
import type {
  QuizPayload,
  MCQQuestion,
  OpenQuestion,
  TableQuestion,
  FillBlankQuestion,
} from './QuizTypes';
import * as katex from 'katex';
import 'katex/dist/katex.min.css';
import MarkdownIt from 'markdown-it';
import mk from 'markdown-it-katex';
import DOMPurify from 'dompurify';

// Render LaTeX safely using KaTeX
// Markdown + KaTeX renderer with sanitization
const md = new MarkdownIt({ html: false, linkify: true, typographer: true }).use(mk as any);

function MathText({ children, displayMode = false, ...rest }: { children?: any; displayMode?: boolean; [k: string]: any }) {
  const raw = String(children ?? '');
  try {
    const rendered = md.render(raw);
    // DOMPurify expects a window; cast to any to avoid TS issues in some setups
    const clean = (DOMPurify as any).sanitize(rendered);
    return <Text {...rest} dangerouslySetInnerHTML={{ __html: clean }} />;
  } catch (err) {
    const safe = raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return <Text {...rest}>{safe}</Text>;
  }
}

// ─── Icons ────────────────────────────────────────────────────────────────────

const CheckIcon = () => (
  <svg width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='3'>
    <path strokeLinecap='round' strokeLinejoin='round' d='M5 13l4 4L19 7' />
  </svg>
);
const XIcon = () => (
  <svg width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='3'>
    <path strokeLinecap='round' strokeLinejoin='round' d='M6 18L18 6M6 6l12 12' />
  </svg>
);
const ChevronRight = () => (
  <svg width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2.5'>
    <path strokeLinecap='round' strokeLinejoin='round' d='M9 5l7 7-7 7' />
  </svg>
);

// ─── MCQ ──────────────────────────────────────────────────────────────────────

function MCQRenderer({
  q,
  answered,
  onAnswer,
}: {
  q: MCQQuestion;
  answered: string | null;
  onAnswer: (l: string) => void;
}) {
  return (
    <Box display='flex' flexDirection='column' gap='2' mb='4'>
      {q.options.map((opt) => {
        const isSelected = answered === opt.label;
        const isCorrect  = opt.label === q.correct || opt.text === q.correct;
        const isReveal   = !!answered && isCorrect && answered !== opt.label;

        let borderColor = 'border';
        let bg          = 'bg.subtle';

        if (answered) {
          if (isSelected && isCorrect)  { borderColor = 'green.500'; bg = 'green.subtle'; }
          if (isSelected && !isCorrect) { borderColor = 'red.500';   bg = 'red.subtle';   }
          if (isReveal)                 { borderColor = 'green.200'; bg = 'green.subtle'; }
        }

        const showFeedback = !!answered && (isSelected || isReveal);

        return (
          <Box
            key={opt.label}
            as='button'
            width='100%'
            textAlign='left'
            borderRadius='xl'
            border='1.5px solid'
            borderColor={borderColor}
            bg={bg}
            px='3'
            py='2.5'
            cursor={answered ? 'default' : 'pointer'}
            transition='all 0.15s'
            _hover={!answered ? { borderColor: 'gray.400', bg: 'bg.muted' } : {}}
            onClick={() => !answered && onAnswer(opt.label)}
            display='flex'
            alignItems='flex-start'
            gap='2.5'
          >
            <Text fontWeight='700' color='fg.muted' minW='5' fontSize='sm'>
              {opt.label}.
            </Text>
            <Box flex='1'>
              <MathText fontSize='md' fontWeight='600' color='fg' lineHeight='1.55' mb='4'>
                {opt.text}
              </MathText>
              {showFeedback && (
                <Box mt='1.5'>
                  <Box display='flex' alignItems='center' gap='1.5' mb='1'>
                    <Box color={isCorrect ? 'green.500' : 'red.500'}>
                      {isCorrect ? <CheckIcon /> : <XIcon />}
                    </Box>
                    <Text
                      fontSize='xs'
                      fontWeight='700'
                      color={isCorrect ? 'green.500' : 'red.500'}
                    >
                      {isCorrect ? 'Right answer' : 'Not quite'}
                    </Text>
                  </Box>
                  {q.explanation && isCorrect && (
                    <MathText fontSize='xs' color='fg.muted' lineHeight='1.4'>
                      {q.explanation}
                    </MathText>
                  )}
                </Box>
              )}
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}

// ─── Open ─────────────────────────────────────────────────────────────────────

function OpenRenderer({
  q,
  revealed,
  value,
  onChange,
  onReveal,
}: {
  q: OpenQuestion;
  revealed: boolean;
  value: string;
  onChange: (val: string) => void;
  onReveal: (val: string) => void;
}) {
  return (
    <Box mb='4'>
      {q.hint && (
        <Text fontSize='xs' color='fg.muted' fontStyle='italic' mb='2'>
          Hint: {q.hint}
        </Text>
      )}
      <Textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={revealed}
        placeholder='Write your answer here…'
        fontSize='sm'
        minH='24'
        mb='3'
        resize='vertical'
        bg='bg.subtle'
        borderColor='border'
        _focus={{ borderColor: 'purple.500' }}
      />
      <Text fontSize='xs' color='fg.muted' fontStyle='italic' mb='2'>
        ℹ️ This question is for reflection only and does not count towards your score.
      </Text>
      {revealed ? (
        <Box
          bg='green.subtle'
          border='1px solid'
          borderColor='green.200'
          borderRadius='xl'
          p='3'
          mb='2'
        >
          <Box display='flex' alignItems='center' gap='2' mb='2'>
            <Box color='green.500'><CheckIcon /></Box>
            <Text fontSize='sm' fontWeight='700' color='green.500'>Model answer</Text>
          </Box>
          <MathText fontSize='sm' color='fg' lineHeight='1.5'>{q.modelAnswer}</MathText>
        </Box>
      ) : (
        <Button
          size='sm'
          variant='outline'
          colorPalette='purple'
          onClick={() => onReveal(value)}
        >
          Reveal answer
        </Button>
      )}
    </Box>
  );
}

// ─── Table ────────────────────────────────────────────────────────────────────

function TableRenderer({
  q,
  submitted,
  inputs,
  setInputs,
  onSubmit,
}: {
  q: TableQuestion;
  submitted: boolean;
  inputs: Record<string, string>;
  setInputs: (val: Record<string, string>) => void;
  onSubmit: (a: Record<string, string>) => void;
}) {
  const [checked, setChecked] = useState<Record<string, string> | null>(submitted ? inputs : null);

  function handleCheck() {
    setChecked({ ...inputs });
    onSubmit(inputs);
  }

  return (
    <Box mb='4'>
      {q.answerOptions && !submitted && (
        <Box mb='3'>
          <Text fontSize='xs' color='fg.muted' fontStyle='italic' mb='1.5'>
            Answer options:
          </Text>
          <Box display='flex' flexWrap='wrap' gap='2'>
            {q.answerOptions.map((o) => (
              <Badge key={o} variant='outline' colorPalette='gray' fontSize='xs'>
                {o}
              </Badge>
            ))}
          </Box>
        </Box>
      )}

      <Box overflowX='auto' mb='3'>
        <Table.Root size='sm' variant='outline'>
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeader w='8'>#</Table.ColumnHeader>
              <Table.ColumnHeader>
                <MathText as='div' fontSize='xs'>{q.columnHeaders[0]}</MathText>
              </Table.ColumnHeader>
              <Table.ColumnHeader>
                <MathText as='div' fontSize='xs'>{q.columnHeaders[1]}</MathText>
              </Table.ColumnHeader>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {q.rows.map((row) => {
              const ua      = checked?.[row.id];
              const correct = ua?.trim().toLowerCase() === row.answer.trim().toLowerCase();
              return (
                <Table.Row key={row.id}>
                  <Table.Cell color='fg.muted' fontWeight='700'>{row.id}</Table.Cell>
                  <Table.Cell fontSize='xs'>
                    <MathText as='div' fontSize='xs'>{row.description}</MathText>
                  </Table.Cell>
                  <Table.Cell>
                    <Box display='flex' alignItems='center' gap='2'>
                      <Input
                        size='xs'
                        value={inputs[row.id] ?? ''}
                        onChange={(e) =>
                          setInputs({ ...inputs, [row.id]: e.target.value })
                        }
                        disabled={submitted}
                        placeholder='Type here…'
                        borderColor={
                          ua !== undefined
                            ? correct
                              ? 'green.500'
                              : 'red.500'
                            : 'border'
                        }
                        color={
                          ua !== undefined
                            ? correct
                              ? 'green.500'
                              : 'red.500'
                            : 'fg'
                        }
                        bg={
                          ua !== undefined
                            ? correct
                              ? 'green.subtle'
                              : 'red.subtle'
                            : 'bg.subtle'
                        }
                        minW='32'
                        _focus={{ borderColor: 'purple.500' }}
                      />
                      {submitted && !correct && (
                        <Badge colorPalette='green' variant='subtle' fontSize='xs'>
                          <MathText as='span' fontSize='xs'>{row.answer}</MathText>
                        </Badge>
                      )}
                    </Box>
                  </Table.Cell>
                </Table.Row>
              );
            })}
          </Table.Body>
        </Table.Root>
      </Box>

      {!submitted ? (
        <Button
          size='sm'
          variant='outline'
          colorPalette='purple'
          onClick={handleCheck}
          disabled={Object.keys(inputs).length !== q.rows.length || Object.values(inputs).some((v) => !v.trim())}
        >
          Check answers
        </Button>
      ) : (
        <Text fontSize='xs' color='fg.muted'>
          Wrong answers show the correct answer in green.
        </Text>
      )}
    </Box>
  );
}

// ─── Fill blank ───────────────────────────────────────────────────────────────

function FillBlankRenderer({
  q,
  answered,
  value,
  onChange,
  onAnswer,
}: {
  q: FillBlankQuestion;
  answered: boolean;
  value: string;
  onChange: (val: string) => void;
  onAnswer: (correct: boolean) => void;
}) {
  const correct = value.trim().toLowerCase() === q.answer.trim().toLowerCase();

  return (
    <Box mb='4'>
      {q.hint && (
        <Text fontSize='xs' color='fg.muted' fontStyle='italic' mb='2'>
          Hint: {q.hint}
        </Text>
      )}
      <Box fontSize='sm' color='fg' mb='3' lineHeight='2'>
        <MathText as='span' fontSize='sm'>{q.before} </MathText>
        <Input
          display='inline-block'
          verticalAlign='middle'
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={answered}
          placeholder='type here'
          size='sm'
          w='36'
          textAlign='center'
          borderTop='none'
          borderLeft='none'
          borderRight='none'
          borderRadius='0'
          borderColor={
            answered ? (correct ? 'green.500' : 'red.500') : 'purple.500'
          }
          color={answered ? (correct ? 'green.500' : 'red.500') : 'fg'}
          bg='transparent'
          px='2'
          _focus={{ outline: 'none', borderColor: 'purple.400' }}
          _focusVisible={{ boxShadow: 'none' }}
        />
        <MathText as='span' fontSize='sm'> {q.after}</MathText>
      </Box>
      {answered && !correct && (
        <Text fontSize='sm' color='green.500' mb='2'>
          Correct answer: <strong>{q.answer}</strong>
        </Text>
      )}
      {!answered && (
        <Button
          size='sm'
          variant='outline'
          colorPalette='purple'
          disabled={!value.trim()}
          onClick={() => onAnswer(correct)}
        >
          Check
        </Button>
      )}
    </Box>
  );
}

// ─── Main QuizCard ────────────────────────────────────────────────────────────

export default function QuizCard({ data }: { data: QuizPayload }) {
  const totalQuestions = data.questions.length;
  
  // Calculate total points accurately based on question types — open questions excluded
  const totalPoints = data.questions.reduce((acc, q) => {
    if (q.type === 'open') return acc;
    return q.type === 'table' ? acc + q.rows.length : acc + 1;
  }, 0);

  // Use a safe title string for the storage key
  const safeTitle = data.title ? data.title.replace(/[^a-z0-9]/gi, '-').toLowerCase() : 'default';
  const storageKey = `quiz-progress-${safeTitle}`;

  // Initialize state lazily from localStorage
  const [current, setCurrent]         = useState(() => { const s = localStorage.getItem(`${storageKey}-current`); return s ? parseInt(s, 10) : 0; });
  const [score, setScore] = useState<{ correct: number; wrong: number }>(() => { const s = localStorage.getItem(`${storageKey}-score`); return s ? JSON.parse(s) : { correct: 0, wrong: 0 }; });
  const [finished, setFinished]       = useState(() => { const s = localStorage.getItem(`${storageKey}-finished`); return s ? JSON.parse(s) : false; });
  const [mcqAnswers, setMcqAnswers]   = useState<Record<number, string>>(() => { const s = localStorage.getItem(`${storageKey}-mcq`); return s ? JSON.parse(s) : {}; });
  const [openRevealed, setOpenRevealed] = useState<Record<number, boolean>>(() => { const s = localStorage.getItem(`${storageKey}-open`); return s ? JSON.parse(s) : {}; });
  const [tableSubmitted, setTableSubmitted] = useState<Record<number, boolean>>(() => { const s = localStorage.getItem(`${storageKey}-table`); return s ? JSON.parse(s) : {}; });
  const [fillAnswered, setFillAnswered]     = useState<Record<number, boolean>>(() => { const s = localStorage.getItem(`${storageKey}-fill`); return s ? JSON.parse(s) : {}; });
  const [answers, setAnswers]         = useState<Record<number, any>>(() => { const s = localStorage.getItem(`${storageKey}-answers`); return s ? JSON.parse(s) : {}; });

  // Sync state to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem(`${storageKey}-current`, current.toString());
    localStorage.setItem(`${storageKey}-score`, JSON.stringify(score));
    localStorage.setItem(`${storageKey}-finished`, JSON.stringify(finished));
    localStorage.setItem(`${storageKey}-mcq`, JSON.stringify(mcqAnswers));
    localStorage.setItem(`${storageKey}-open`, JSON.stringify(openRevealed));
    localStorage.setItem(`${storageKey}-table`, JSON.stringify(tableSubmitted));
    localStorage.setItem(`${storageKey}-fill`, JSON.stringify(fillAnswered));
    localStorage.setItem(`${storageKey}-answers`, JSON.stringify(answers));
  }, [current, score, finished, mcqAnswers, openRevealed, tableSubmitted, fillAnswered, answers, storageKey]);

  const q        = data.questions[current];
  const progress = (current / totalQuestions) * 100;
  const pct      = totalPoints > 0 ? Math.round((score.correct / totalPoints) * 100) : 0;

  const isDone =
    (q.type === 'mcq'       && current in mcqAnswers) ||
    (q.type === 'open'      && (openRevealed[current]   ?? false)) ||
    (q.type === 'table'     && (tableSubmitted[current] ?? false)) ||
    (q.type === 'fillblank' && (fillAnswered[current]   ?? false));

  function handleNext() {
    if (current + 1 >= totalQuestions) setFinished(true);
    else setCurrent((c) => c + 1);
  }

  function handleRestart() {
    setCurrent(0);
    setScore({ correct: 0, wrong: 0 });
    setFinished(false);
    setMcqAnswers({});
    setOpenRevealed({});
    setTableSubmitted({});
    setFillAnswered({});
    setAnswers({});
  }

  return (
    <Box
      border='1px solid'
      borderColor='border'
      borderRadius='2xl'
      overflow='hidden'
      width='100%'
      maxW='680px'
      bg='bg.subtle'
    >
      {/* Header */}
      <Box
        bg='bg.muted'
        borderBottom='1px solid'
        borderColor='border'
        px='4'
        py='2.5'
        display='flex'
        alignItems='center'
        justifyContent='space-between'
        gap='3'
      >
        <Text fontSize='sm' fontWeight='600' color='fg' lineClamp={1}>
          {data.title}
        </Text>
        <Box display='flex' alignItems='center' gap='2' flexShrink={0}>
          {!finished && (
            <Text fontSize='xs' color='fg.muted'>
              {current + 1} / {totalQuestions}
            </Text>
          )}
          <Badge colorPalette='red' variant='subtle' display='flex' alignItems='center' gap='1'>
            <XIcon />{score.wrong}
          </Badge>
          <Badge colorPalette='green' variant='subtle' display='flex' alignItems='center' gap='1'>
            <CheckIcon />{score.correct}
          </Badge>
        </Box>
      </Box>

      {/* Progress bar */}
      <Box h='1' bg='bg.muted'>
        <Box
          h='100%'
          bg='purple.500'
          style={{ width: `${finished ? 100 : progress}%` }}
          transition='width 0.4s ease'
        />
      </Box>

      {finished ? (
        /* Results */
        <Box p='8' textAlign='center'>
          <Text fontSize='4xl' mb='3'>{pct >= 70 ? '🎉' : '📚'}</Text>
          <Text fontSize='lg' fontWeight='700' color='fg' mb='1'>
            {pct >= 70 ? 'Great work!' : 'Keep practising!'}
          </Text>
          <Text fontSize='sm' color='fg.muted' mb='6'>
            You scored {score.correct} out of {totalPoints}
          </Text>
          <Box display='flex' justifyContent='center' gap='10' mb='7'>
            <Box textAlign='center'>
              <Text fontSize='3xl' fontWeight='800' color='green.500'>{score.correct}</Text>
              <Text fontSize='xs' color='fg.muted' textTransform='uppercase' letterSpacing='wider'>Correct</Text>
            </Box>
            <Box textAlign='center'>
              <Text fontSize='3xl' fontWeight='800' color='red.500'>{score.wrong}</Text>
              <Text fontSize='xs' color='fg.muted' textTransform='uppercase' letterSpacing='wider'>Wrong</Text>
            </Box>
            <Box textAlign='center'>
              <Text fontSize='3xl' fontWeight='800' color='purple.500'>{pct}%</Text>
              <Text fontSize='xs' color='fg.muted' textTransform='uppercase' letterSpacing='wider'>Score</Text>
            </Box>
          </Box>
          <Button variant='outline' colorPalette='purple' onClick={handleRestart}>
            Try again
          </Button>
        </Box>
      ) : (
        /* Question */
        <Box p='5'>
          <Text
            fontSize='xs'
            fontWeight='700'
            letterSpacing='wider'
            textTransform='uppercase'
            color='purple.500'
            mb='1.5'
          >
            Question {q.number}
          </Text>
          <MathText fontSize='md' fontWeight='600' color='fg' lineHeight='1.55' mb='4'>
            {q.type === 'table'
              ? q.instruction
              : q.type === 'fillblank'
              ? `${q.before} ___ ${q.after}`
              : q.question}
          </MathText>

          {q.type === 'mcq' && (
            <MCQRenderer
              q={q}
              answered={mcqAnswers[current] ?? null}
              onAnswer={(label) => {
                setMcqAnswers((prev) => {
                  // if already answered, do nothing (prevents double-scoring)
                  if (String(current) in prev) return prev;

                  const next = { ...prev, [current]: label };

                  // tolerate generator using either label ("A") or option text as q.correct
                  const optText = q.options.find((o) => o.label === label)?.text;
                  const answerIsCorrect = label === q.correct || optText === q.correct;

                  setScore((s) => ({
                    correct: s.correct + (answerIsCorrect ? 1 : 0),
                    wrong:   s.wrong   + (answerIsCorrect ? 0 : 1),
                  }));

                  return next;
                });
              }}
            />
          )}
          {q.type === 'open' && (
            <OpenRenderer
              q={q}
              revealed={openRevealed[current] ?? false}
              value={answers[current] || ''}
              onChange={(val) => setAnswers(p => ({ ...p, [current]: val }))}
              onReveal={() => {
                setOpenRevealed((p) => ({ ...p, [current]: true }));
                // Open-ended questions are for reflection only — not scored
              }}
            />
          )}
          {q.type === 'table' && (
            <TableRenderer
              q={q}
              submitted={tableSubmitted[current] ?? false}
              inputs={answers[current] || {}}
              setInputs={(val) => setAnswers(p => ({ ...p, [current]: val }))}
              onSubmit={(submittedAnswers) => {
                setTableSubmitted((p) => ({ ...p, [current]: true }));
                const c = q.rows.filter(
                  (r) => submittedAnswers[r.id]?.trim().toLowerCase() === r.answer.trim().toLowerCase()
                ).length;
                setScore((s) => ({ correct: s.correct + c, wrong: s.wrong + (q.rows.length - c) }));
              }}
            />
          )}
          {q.type === 'fillblank' && (
            <FillBlankRenderer
              q={q}
              answered={fillAnswered[current] ?? false}
              value={answers[current] || ''}
              onChange={(val) => setAnswers(p => ({ ...p, [current]: val }))}
              onAnswer={(isCorrect) => {
                setFillAnswered((p) => ({ ...p, [current]: true }));
                if (isCorrect) setScore((s) => ({ ...s, correct: s.correct + 1 }));
                else setScore((s) => ({ ...s, wrong: s.wrong + 1 }));
              }}
            />
          )}

          {isDone && (
            <Box display='flex' justifyContent='flex-end' mt='2'>
              <Button colorPalette='purple' size='sm' onClick={handleNext}>
                {current + 1 >= totalQuestions ? 'See results' : 'Next'}
                <ChevronRight />
              </Button>
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
}