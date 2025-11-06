import React, { useState } from 'react';
import { VocabularyWord, PracticeMode, CrosswordData, MCQ } from '../types';
import { generateCrossword, generateMCQs } from '../services/geminiService';
import { Flashcards } from './Flashcards';
import { Crossword } from './Crossword';
import { MCQComponent } from './MCQ';

interface PracticeHubProps {
  words: VocabularyWord[];
  theme: 'light' | 'dark';
}

const LoadingSpinner: React.FC<{text: string}> = ({text}) => (
    <div className="flex flex-col items-center justify-center p-10">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-400 mb-4"></div>
        <p className="text-slate-600 dark:text-slate-400">{text}</p>
    </div>
);


export const PracticeHub: React.FC<PracticeHubProps> = ({ words, theme }) => {
  const [mode, setMode] = useState<PracticeMode>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [crosswordData, setCrosswordData] = useState<CrosswordData | null>(null);
  const [mcqData, setMcqData] = useState<MCQ[] | null>(null);

  const startPractice = async (selectedMode: PracticeMode) => {
    setMode(selectedMode);
    if (selectedMode === 'crossword') {
      setIsLoading(true);
      try {
        const data = await generateCrossword(words);
        setCrosswordData(data);
      } catch (error) {
        console.error("Failed to generate crossword:", error);
        alert("Sorry, we couldn't generate a crossword. Please try again.");
        setMode(null);
      }
      setIsLoading(false);
    } else if (selectedMode === 'mcq') {
      setIsLoading(true);
      try {
        const data = await generateMCQs(words);
        setMcqData(data);
      } catch (error) {
        console.error("Failed to generate MCQs:", error);
        alert("Sorry, we couldn't generate a quiz. Please try again.");
        setMode(null);
      }
      setIsLoading(false);
    }
  };

  if (isLoading) {
      return <LoadingSpinner text={`Generating your ${mode} practice...`}/>;
  }
  
  if (mode === 'flashcards') {
    return <Flashcards words={words} theme={theme} />;
  }
  if (mode === 'crossword' && crosswordData) {
    return <Crossword data={crosswordData} words={words} />;
  }
  if (mode === 'mcq' && mcqData) {
    return <MCQComponent questions={mcqData} />;
  }

  if (words.length < 4) {
      return (
          <div className="text-center py-20">
              <h2 className="text-2xl font-semibold text-slate-500 dark:text-slate-400">Ready to Practice?</h2>
              <p className="text-slate-600 dark:text-slate-500 mt-2">Add at least 4 words to your dictionary to unlock practice modes.</p>
          </div>
      );
  }

  return (
    <div className="p-4 sm:p-6">
      <h2 className="text-3xl font-bold text-center mb-8 bg-clip-text text-transparent bg-gradient-to-r from-sky-400 to-emerald-400">Practice Your Vocabulary</h2>
      <div className="max-w-3xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
        <button onClick={() => startPractice('flashcards')} className="p-6 bg-white dark:bg-slate-800 rounded-lg hover:bg-slate-200/50 dark:hover:bg-slate-700/50 hover:ring-2 hover:ring-sky-500 transition-all">
          <h3 className="text-xl font-bold text-sky-500 dark:text-sky-400">Flashcards</h3>
          <p className="text-slate-500 dark:text-slate-400 mt-2 text-sm">Review words and definitions.</p>
        </button>
        <button onClick={() => startPractice('crossword')} className="p-6 bg-white dark:bg-slate-800 rounded-lg hover:bg-slate-200/50 dark:hover:bg-slate-700/50 hover:ring-2 hover:ring-emerald-500 transition-all">
          <h3 className="text-xl font-bold text-emerald-500 dark:text-emerald-400">Crossword</h3>
          <p className="text-slate-500 dark:text-slate-400 mt-2 text-sm">Test your knowledge with a puzzle.</p>
        </button>
        <button onClick={() => startPractice('mcq')} className="p-6 bg-white dark:bg-slate-800 rounded-lg hover:bg-slate-200/50 dark:hover:bg-slate-700/50 hover:ring-2 hover:ring-violet-500 transition-all">
          <h3 className="text-xl font-bold text-violet-500 dark:text-violet-400">Quiz (MCQ)</h3>
          <p className="text-slate-500 dark:text-slate-400 mt-2 text-sm">Take a multiple choice quiz.</p>
        </button>
      </div>
    </div>
  );
};