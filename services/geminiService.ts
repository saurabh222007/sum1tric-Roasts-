import { GoogleGenAI, Type } from "@google/genai";
import { Question } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });
const model = ai.models;

export const checkForFaceInImage = async (mimeType: string, imageBase64: string): Promise<boolean> => {
  try {
    const response = await model.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: imageBase64,
            },
          },
          { text: "Does this image clearly show a human face? Answer with only 'Yes' or 'No'." },
        ],
      },
    });
    
    const text = response.text.trim().toLowerCase();
    return text.includes('yes');
  } catch (error) {
    console.error("Error checking for face:", error);
    return false;
  }
};

export const generateQuizQuestion = async (
    mimeType: string,
    imageBase64: string,
    difficulty: number
): Promise<Question | null> => {
  const difficultyMap = ['very easy', 'easy', 'medium', 'hard', 'very hard', 'expert'];
  const difficultyLevel = difficultyMap[Math.min(difficulty, difficultyMap.length - 1)];

  const prompt = `Analyze the person in this image (their expression, clothing, background, overall vibe). Create a funny, multiple-choice question that makes a humorous observation or assumption about them. This is NOT a general knowledge quiz. The question must be 100% about the person in the photo. For example, "What's this person's secret talent?" with funny options like "A) Competitive napping", "B) Can speak fluent squirrel", etc. Make the options absurd and funny. Designate one fictional option as the correct 'answer'. The difficulty should be ${difficultyLevel}. Return only a single JSON object with "question", four "options", and the correct "answer".`;

  try {
    const response = await model.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: imageBase64,
            },
          },
          { text: prompt },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            answer: { type: Type.STRING },
          },
          required: ['question', 'options', 'answer'],
        },
      },
    });

    const jsonText = response.text.trim();
    return JSON.parse(jsonText) as Question;
  } catch (error) {
    console.error("Error generating question:", error);
    return null;
  }
};


export const generateRoastCaption = async (mimeType: string, imageBase64: string, score: number): Promise<string> => {
  const prompt = `Look at the person in this image. They just played a quiz and scored ${score} points before failing. Write a single-sentence, witty, and friendly roast to use as a meme caption. The roast should be funny but not mean-spirited. Be creative and make it punchy.`;

  try {
    const response = await model.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: imageBase64,
            },
          },
          { text: prompt },
        ],
      },
    });
    
    return response.text.trim();
  } catch (error) {
    console.error("Error generating roast caption:", error);
    return "Looks like my roast generator is toast. You're safe... for now.";
  }
};