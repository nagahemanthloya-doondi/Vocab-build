import React, { useState, useMemo, useEffect } from 'react';
import { CrosswordData, CrosswordEntry, VocabularyWord } from '../types';

// On-screen keyboard sub-component
const OnScreenKeyboard: React.FC<{ onKeyPress: (key: string) => void }> = ({ onKeyPress }) => {
  const keys = [
    ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
    ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
    ['Z', 'X', 'C', 'V', 'B', 'N', 'M', 'DEL'],
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm p-2 z-20">
      <div className="max-w-4xl mx-auto space-y-1">
        {keys.map((row, rowIndex) => (
          <div key={rowIndex} className="flex justify-center gap-1">
            {row.map((key) => (
              <button
                key={key}
                onClick={() => onKeyPress(key)}
                className={`h-12 flex-1 rounded-md text-lg font-semibold uppercase transition-colors ${
                  key === 'DEL' 
                  ? 'bg-red-300 dark:bg-red-800/80 hover:bg-red-400 dark:hover:bg-red-700' 
                  : 'bg-slate-300 dark:bg-slate-700/80 hover:bg-slate-400 dark:hover:bg-slate-600'
                }`}
              >
                {key === 'DEL' ? '⌫' : key}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

interface ActiveEntryData {
  entry: CrosswordEntry;
  wordData: VocabularyWord;
  number: number;
}

// Clue input view sub-component
const ClueInputView: React.FC<{
  activeEntryData: ActiveEntryData;
  initialAnswer: string[];
  onBack: () => void;
  onSubmit: (entry: CrosswordEntry, answer: string) => void;
}> = ({ activeEntryData, initialAnswer, onBack, onSubmit }) => {
  const { entry, wordData } = activeEntryData;
  const [userInput, setUserInput] = useState<string[]>(initialAnswer);
  const [focusedIndex, setFocusedIndex] = useState(initialAnswer.findIndex(c => c === ''));

  useEffect(() => {
    // Auto-submit when the word is complete
    if (userInput.every(char => char !== '') && userInput.join('').length === entry.answer.length) {
      onSubmit(entry, userInput.join(''));
    }
  }, [userInput, entry, onSubmit]);

  const handleKeyPress = (key: string) => {
    if (key === 'DEL') {
      const newUserInput = [...userInput];
      let newFocusedIndex = focusedIndex;
      if (newUserInput[focusedIndex] === '' && focusedIndex > 0) {
        // If current is empty, move back and delete previous
        newFocusedIndex = focusedIndex - 1;
      }
      if(newUserInput[newFocusedIndex] !== initialAnswer[newFocusedIndex]) {
          newUserInput[newFocusedIndex] = '';
      }
      setUserInput(newUserInput);
      setFocusedIndex(newFocusedIndex);

    } else if (focusedIndex < entry.answer.length) {
      const newUserInput = [...userInput];
      if (newUserInput[focusedIndex] === '') {
        newUserInput[focusedIndex] = key;
        setUserInput(newUserInput);
        // Move to next empty spot
        let nextIndex = focusedIndex + 1;
        while(nextIndex < newUserInput.length && newUserInput[nextIndex] !== ''){
            nextIndex++;
        }
        setFocusedIndex(nextIndex < newUserInput.length ? nextIndex : focusedIndex);
      }
    }
  };
  
  return (
    <div className="fixed inset-0 bg-slate-100 dark:bg-slate-900 z-10 flex flex-col p-4 pb-40">
       <div className="flex-grow flex flex-col justify-center items-center text-center">
            <p className="text-slate-500 dark:text-slate-400 mb-2">Word to find:</p>
            <div className="flex justify-center gap-1 mb-8">
                {entry.answer.split('').map((_, index) => (
                    <div key={index} className={`w-10 h-12 md:w-12 md:h-14 rounded-md flex items-center justify-center text-2xl md:text-3xl font-bold uppercase ${ focusedIndex === index ? 'bg-sky-200 dark:bg-sky-800 border-2 border-sky-500 dark:border-sky-400' : 'bg-slate-200 dark:bg-slate-800'}`}>
                        {userInput[index]}
                    </div>
                ))}
            </div>
            
            <div className="bg-white dark:bg-slate-800 p-4 rounded-lg max-w-2xl">
                <p className="text-lg text-slate-700 dark:text-slate-300">
                    <strong className="text-slate-600 dark:text-slate-400">Definition:</strong> {wordData.definition}
                </p>
                <p className="text-lg text-slate-700 dark:text-slate-300 mt-2">
                    <strong className="text-slate-600 dark:text-slate-400">Meaning:</strong> {wordData.meaning}
                </p>
                 <p className="text-lg font-mono text-emerald-600 dark:text-emerald-400 mt-2">
                    <strong className="text-slate-600 dark:text-slate-400">Translation:</strong> {wordData.translation}
                </p>
            </div>
       </div>

      <button onClick={onBack} className="absolute bottom-40 left-1/2 -translate-x-1/2 px-6 py-2 border border-slate-300 dark:border-slate-600 rounded-md hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors">
        Back to Crossword
      </button>
      <OnScreenKeyboard onKeyPress={handleKeyPress} />
    </div>
  );
};

interface CrosswordProps {
  data: CrosswordData;
  words: VocabularyWord[];
}

export const Crossword: React.FC<CrosswordProps> = ({ data, words }) => {
  const { rows, cols, entries } = data;
  const [gridState, setGridState] = useState<string[][]>(() => Array(rows).fill(null).map(() => Array(cols).fill('')));
  const [isRevealed, setIsRevealed] = useState(false);
  const [view, setView] = useState<'grid' | 'clue'>('grid');
  const [activeEntryData, setActiveEntryData] = useState<ActiveEntryData | null>(null);
  const [cluePage, setCluePage] = useState(0);

  const wordMap = useMemo(() => new Map(words.map(w => [w.word.toUpperCase(), w])), [words]);

  const { gridLayout, numberedEntries } = useMemo(() => {
    const layout: (number | null)[][] = Array(rows).fill(null).map(() => Array(cols).fill(null));
    let clueNumber = 1;
    const sortedEntries = [...entries].sort((a, b) => a.row - b.row || a.col - b.col);
    const placedCoords = new Set<string>();
    
    const finalEntries: (CrosswordEntry & {number: number})[] = [];

    sortedEntries.forEach(entry => {
      const { row, col } = entry;
      const coord = `${row},${col}`;
      if (!placedCoords.has(coord)) {
        layout[row][col] = clueNumber;
        finalEntries.push({ ...entry, number: clueNumber });
        placedCoords.add(coord);
        clueNumber++;
      } else {
        // find the number for this coordinate
        const existingEntry = finalEntries.find(e => e.row === row && e.col === col);
        finalEntries.push({ ...entry, number: existingEntry!.number });
      }
    });

    return { gridLayout: layout, numberedEntries: finalEntries.sort((a,b) => a.number - b.number) };
  }, [rows, cols, entries]);

  const solutionGrid = useMemo(() => {
    const grid: (string | null)[][] = Array(rows).fill(null).map(() => Array(cols).fill(null));
    entries.forEach(({ answer, direction, row, col }) => {
      for (let i = 0; i < answer.length; i++) {
        if (direction === 'across') grid[row][col + i] = answer[i].toUpperCase();
        else grid[row + i][col] = answer[i].toUpperCase();
      }
    });
    return grid;
  }, [rows, cols, entries]);
  
  const handleClueSelect = (entry: CrosswordEntry & { number: number }) => {
    const wordData = wordMap.get(entry.answer.toUpperCase());
    if (!wordData) return;
    
    const initialAnswer: string[] = Array(entry.answer.length).fill('');
    for(let i = 0; i < entry.answer.length; i++) {
        if(entry.direction === 'across') {
            initialAnswer[i] = gridState[entry.row][entry.col + i];
        } else {
            initialAnswer[i] = gridState[entry.row + i][entry.col];
        }
    }

    setActiveEntryData({ entry, wordData, number: entry.number });
    setView('clue');
  };
  
  const handleClueSubmit = (entry: CrosswordEntry, answer: string) => {
    const newGrid = gridState.map(row => [...row]);
    for (let i = 0; i < answer.length; i++) {
        if(entry.direction === 'across') {
            newGrid[entry.row][entry.col + i] = answer[i].toUpperCase();
        } else {
            newGrid[entry.row + i][entry.col] = answer[i].toUpperCase();
        }
    }
    setGridState(newGrid);
    setView('grid');
    setActiveEntryData(null);
  }

  if (view === 'clue' && activeEntryData) {
     const initialAnswer: string[] = Array(activeEntryData.entry.answer.length).fill('');
     for(let i = 0; i < activeEntryData.entry.answer.length; i++) {
         if(activeEntryData.entry.direction === 'across') {
             initialAnswer[i] = gridState[activeEntryData.entry.row][activeEntryData.entry.col + i];
         } else {
             initialAnswer[i] = gridState[activeEntryData.entry.row + i][activeEntryData.entry.col];
         }
     }
    return <ClueInputView activeEntryData={activeEntryData} initialAnswer={initialAnswer} onBack={() => setView('grid')} onSubmit={handleClueSubmit} />
  }

  const CLUES_PER_PAGE = 6;
  const cluePages = Math.ceil(numberedEntries.length / CLUES_PER_PAGE);
  const currentClues = numberedEntries.slice(cluePage * CLUES_PER_PAGE, (cluePage + 1) * CLUES_PER_PAGE);

  return (
    <div className="p-4 flex flex-col items-center gap-8">
      <div className="flex-shrink-0">
        <h3 className="text-2xl font-bold mb-4 text-center text-slate-700 dark:text-slate-300">Crossword</h3>
        <div className="bg-white dark:bg-slate-800 p-2 rounded-md inline-block shadow-lg">
          <div className="grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
            {Array.from({ length: rows }).map((_, r) =>
              Array.from({ length: cols }).map((_, c) => {
                const isCell = solutionGrid[r][c] !== null;
                const clueNumber = gridLayout[r][c];
                
                if (!isCell) return <div key={`${r}-${c}`} className="w-8 h-8 md:w-10 md:h-10 bg-slate-200 dark:bg-slate-900" />;
                
                const value = isRevealed ? solutionGrid[r][c] : gridState[r][c];
                
                return (
                  <div key={`${r}-${c}`} className="relative w-8 h-8 md:w-10 md:h-10 border border-slate-400 dark:border-slate-600 bg-slate-100 dark:bg-slate-700">
                    {clueNumber && <span className="absolute top-0 left-0.5 text-xs text-sky-600 dark:text-sky-400 font-semibold">{clueNumber}</span>}
                     <div className="w-full h-full bg-transparent text-center text-lg md:text-xl font-bold uppercase flex items-center justify-center text-slate-900 dark:text-white">
                        {value}
                     </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
        <div className="mt-4 flex justify-center gap-4">
            <button onClick={() => setIsRevealed(!isRevealed)} className="px-4 py-2 bg-sky-600 text-white rounded-md hover:bg-sky-700 transition-colors">
                {isRevealed ? 'Hide Answers' : 'Show Answers'}
            </button>
             <button onClick={() => setGridState(Array(rows).fill(null).map(() => Array(cols).fill('')))} className="px-4 py-2 bg-slate-200 dark:bg-slate-700 rounded-md hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors">
                Clear
            </button>
        </div>
      </div>
      <div className="w-full max-w-2xl">
        <div className="flex justify-center items-center gap-2 mb-4">
            {Array.from({length: cluePages}).map((_, i) => (
                <button key={i} onClick={() => setCluePage(i)} className={`px-4 py-1 rounded-md text-sm ${cluePage === i ? 'bg-sky-600 text-white' : 'bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-300'}`}>
                    {i*CLUES_PER_PAGE + 1} - {(i+1)*CLUES_PER_PAGE}
                </button>
            ))}
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-lg">
            <ul className="space-y-2 text-sm">
                {currentClues.map((entry) => (
                    <li key={`${entry.number}-${entry.direction}`} onDoubleClick={() => handleClueSelect(entry)} className="p-2 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer">
                        <strong className="text-slate-500 dark:text-slate-400 mr-2">{entry.number}.</strong> 
                        <span className="text-slate-700 dark:text-slate-300">{entry.clue} ({entry.direction})</span>
                    </li>
                ))}
            </ul>
        </div>
      </div>
    </div>
  );
};