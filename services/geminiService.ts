
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { VocabularyWord, CrosswordData, MCQ } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = (error) => reject(error);
  });
};

export const analyzeVocabulary = async (word: string, imageBase64: string | null, language: string) => {
  const model = 'gemini-2.5-flash';
  const parts: any[] = [];
  
  let textPrompt = `Analyze the following. If an image is provided, prioritize identifying the object in the image. If not, use the word provided.
Word: "${word || 'Not provided'}"
Provide a concise definition, a simple meaning for a language learner, and a translation into ${language}.
`;

  if (imageBase64) {
    parts.push({
      inlineData: {
        mimeType: 'image/jpeg',
        data: imageBase64,
      },
    });
  }
  
  parts.push({ text: textPrompt });
  
  const result = await ai.models.generateContent({
    model,
    contents: { parts },
    config: {
        responseMimeType: "application/json",
        responseSchema: {
            type: Type.OBJECT,
            properties: {
                definition: { type: Type.STRING },
                meaning: { type: Type.STRING },
                translation: { type: Type.STRING },
            },
        },
    }
  });
  
  return JSON.parse(result.text);
};

export const generateSpeech = async (text: string): Promise<string> => {
    const model = 'gemini-2.5-flash-preview-tts';
    const response = await ai.models.generateContent({
        model,
        contents: [{ parts: [{ text }] }],
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: 'Kore' },
                },
            },
        },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
        throw new Error("Failed to generate audio from API.");
    }
    return base64Audio;
};

export const generateMCQs = async (words: VocabularyWord[]): Promise<MCQ[]> => {
    const model = 'gemini-2.5-pro';
    const wordList = words.map(w => ({ word: w.word, definition: w.definition }));

    const prompt = `Create a set of multiple-choice questions for the following vocabulary words: ${JSON.stringify(wordList)}. For each word, create one question where the user has to pick the correct definition. Provide 3 incorrect but plausible options (distractors) and 1 correct option. The question should be the word itself. Shuffle the options. The response should be a JSON array.`;

    const result = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        question: { type: Type.STRING },
                        options: { type: Type.ARRAY, items: { type: Type.STRING } },
                        answer: { type: Type.STRING },
                    },
                },
            },
        }
    });

    return JSON.parse(result.text);
};


export const generateCrossword = async (words: VocabularyWord[]): Promise<CrosswordData> => {
    const model = 'gemini-2.5-pro';
    const wordList = words.map(w => ({ word: w.word, definition: w.definition }));
    
    const prompt = `You are a crossword puzzle generator. Given the following list of words and their definitions, create a compact crossword puzzle. 
    Words: ${JSON.stringify(wordList)}. 
    Respond ONLY with a single JSON object that follows this exact TypeScript interface: 
    interface CrosswordEntry { clue: string; answer: string; direction: 'across' | 'down'; row: number; col: number; } 
    interface CrosswordData { rows: number; cols: number; entries: CrosswordEntry[]; }. 
    The 'row' and 'col' are 0-indexed coordinates for the first letter of the answer. Ensure all entries fit together on the grid without conflicts. The grid should be as small as possible.`;

    const result = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    rows: { type: Type.INTEGER },
                    cols: { type: Type.INTEGER },
                    entries: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                clue: { type: Type.STRING },
                                answer: { type: Type.STRING },
                                direction: { type: Type.STRING },
                                row: { type: Type.INTEGER },
                                col: { type: Type.INTEGER },
                            }
                        }
                    }
                }
            }
        }
    });

    return JSON.parse(result.text);
};

export const generateImageForQuery = async (query: string): Promise<string | null> => {
    try {
        const textModel = 'gemini-2.5-flash';
        const extractionPrompt = `From the following user query, extract the main physical object or subject that could be represented in a picture. Respond with only the name of the object/subject. If no specific object is mentioned, respond with "null". Query: "${query}"`;
        
        const extractionResult = await ai.models.generateContent({
            model: textModel,
            contents: extractionPrompt,
        });
        const subject = extractionResult.text.trim();

        if (subject.toLowerCase() === 'null' || subject.length < 2) {
            return null;
        }

        const imageModel = 'gemini-2.5-flash-image';
        const imagePrompt = `A clear, high-quality photograph of: ${subject}`;
        const imageResult = await ai.models.generateContent({
            model: imageModel,
            contents: { parts: [{ text: imagePrompt }] },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });

        const firstPart = imageResult.candidates?.[0]?.content?.parts?.[0];
        if (firstPart && firstPart.inlineData) {
            return firstPart.inlineData.data;
        }
        return null;
    } catch (error) {
        console.error("Error generating image for query:", error);
        return null;
    }
};