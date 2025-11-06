import React from 'react';
import { VocabularyWord } from '../types';
import { SpeakerWaveIcon } from './icons/SpeakerWaveIcon';

interface VocabularyListProps {
  words: VocabularyWord[];
  onDeleteWord: (id: string) => void;
}

export const VocabularyList: React.FC<VocabularyListProps> = ({ words, onDeleteWord }) => {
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
        alert("Could not play audio.");
    }
  };

  if (words.length === 0) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-semibold text-slate-500 dark:text-slate-400">Your dictionary is empty.</h2>
        <p className="text-slate-600 dark:text-slate-500 mt-2">Add a new word to get started!</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <h2 className="text-3xl font-bold text-center mb-6 bg-clip-text text-transparent bg-gradient-to-r from-sky-400 to-emerald-400">My Dictionary</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {words.map((word) => (
          <div key={word.id} className="bg-white dark:bg-slate-800 rounded-lg shadow-lg overflow-hidden flex flex-col group relative">
             <button
                onClick={() => onDeleteWord(word.id)}
                className="absolute top-2 right-2 z-10 p-1 bg-white/50 dark:bg-slate-900/50 rounded-full text-slate-500 dark:text-slate-400 hover:bg-red-500 hover:text-white transition-all opacity-0 group-hover:opacity-100"
                aria-label="Delete word"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
             </button>
            {word.image && (
              <div className="h-48 w-full bg-slate-200 dark:bg-slate-700">
                <img src={`data:image/jpeg;base64,${word.image}`} alt={word.word} className="w-full h-full object-cover" />
              </div>
            )}
            <div className="p-4 flex-grow flex flex-col">
              <div className="flex items-start gap-2">
                <h3 className="text-xl font-bold text-sky-500 dark:text-sky-400 break-all">{word.word}</h3>
                {word.audio && (
                  <button 
                    onClick={() => playAudio(word.audio)}
                    className="p-1 text-slate-500 dark:text-slate-400 hover:text-sky-500 dark:hover:text-sky-400 transition-colors flex-shrink-0"
                    aria-label={`Pronounce ${word.word}`}
                  >
                    <SpeakerWaveIcon className="w-6 h-6" />
                  </button>
                )}
              </div>
              <p className="text-sm text-emerald-600 dark:text-emerald-400 font-mono mb-2">{word.translation}</p>
              <p className="text-slate-700 dark:text-slate-300 mt-2 flex-grow"><strong className="text-slate-600 dark:text-slate-400">Definition:</strong> {word.definition}</p>
              <p className="text-slate-700 dark:text-slate-300 mt-2"><strong className="text-slate-600 dark:text-slate-400">Meaning:</strong> {word.meaning}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};