import React, { useState } from 'react';
import { MCQ } from '../types';

interface MCQProps {
  questions: MCQ[];
}

export const MCQComponent: React.FC<MCQProps> = ({ questions }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);

  const currentQuestion = questions[currentIndex];
  const isCorrect = selectedOption === currentQuestion?.answer;

  const handleOptionSelect = (option: string) => {
    if (showResult) return;
    setSelectedOption(option);
  };
  
  const handleNext = () => {
    if (isCorrect) {
      setScore(s => s + 1);
    }
    setShowResult(false);
    setSelectedOption(null);
    setCurrentIndex(i => i + 1);
  };

  const checkAnswer = () => {
      if(!selectedOption) return;
      setShowResult(true);
  }

  if (currentIndex >= questions.length) {
    return (
      <div className="text-center p-4">
        <h3 className="text-2xl font-bold text-slate-700 dark:text-slate-300">Quiz Complete!</h3>
        <p className="text-xl mt-4 text-sky-500 dark:text-sky-400">Your Score: {score} / {questions.length}</p>
        <button onClick={() => { setCurrentIndex(0); setScore(0); setSelectedOption(null); setShowResult(false); }} className="mt-6 px-6 py-2 bg-sky-600 rounded-md hover:bg-sky-700 transition-colors text-white">
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto p-4">
      <h3 className="text-2xl font-bold mb-2 text-center text-slate-700 dark:text-slate-300">Multiple Choice Quiz</h3>
      <div className="text-right text-slate-500 dark:text-slate-400 mb-4">Question {currentIndex + 1} of {questions.length}</div>
      <div className="bg-white dark:bg-slate-800 p-6 rounded-lg shadow-lg">
        <p className="text-lg font-semibold text-slate-600 dark:text-slate-400 mb-4">What is the definition of:</p>
        <h4 className="text-3xl font-bold text-sky-500 dark:text-sky-400 mb-6">{currentQuestion.question}</h4>
        <div className="space-y-3">
          {currentQuestion.options.map((option, index) => {
            let buttonClass = "w-full text-left p-4 rounded-md transition-colors border-2 border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900/50 hover:bg-slate-200 dark:hover:bg-slate-700";
            if(showResult) {
                if(option === currentQuestion.answer) {
                    buttonClass += " bg-emerald-100 dark:bg-emerald-800 border-emerald-500 dark:border-emerald-600 text-emerald-900 dark:text-emerald-100";
                } else if(option === selectedOption) {
                    buttonClass += " bg-red-100 dark:bg-red-800 border-red-500 dark:border-red-600 text-red-900 dark:text-red-100";
                }
            } else if (option === selectedOption) {
                buttonClass += " bg-sky-100 dark:bg-sky-800 border-sky-500 dark:border-sky-600";
            }
            return (
                <button
                key={index}
                onClick={() => handleOptionSelect(option)}
                className={buttonClass}
                disabled={showResult}
                >
                {option}
                </button>
            );
          })}
        </div>
        <div className="mt-6 flex justify-end">
            {showResult ? (
                 <button onClick={handleNext} className="px-6 py-2 bg-sky-600 rounded-md hover:bg-sky-700 transition-colors text-white">
                    Next
                </button>
            ) : (
                <button onClick={checkAnswer} disabled={!selectedOption} className="px-6 py-2 bg-emerald-600 rounded-md hover:bg-emerald-700 transition-colors text-white disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed">
                    Check
                </button>
            )}
        </div>
      </div>
    </div>
  );
};