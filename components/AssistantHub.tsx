import React, { useState } from 'react';
import { VocabularyWord } from '../types';
import { LiveAssistant } from './LiveAssistant';
import { Chatbot } from './Chatbot';
import { MicrophoneIcon } from './icons/MicrophoneIcon';
import { ChatBubbleIcon } from './icons/ChatBubbleIcon';

interface AssistantHubProps {
  words: VocabularyWord[];
}

type AssistantMode = 'voice' | 'chat';

export const AssistantHub: React.FC<AssistantHubProps> = ({ words }) => {
  const [mode, setMode] = useState<AssistantMode>('chat');

  const TabButton: React.FC<{
    targetMode: AssistantMode;
    label: string;
    icon: React.ReactNode;
  }> = ({ targetMode, label, icon }) => (
    <button
      onClick={() => setMode(targetMode)}
      className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
        mode === targetMode
          ? 'bg-sky-600 text-white'
          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
      }`}
    >
      {icon}
      {label}
    </button>
  );

  return (
    <div className="p-4 sm:p-6">
      <h2 className="text-3xl font-bold text-center mb-6 bg-clip-text text-transparent bg-gradient-to-r from-sky-400 to-emerald-400">AI Assistant</h2>
      <div className="max-w-md mx-auto mb-6 p-1 bg-slate-200 dark:bg-slate-900 rounded-lg flex gap-1">
        <TabButton targetMode="chat" label="Chat Bot" icon={<ChatBubbleIcon className="w-5 h-5" />} />
        <TabButton targetMode="voice" label="Voice Chat" icon={<MicrophoneIcon className="w-5 h-5" />} />
      </div>
      
      <div>
        {mode === 'chat' && <Chatbot words={words} />}
        {mode === 'voice' && <LiveAssistant words={words} />}
      </div>
    </div>
  );
};