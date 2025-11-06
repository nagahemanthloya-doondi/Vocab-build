
export interface VocabularyWord {
  id: string;
  word: string;
  definition: string;
  meaning: string;
  translation: string;
  image?: string; // base64 string
  audio?: string; // base64 string
}

export type View = 'list' | 'add' | 'practice' | 'assistant';
export type PracticeMode = 'flashcards' | 'crossword' | 'mcq' | null;

export interface CrosswordEntry {
  clue: string;
  answer: string;
  direction: 'across' | 'down';
  row: number;
  col: number;
}

export interface CrosswordData {
  rows: number;
  cols: number;
  entries: CrosswordEntry[];
}

export interface MCQ {
  question: string; // The word
  options: string[]; // Array of 4 definitions
  answer: string; // The correct definition
}