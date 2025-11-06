import React, { useState, useEffect } from 'react';
import { VocabularyWord, View } from './types';
import { VocabularyList } from './components/VocabularyList';
import { VocabularyForm } from './components/VocabularyForm';
import { PracticeHub } from './components/PracticeHub';
import { AssistantHub } from './components/AssistantHub';
import { BookOpenIcon } from './components/icons/BookOpenIcon';
import { PlusCircleIcon } from './components/icons/PlusCircleIcon';
import { BrainCircuitIcon } from './components/icons/BrainCircuitIcon';
import { ChatBubbleIcon } from './components/icons/ChatBubbleIcon';
import { SunIcon } from './components/SunIcon';
import { MoonIcon } from './components/MoonIcon';

const App: React.FC = () => {
  const [view, setView] = useState<View>('list');
  const [vocabulary, setVocabulary] = useState<VocabularyWord[]>(() => {
    try {
      const savedWords = localStorage.getItem('vocabulary');
      return savedWords ? JSON.parse(savedWords) : [];
    } catch (error) {
      console.error("Could not parse vocabulary from localStorage", error);
      return [];
    }
  });
   const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
      return savedTheme;
    }
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  });

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('vocabulary', JSON.stringify(vocabulary));
  }, [vocabulary]);

  const toggleTheme = () => {
    setTheme(prevTheme => prevTheme === 'light' ? 'dark' : 'light');
  };

  const addWord = (word: VocabularyWord) => {
    setVocabulary((prev) => [...prev, word]);
  };

  const deleteWord = (id: string) => {
    setVocabulary(prev => prev.filter(word => word.id !== id));
  }

  const renderContent = () => {
    switch (view) {
      case 'add':
        return <VocabularyForm onAddWord={addWord} setView={setView} theme={theme} />;
      case 'practice':
        return <PracticeHub words={vocabulary} theme={theme} />;
      case 'assistant':
        return <AssistantHub words={vocabulary} />;
      case 'list':
      default:
        return <VocabularyList words={vocabulary} onDeleteWord={deleteWord} />;
    }
  };

  const NavButton: React.FC<{
    targetView: View;
    label: string;
    icon: React.ReactNode;
  }> = ({ targetView, label, icon }) => (
    <button
      onClick={() => setView(targetView)}
      className={`flex-1 sm:flex-initial sm:min-w-[7rem] flex flex-col sm:flex-row items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
        view === targetView
          ? 'bg-sky-600 text-white'
          : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
      }`}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-sans">
      <header className="bg-slate-100/80 dark:bg-slate-800/50 backdrop-blur-sm sticky top-0 z-10 shadow-md">
        <nav className="container mx-auto px-4 py-3 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <svg className="w-8 h-8 text-sky-400" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 2L2 7V17L12 22L22 17V7L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path><path d="M2 7L12 12L22 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path><path d="M12 12V22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"></path></svg>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Vocab Builder AI</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex w-full sm:w-auto justify-center items-center p-1 bg-slate-200 dark:bg-slate-900 rounded-lg gap-1">
               <NavButton targetView="list" label="Dictionary" icon={<BookOpenIcon className="w-5 h-5"/>} />
               <NavButton targetView="add" label="Add Word" icon={<PlusCircleIcon className="w-5 h-5"/>} />
               <NavButton targetView="practice" label="Practice" icon={<BrainCircuitIcon className="w-5 h-5"/>} />
               <NavButton targetView="assistant" label="Assistant" icon={<ChatBubbleIcon className="w-5 h-5"/>} />
            </div>
             <button 
              onClick={toggleTheme}
              className="p-2 rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              aria-label="Toggle theme"
            >
              {theme === 'light' ? <MoonIcon className="w-6 h-6" /> : <SunIcon className="w-6 h-6" />}
            </button>
          </div>
        </nav>
      </header>
      <main className="container mx-auto p-4">
        {renderContent()}
      </main>
    </div>
  );
};

export default App;