import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeRaw from 'rehype-raw';
import { Box, Text, Code, Table, Link, Image, Separator } from '@chakra-ui/react';
import 'katex/dist/katex.min.css';
import QuizCard from './QuizCard';
import type { QuizPayload } from './QuizTypes';

interface Props {
  content: string;
}

function extractQuiz(content: string): {
  before: string;
  quiz: QuizPayload | null;
  after: string;
} {
  const match = content.match(/```quiz_json\s*([\s\S]*?)```/i);
  if (!match || match.index === undefined) return { before: content, quiz: null, after: '' };

  try {
    const quiz = JSON.parse(match[1].trim()) as QuizPayload;
    if (!quiz.title || !Array.isArray(quiz.questions) || quiz.questions.length === 0) {
      return { before: content, quiz: null, after: '' };
    }
    return {
      before: content.slice(0, match.index).trim(),
      quiz,
      after: content.slice(match.index + match[0].length).trim(),
    };
  } catch {
    return { before: content, quiz: null, after: '' };
  }
}

// Converts LaTeX's alternative delimiters ( \[ ... \] and \( ... \) ) into
// the $$ ... $$ / $ ... $ syntax that remark-math actually recognizes.
// Plain square brackets like "[ V = ... ]" are intentionally left alone,
// since bare [...] is also valid markdown link/footnote syntax and blindly
// converting it would break unrelated content.
function normalizeMathDelimiters(text: string): string {
  // Display math: \[ ... \]  ->  $$ ... $$
  text = text.replace(/\\\[([\s\S]*?)\\\]/g, (_, expr) => `$$${expr}$$`);
  // Inline math: \( ... \)  ->  $ ... $ whaterver
  text = text.replace(/\\\(([\s\S]*?)\\\)/g, (_, expr) => `$${expr}$`);
  return text;
}

const markdownComponents = {
  code({ className, children, ...props }: any) {
    const isBlock = className?.includes('language-');
    if (isBlock) {
      return (
        <Box as='pre' bg='bg.muted' borderRadius='md' p='3' overflowX='auto' fontSize='xs' mb='0.5em'>
          <Code as='code' bg='transparent' p='0' fontSize='xs' {...props}>
            {children}
          </Code>
        </Box>
      );
    }
    return (
      <Code fontSize='0.9em' px='1' borderRadius='sm' {...props}>
        {children}
      </Code>
    );
  },
  table({ children }: any) {
    return (
      <Box overflowX='auto' mb='0.5em'>
        <Table.Root size='sm' variant='outline'>{children}</Table.Root>
      </Box>
    );
  },
  thead({ children }: any) { return <Table.Header>{children}</Table.Header>; },
  tbody({ children }: any) { return <Table.Body>{children}</Table.Body>; },
  tr({ children }: any)    { return <Table.Row>{children}</Table.Row>; },
  th({ children }: any)    { return <Table.ColumnHeader fontSize='xs'>{children}</Table.ColumnHeader>; },
  td({ children }: any)    { return <Table.Cell fontSize='xs'>{children}</Table.Cell>; },
  p({ children }: any)     { return <Text lineHeight='1.75' mb='2' wordBreak='break-word'>{children}</Text>; },
  a({ children, href }: any) {
    return (
      <Link href={href} color='teal.500' target='_blank' rel='noopener noreferrer'>
        {children}
      </Link>
    );
  },
  img({ src, alt }: any) {
    return (
      <Image
        src={src}
        alt={alt ?? ''}
        maxW='100%'
        borderRadius='md'
        my='2'
      />
    );
  },
  hr() {
    return <Separator my='3' />;
  },
};

const cssOverrides = {
  wordBreak: 'break-word',
  overflowWrap: 'break-word',
  lineHeight: '1.7',
  '& p':            { marginBottom: '0.5em', wordBreak: 'break-word', lineHeight: '1.75' },
  '& p:last-child': { marginBottom: 0 },
  '& ul, & ol':     { paddingLeft: '1.25em', marginBottom: '0.5em' },
  '& li':           { marginBottom: '0.25em', lineHeight: '1.7' },
  '& strong':       { fontWeight: 600 },
  '& em':           { fontStyle: 'italic' },
  '& h1, & h2, & h3': {
    fontWeight: 600,
    marginTop: '0.7em',
    marginBottom: '0.3em',
    paddingLeft: '0.5em',
    borderLeftWidth: '3px',
    borderLeftStyle: 'solid',
    borderLeftColor: '#1D9E75',
  },
  '& h1':          { fontSize: '1.1em' },
  '& h2':          { fontSize: '1.05em' },
  '& h3':          { fontSize: '1em' },
  '& blockquote':  {
    borderLeftWidth: '3px',
    borderLeftStyle: 'solid',
    borderLeftColor: '#1D9E75',
    paddingLeft: '0.75em',
    paddingTop: '0.15em',
    paddingBottom: '0.15em',
    color: 'fg.muted',
    marginBottom: '0.5em',
    background: 'rgba(29,158,117,0.05)',
    borderRadius: '0 4px 4px 0',
  },
  '& .katex':         { fontSize: '1.05em' },
  '& .katex-display': {
    overflowX: 'auto',
    overflowY: 'hidden',
    padding: '0.25em 0',
    '&::-webkit-scrollbar': { height: '4px' },
    scrollbarWidth: 'thin',
  },
};

function MarkdownOnly({ text }: { text: string }) {
  if (!text) return null;
  const normalized = normalizeMathDelimiters(text);
  return (
    <Box fontSize='sm' css={cssOverrides}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex, rehypeRaw]}
        components={markdownComponents}
      >
        {normalized}
      </ReactMarkdown>
    </Box>
  );
}

export function MarkdownMessage({ content }: Props) {
  const { before, quiz, after } = extractQuiz(content);

  if (!quiz) {
    return <MarkdownOnly text={content} />;
  }

  return (
    <Box display='flex' flexDirection='column' gap='4' width='100%'>
      <MarkdownOnly text={before} />
      <QuizCard data={quiz} />
      <MarkdownOnly text={after} />
    </Box>
  );
}