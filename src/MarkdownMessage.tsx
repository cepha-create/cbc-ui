import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeRaw from 'rehype-raw';
import { Box, Text, Code, Table } from '@chakra-ui/react';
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

const markdownComponents = {
  code({ className, children, ...props }: any) {
    const isBlock = className?.includes('language-');
    if (isBlock) {
      return (
        <Box as='pre' bg='teal.50' borderRadius='lg' p='3' overflowX='auto' fontSize='xs' mb='0.75em' borderWidth='1px' borderColor='teal.100'>
          <Code as='code' bg='transparent' p='0' fontSize='xs' color='teal.900' {...props}>
            {children}
          </Code>
        </Box>
      );
    }
    return (
      <Code fontSize='0.85em' px='1.5' py='0.5' borderRadius='md' bg='teal.50' color='teal.800' {...props}>
        {children}
      </Code>
    );
  },
  table({ children }: any) {
    return (
      <Box overflowX='auto' mb='0.75em'>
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
};

const cssOverrides = {
  wordBreak: 'break-word',
  overflowWrap: 'break-word',
  lineHeight: '1.75',

  '& p':            { marginBottom: '0.6em', wordBreak: 'break-word', lineHeight: '1.75' },
  '& p:last-child': { marginBottom: 0 },

  '& ul, & ol':     { paddingLeft: '1.4em', marginBottom: '0.6em' },
  '& li':           { marginBottom: '0.35em', lineHeight: '1.7' },

  '& strong':       { fontWeight: 600, color: 'inherit' },
  '& em':           { fontStyle: 'italic', opacity: 0.9 },

  '& h1, & h2, & h3': {
    fontWeight: 600,
    marginTop: '0.9em',
    marginBottom: '0.4em',
    lineHeight: '1.3',
    paddingLeft: '0.6em',
    borderLeftWidth: '3px',
    borderLeftStyle: 'solid',
    borderLeftColor: '#1D9E75',
  },
  '& h1': { fontSize: '1.15em' },
  '& h2': { fontSize: '1.08em' },
  '& h3': { fontSize: '1em' },

  '& blockquote': {
    borderLeftWidth: '3px',
    borderLeftStyle: 'solid',
    borderLeftColor: '#1D9E75',
    paddingLeft: '0.85em',
    paddingTop: '0.2em',
    paddingBottom: '0.2em',
    color: 'fg.muted',
    marginBottom: '0.6em',
    borderRadius: '0 6px 6px 0',
    background: 'rgba(29,158,117,0.06)',
  },

  '& hr': {
    borderColor: 'border',
    marginTop: '0.75em',
    marginBottom: '0.75em',
  },

  '& .katex':         { fontSize: '1.05em' },
  '& .katex-display': { overflowX: 'auto', padding: '0.25em 0' },
};

function MarkdownOnly({ text }: { text: string }) {
  if (!text) return null;
  return (
    <Box fontSize='sm' css={cssOverrides}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex, rehypeRaw]}
        components={markdownComponents}
      >
        {text}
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