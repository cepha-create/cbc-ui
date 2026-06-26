// ─── QuizTypes.ts ─────────────────────────────────────────────────────────────
// Shared type definitions for all quiz question formats.

export type QuestionType =
  | "mcq"          // Multiple choice – single correct answer
  | "open"         // Open-ended – student writes answer, then reveals model answer
  | "table"        // Table matching (e.g. burn types quiz)
  | "fillblank";   // Fill in the blank

export interface MCQQuestion {
  type: "mcq";
  number: number;
  question: string;
  options: { label: string; text: string }[];   // label = "A","B","C","D"
  correct: string;                               // "A" | "B" ...
  explanation?: string;
}

export interface OpenQuestion {
  type: "open";
  number: number;
  question: string;
  hint?: string;
  modelAnswer: string;
}

export interface TableRow {
  id: string;          // e.g. "1","2","3"
  description: string; // the scenario / clue
  answer: string;      // correct answer label
}

export interface TableQuestion {
  type: "table";
  number: number;
  instruction: string;
  columnHeaders: [string, string];  // ["Description", "Type of burn"]
  rows: TableRow[];
  answerOptions?: string[];         // optional pool of answer choices shown below
}

export interface FillBlankQuestion {
  type: "fillblank";
  number: number;
  before: string;   // text before blank
  after: string;    // text after blank
  answer: string;   // correct word/phrase
  hint?: string;
}

export type AnyQuestion =
  | MCQQuestion
  | OpenQuestion
  | TableQuestion
  | FillBlankQuestion;

export interface QuizPayload {
  title: string;
  subject?: string;
  grade?: string;
  questions: AnyQuestion[];
}