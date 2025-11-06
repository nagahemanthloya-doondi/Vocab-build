import React, { useState, useMemo } from 'react';
import { VocabularyWord } from '../types';
import { SpeakerWaveIcon } from './icons/SpeakerWaveIcon';
import { YouglishWidget } from './YouglishWidget';

interface FlashcardsProps {
  words: VocabularyWord[];
  theme: 'light' | 'dark';
}

export const Flashcards: React.FC<FlashcardsProps> = ({ words, theme }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const shuffledWords = useMemo(() => words.sort(() => Math.random() - 0.5), [words]);
  const currentWord = shuffledWords[currentIndex];

  const handleNext = () => {
    setIsFlipped(false);
    setTimeout(() => {
        setCurrentIndex((prevIndex) => (prevIndex + 1) % shuffledWords.length);
    }, 150);
  };
  
  const handlePrev = () => {
    setIsFlipped(false);
    setTimeout(() => {
        setCurrentIndex((prevIndex) => (prevIndex - 1 + shuffledWords.length) % shuffledWords.length);
    }, 150);
  };

  const playAudio = async (base64String: string | undefined) => {
    if (!base64String) return;

    const decode = (base64: string) => {
        const binaryString = atob(base64);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        return bytes;
    }

    const decodeAudioData = async (
        data: Uint8Array,
        ctx: AudioContext,
        sampleRate: number,
        numChannels: number,
    ): Promise<AudioBuffer> => {
        const dataInt16 = new Int16Array(data.buffer);
        const frameCount = dataInt16.length / numChannels;
        const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

        for (let channel = 0; channel < numChannels; channel++) {
            const channelData = buffer.getChannelData(channel);
            for (let i = 0; i < frameCount; i++) {
                channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
            }
        }
        return buffer;
    }
    
    try {
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        const audioBytes = decode(base64String);
        const audioBuffer = await decodeAudioData(audioBytes, audioContext, 24000, 1);
        const source = audioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContext.destination);
        source.start();
    } catch(e) {
        console.error("Error playing audio", e);
    }
  };

  if (!currentWord) {
    return <p className="text-center text-slate-500 dark:text-slate-400">No words to practice.</p>
  }
  
  return (
    <div className="flex flex-col items-center p-4">
      <h3 className="text-2xl font-bold mb-4 text-slate-700 dark:text-slate-300">Flashcards</h3>
      <div className="w-full max-w-lg h-[480px] perspective-1000">
          <div 
              className={`relative w-full h-full transform-style-preserve-3d transition-transform duration-500 ${isFlipped ? 'rotate-y-180' : ''}`}
              onClick={() => setIsFlipped(!isFlipped)}
          >
              {/* Front */}
              <div className="absolute w-full h-full backface-hidden bg-white dark:bg-slate-800 rounded-lg shadow-xl flex flex-col items-center justify-center p-6 border border-slate-300 dark:border-slate-700">
                  {currentWord.image && <img src={`data:image/jpeg;base64,${currentWord.image}`} alt={currentWord.word} className="max-h-32 mb-4 rounded-md"/>}
                  <div className="flex items-center gap-4">
                    <h2 className="text-4xl font-bold text-sky-500 dark:text-sky-400 text-center">{currentWord.word}</h2>
                    {currentWord.audio && (
                        <button 
                            onClick={(e) => { e.stopPropagation(); playAudio(currentWord.audio); }}
                            className="p-1 text-slate-500 dark:text-slate-400 hover:text-sky-500 dark:hover:text-sky-400 transition-colors"
                            aria-label={`Pronounce ${currentWord.word}`}
                        >
                            <SpeakerWaveIcon className="w-8 h-8" />
                        </button>
                    )}
                  </div>
              </div>
              {/* Back */}
              <div className="absolute w-full h-full backface-hidden bg-white dark:bg-slate-800 rounded-lg shadow-xl flex flex-col justify-start p-6 border border-emerald-400 dark:border-emerald-700 rotate-y-180 overflow-y-auto">
                  <p className="text-lg text-slate-700 dark:text-slate-300"><strong className="text-slate-600 dark:text-slate-400">Definition:</strong> {currentWord.definition}</p>
                  <p className="text-lg text-slate-700 dark:text-slate-300 mt-2"><strong className="text-slate-600 dark:text-slate-400">Meaning:</strong> {currentWord.meaning}</p>
                  <p className="text-lg font-mono text-emerald-600 dark:text-emerald-400 mt-4">{currentWord.translation}</p>
                  <YouglishWidget word={currentWord.word} theme={theme} />
              </div>
          </div>
      </div>
      <div className="mt-6 flex items-center justify-between w-full max-w-lg">
        <button onClick={handlePrev} className="px-4 py-2 bg-slate-200 dark:bg-slate-700 rounded-md hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors">Previous</button>
        <span className="text-slate-500 dark:text-slate-400">{currentIndex + 1} / {shuffledWords.length}</span>
        <button onClick={handleNext} className="px-4 py-2 bg-slate-200 dark:bg-slate-700 rounded-md hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors">Next</button>
      </div>
    </div>
  );
};

// Add some CSS for the 3D effect
const style = document.createElement('style');
style.innerHTML = `
  .perspective-1000 { perspective: 1000px; }
  .transform-style-preserve-3d { transform-style: preserve-3d; }
  .rotate-y-180 { transform: rotateY(180deg); }
  .backface-hidden { backface-visibility: hidden; -webkit-backface-visibility: hidden; }
`;
document.head.appendChild(style);