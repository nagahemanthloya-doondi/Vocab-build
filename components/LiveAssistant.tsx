import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, LiveSession, LiveServerMessage, Modality, Blob } from "@google/genai";
import { VocabularyWord } from '../types';
import { MicrophoneIcon } from './icons/MicrophoneIcon';
import { StopCircleIcon } from './icons/StopCircleIcon';

interface LiveAssistantProps {
    words: VocabularyWord[];
}

type TranscriptItem = {
    id: number;
    speaker: 'user' | 'model';
    text: string;
};

type Status = 'inactive' | 'connecting' | 'listening' | 'processing' | 'speaking' | 'error';

// Audio helper functions
const decode = (base64: string): Uint8Array => {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
};

const encode = (bytes: Uint8Array): string => {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
};

const decodeAudioData = async (data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number): Promise<AudioBuffer> => {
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
};

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const LiveAssistant: React.FC<LiveAssistantProps> = ({ words }) => {
    const [status, setStatus] = useState<Status>('inactive');
    const [transcript, setTranscript] = useState<TranscriptItem[]>([]);
    
    const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
    const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
    const nextStartTimeRef = useRef(0);

    const cleanup = () => {
        scriptProcessorRef.current?.disconnect();
        mediaStreamSourceRef.current?.disconnect();
        inputAudioContextRef.current?.close().catch(console.error);
        mediaStreamRef.current?.getTracks().forEach(track => track.stop());
        
        sessionPromiseRef.current?.then(session => session.close()).catch(console.error);

        scriptProcessorRef.current = null;
        mediaStreamSourceRef.current = null;
        inputAudioContextRef.current = null;
        mediaStreamRef.current = null;
        sessionPromiseRef.current = null;
    };

    useEffect(() => {
        return () => cleanup(); // Cleanup on component unmount
    }, []);

    const toggleSession = async () => {
        if (status !== 'inactive' && status !== 'error') {
            setStatus('inactive');
            cleanup();
            return;
        }

        try {
            setStatus('connecting');
            setTranscript([]); // Clear transcript for new session
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaStreamRef.current = stream;

            const wordList = words.map(w => w.word).join(', ');
            const systemInstruction = `You are a friendly vocabulary tutor. Speak in a clear, encouraging, and simple manner. Your goal is to help the user practice and understand words in real-life contexts. The user's vocabulary list is: ${wordList || 'none'}.`;

            const sessionPromise = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-09-2025',
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
                    systemInstruction,
                    inputAudioTranscription: {},
                    outputAudioTranscription: {},
                },
                callbacks: {
                    onopen: () => {
                      setStatus('listening');
                      const inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
                      inputAudioContextRef.current = inputAudioContext;

                      const source = inputAudioContext.createMediaStreamSource(stream);
                      mediaStreamSourceRef.current = source;
                      
                      const scriptProcessor = inputAudioContext.createScriptProcessor(4096, 1, 1);
                      scriptProcessorRef.current = scriptProcessor;

                      scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
                        const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                        const l = inputData.length;
                        const int16 = new Int16Array(l);
                        for (let i = 0; i < l; i++) {
                            int16[i] = inputData[i] * 32768;
                        }
                        const pcmBlob: Blob = {
                            data: encode(new Uint8Array(int16.buffer)),
                            mimeType: 'audio/pcm;rate=16000',
                        };
                        sessionPromise.then((session) => {
                          session.sendRealtimeInput({ media: pcmBlob });
                        });
                      };
                      source.connect(scriptProcessor);
                      // Fix: Corrected typo from 'processor' to 'scriptProcessor'.
                      scriptProcessor.connect(inputAudioContext.destination);
                    },
                    onmessage: (message: LiveServerMessage) => handleMessage(message),
                    onerror: (e: ErrorEvent) => {
                        console.error("Live API Error:", e);
                        setStatus('error');
                        cleanup();
                    },
                    onclose: (e: CloseEvent) => {
                        setStatus(currentStatus => currentStatus === 'error' ? 'error' : 'inactive');
                        cleanup();
                    },
                },
            });
            sessionPromiseRef.current = sessionPromise;

        } catch (error) {
            console.error("Failed to start session:", error);
            setStatus('error');
            cleanup();
        }
    };
    
    const handleMessage = (message: LiveServerMessage) => {
        if (message.serverContent?.inputTranscription) {
            const text = message.serverContent.inputTranscription.text;
            setTranscript(prev => {
                const last = prev[prev.length - 1];
                if (last && last.speaker === 'user') {
                    return [...prev.slice(0, -1), { ...last, text: last.text + text }];
                }
                return [...prev, { id: Date.now(), speaker: 'user', text }];
            });
        }
        if (message.serverContent?.outputTranscription) {
            setStatus('speaking');
            const text = message.serverContent.outputTranscription.text;
            setTranscript(prev => {
                const last = prev[prev.length - 1];
                if (last && last.speaker === 'model') {
                    return [...prev.slice(0, -1), { ...last, text: last.text + text }];
                }
                return [...prev, { id: Date.now(), speaker: 'model', text }];
            });
        }
        
        const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
        if (audioData) {
            playAudio(audioData);
        }

        if (message.serverContent?.turnComplete) {
            setStatus('listening');
        }
    };
    
    const playAudio = async (base64: string) => {
        try {
            if (!outputAudioContextRef.current || outputAudioContextRef.current.state === 'closed') {
                outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
                nextStartTimeRef.current = 0;
            }
            const outputAudioContext = outputAudioContextRef.current;
            nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputAudioContext.currentTime);
            const audioBuffer = await decodeAudioData(decode(base64), outputAudioContext, 24000, 1);
            const source = outputAudioContext.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(outputAudioContext.destination);
            source.start(nextStartTimeRef.current);
            nextStartTimeRef.current += audioBuffer.duration;
        } catch (e) {
            console.error("Error playing audio", e);
        }
    };

    const StatusIndicator: React.FC<{ status: Status }> = ({ status }) => {
        const statusMap: Record<Status, { text: string; color: string }> = {
            inactive: { text: "Tap to start conversation", color: "bg-slate-500" },
            connecting: { text: "Connecting...", color: "bg-yellow-500 animate-pulse" },
            listening: { text: "Listening...", color: "bg-green-500" },
            processing: { text: "Thinking...", color: "bg-sky-500 animate-pulse" },
            speaking: { text: "AI is speaking...", color: "bg-violet-500" },
            error: { text: "Error. Tap to retry.", color: "bg-red-500" },
        };
        const { text, color } = statusMap[status];
        return (
            <div className="flex items-center justify-center gap-2 mb-4">
                <div className={`w-3 h-3 rounded-full ${color}`}></div>
                <p className="text-slate-700 dark:text-slate-300">{text}</p>
            </div>
        );
    };

    return (
        <div className="max-w-3xl mx-auto flex flex-col items-center">
            <div className="w-full h-80 bg-white dark:bg-slate-800 rounded-lg p-4 mb-4 overflow-y-auto border border-slate-200 dark:border-slate-700">
                {transcript.length === 0 && (
                    <div className="flex items-center justify-center h-full text-slate-400 dark:text-slate-500">
                        The conversation transcript will appear here.
                    </div>
                )}
                {transcript.map(item => (
                    <div key={item.id} className={`mb-2 ${item.speaker === 'user' ? 'text-right' : 'text-left'}`}>
                        <span className={`inline-block p-2 rounded-lg ${item.speaker === 'user' ? 'bg-emerald-200 text-emerald-900 dark:bg-emerald-800 dark:text-emerald-100' : 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-200'}`}>
                            {item.text}
                        </span>
                    </div>
                ))}
            </div>
            <StatusIndicator status={status} />
            <button
                onClick={toggleSession}
                className={`w-20 h-20 rounded-full flex items-center justify-center text-white transition-all duration-300 ${
                    status !== 'inactive' && status !== 'error' ? 'bg-red-600 hover:bg-red-700' : 'bg-sky-600 hover:bg-sky-700'
                }`}
                aria-label={status !== 'inactive' && status !== 'error' ? 'Stop session' : 'Start session'}
            >
                {status !== 'inactive' && status !== 'error' ? <StopCircleIcon className="w-12 h-12" /> : <MicrophoneIcon className="w-10 h-10" />}
            </button>
        </div>
    );
};