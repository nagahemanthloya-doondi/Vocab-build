import React, { useState, useCallback, useRef, useEffect } from 'react';
import { VocabularyWord } from '../types';
import { analyzeVocabulary, fileToBase64, generateSpeech } from '../services/geminiService';
import { SparklesIcon } from './icons/SparklesIcon';
import { YouglishWidget } from './YouglishWidget';

interface VocabularyFormProps {
  onAddWord: (word: VocabularyWord) => void;
  setView: (view: 'list') => void;
  theme: 'light' | 'dark';
}

const LANGUAGES = ["Spanish", "French", "German", "Japanese", "Mandarin", "Italian", "Korean", "Russian", "Hindi", "Telugu"];

export const VocabularyForm: React.FC<VocabularyFormProps> = ({ onAddWord, setView, theme }) => {
  const [word, setWord] = useState('');
  const [definition, setDefinition] = useState('');
  const [meaning, setMeaning] = useState('');
  const [translation, setTranslation] = useState('');
  const [language, setLanguage] = useState(() => {
    return localStorage.getItem('vocabLanguage') || 'Spanish';
  });
  const [image, setImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    localStorage.setItem('vocabLanguage', language);
  }, [language]);

  const handleAnalyze = async () => {
    if (!word && !image) {
      alert("Please provide a word or an image to analyze.");
      return;
    }
    setIsLoading(true);
    try {
      const result = await analyzeVocabulary(word, image, language);
      setDefinition(result.definition);
      setMeaning(result.meaning);
      setTranslation(result.translation);
    } catch (error) {
      console.error("Error analyzing vocabulary:", error);
      alert("Failed to analyze. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!word || !definition || !meaning || !translation) {
      alert("Please fill out all fields.");
      return;
    }
    setIsSaving(true);
    try {
      const audioBase64 = await generateSpeech(word);
      const newWord: VocabularyWord = {
        id: Date.now().toString(),
        word,
        definition,
        meaning,
        translation,
        image: image || undefined,
        audio: audioBase64,
      };
      onAddWord(newWord);
      setView('list');
    } catch (error) {
      console.error("Error generating speech or saving word:", error);
      alert("Failed to generate audio for the word. Saving without pronunciation.");
      const newWord: VocabularyWord = {
        id: Date.now().toString(),
        word,
        definition,
        meaning,
        translation,
        image: image || undefined,
      };
      onAddWord(newWord);
      setView('list');
    } finally {
      setIsSaving(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const base64 = await fileToBase64(file);
      setImage(base64);
    }
  };
  
  const handlePaste = useCallback(async (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        if (file) {
          const base64 = await fileToBase64(file);
          setImage(base64);
        }
        break;
      }
    }
  }, []);

  return (
    <div className="max-w-2xl mx-auto p-4 sm:p-6" onPaste={handlePaste}>
      <h2 className="text-3xl font-bold text-center mb-6 bg-clip-text text-transparent bg-gradient-to-r from-sky-400 to-emerald-400">Add a New Word</h2>
      <form onSubmit={handleSubmit} className="space-y-6">
        
        <div 
            className="w-full h-48 border-2 border-dashed border-slate-400 dark:border-slate-600 rounded-lg flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 cursor-pointer hover:border-sky-500 hover:text-sky-500 dark:hover:text-sky-400 transition-colors"
            onClick={() => fileInputRef.current?.click()}
        >
            {image ? (
                <img src={`data:image/jpeg;base64,${image}`} alt="Preview" className="w-full h-full object-contain rounded-lg p-1" />
            ) : (
                <>
                  <p>Click to upload image</p>
                  <p className="text-sm">or paste an image here</p>
                </>
            )}
        </div>
        <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
            accept="image/*"
        />

        <div>
          <label htmlFor="word" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Word</label>
          <input type="text" id="word" value={word} onChange={(e) => setWord(e.target.value)} className="mt-1 block w-full bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-sky-500 focus:border-sky-500" />
        </div>
        
        <div>
          <label htmlFor="language" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Translate to</label>
          <select id="language" value={language} onChange={(e) => setLanguage(e.target.value)} className="mt-1 block w-full bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-sky-500 focus:border-sky-500">
            {LANGUAGES.map(lang => <option key={lang} value={lang}>{lang}</option>)}
          </select>
        </div>

        <button type="button" onClick={handleAnalyze} disabled={isLoading} className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-sky-600 hover:bg-sky-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-sky-500 disabled:bg-sky-400 dark:disabled:bg-sky-800 disabled:cursor-not-allowed">
          {isLoading ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              Analyzing...
            </>
          ) : (
            <>
              <SparklesIcon className="h-5 w-5"/>
              Analyze with Gemini AI
            </>
          )}
        </button>
        
        {word && <YouglishWidget word={word} theme={theme} />}

        <div className="border-t border-slate-300 dark:border-slate-700 my-6"></div>

        <div>
          <label htmlFor="definition" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Definition</label>
          <textarea id="definition" value={definition} onChange={(e) => setDefinition(e.target.value)} rows={3} className="mt-1 block w-full bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-sky-500 focus:border-sky-500" />
        </div>

        <div>
          <label htmlFor="meaning" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Meaning</label>
          <textarea id="meaning" value={meaning} onChange={(e) => setMeaning(e.target.value)} rows={3} className="mt-1 block w-full bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-sky-500 focus:border-sky-500" />
        </div>
        
        <div>
          <label htmlFor="translation" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Translation</label>
          <input id="translation" type="text" value={translation} onChange={(e) => setTranslation(e.target.value)} className="mt-1 block w-full bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-sky-500 focus:border-sky-500" />
        </div>

        <div className="flex justify-end gap-4">
            <button type="button" onClick={() => setView('list')} className="px-4 py-2 border border-slate-400 dark:border-slate-600 text-sm font-medium rounded-md shadow-sm text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-100 dark:focus:ring-offset-slate-900 focus:ring-slate-500">
                Cancel
            </button>
            <button type="submit" disabled={isSaving} className="px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-100 dark:focus:ring-offset-slate-900 focus:ring-emerald-500 disabled:bg-emerald-400 dark:disabled:bg-emerald-800 disabled:cursor-not-allowed flex items-center justify-center gap-2 w-40">
                {isSaving ? (
                    <>
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                        Saving...
                    </>
                ) : (
                    'Save to Dictionary'
                )}
            </button>
        </div>
      </form>
    </div>
  );
};