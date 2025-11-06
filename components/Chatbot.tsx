import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Chat } from "@google/genai";
import { VocabularyWord } from '../types';
import { generateImageForQuery } from '../services/geminiService';

interface ChatbotProps {
  words: VocabularyWord[];
}

interface Message {
  id: string;
  author: 'user' | 'model';
  text: string;
  image?: string | null;
  imageLoading?: boolean;
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const Chatbot: React.FC<ChatbotProps> = ({ words }) => {
  const [chat, setChat] = useState<Chat | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wordList = words.map(w => w.word).join(', ');
    const systemInstruction = `You are a friendly and helpful vocabulary tutor. Your goal is to help the user understand words and concepts in simple, clear, and encouraging language. The user has a vocabulary list with these words: ${wordList || 'none'}. You can talk about these words or answer general questions. Keep your responses concise and easy to read.`;
    
    const chatSession = ai.chats.create({
      model: 'gemini-2.5-flash',
      config: { systemInstruction },
    });
    setChat(chatSession);
    setMessages([{ id: '0', author: 'model', text: "Hi there! How can I help you with your vocabulary today?" }]);
  }, [words]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || !chat) return;

    const userMessage: Message = { id: Date.now().toString(), author: 'user', text: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    const modelMessageId = (Date.now() + 1).toString();
    const modelMessage: Message = { id: modelMessageId, author: 'model', text: '', imageLoading: true };
    setMessages(prev => [...prev, modelMessage]);

    // Start image generation in parallel
    generateImageForQuery(input).then(imageBase64 => {
      setMessages(prev => prev.map(msg => 
        msg.id === modelMessageId ? { ...msg, image: imageBase64, imageLoading: false } : msg
      ));
    });

    try {
      const result = await chat.sendMessageStream({ message: input });
      for await (const chunk of result) {
        setMessages(prev => prev.map(msg => 
          msg.id === modelMessageId ? { ...msg, text: msg.text + chunk.text } : msg
        ));
      }
    } catch (error) {
      console.error("Chat error:", error);
      setMessages(prev => prev.map(msg => 
        msg.id === modelMessageId ? { ...msg, text: "Sorry, I encountered an error. Please try again." } : msg
      ));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[70vh] max-w-3xl mx-auto bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-slate-200 dark:border-slate-700">
      <div className="flex-1 p-4 overflow-y-auto space-y-4">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex items-end gap-2 ${msg.author === 'user' ? 'justify-end' : ''}`}>
            {msg.author === 'model' && <div className="w-8 h-8 rounded-full bg-sky-500 flex items-center justify-center flex-shrink-0 text-white font-bold text-sm">AI</div>}
            <div className={`max-w-md p-3 rounded-lg ${msg.author === 'user' ? 'bg-emerald-600' : 'bg-slate-200 dark:bg-slate-700'}`}>
              <p className={`whitespace-pre-wrap ${msg.author === 'user' ? 'text-white' : 'text-slate-900 dark:text-white'}`}>{msg.text || (isLoading && msg.id === messages[messages.length-1].id ? '...' : '')}</p>
              {msg.imageLoading && (
                <div className="mt-2 w-48 h-48 bg-slate-300 dark:bg-slate-600 animate-pulse rounded-md"></div>
              )}
              {msg.image && (
                <img src={`data:image/jpeg;base64,${msg.image}`} alt="Generated visual" className="mt-2 rounded-lg max-w-xs" />
              )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      <form onSubmit={handleSubmit} className="p-4 border-t border-slate-200 dark:border-slate-700 flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about a word..."
          className="flex-1 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-sky-500 focus:border-sky-500"
          disabled={isLoading}
        />
        <button type="submit" disabled={isLoading || !input.trim()} className="px-4 py-2 bg-sky-600 text-white font-semibold rounded-md hover:bg-sky-700 disabled:bg-slate-400 dark:disabled:bg-slate-600 disabled:cursor-not-allowed">
          Send
        </button>
      </form>
    </div>
  );
};