import { GoogleGenAI } from '@google/genai';
import { File } from 'expo-file-system';

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '';

export async function extractReceiptText(imageUri: string): Promise<string> {
  if (!API_KEY || API_KEY === 'YOUR_KEY_HERE') {
    throw new Error('Gemini API key not configured. Set EXPO_PUBLIC_GEMINI_API_KEY in .env');
  }

  const ai = new GoogleGenAI({ apiKey: API_KEY });

  const file = new File(imageUri);
  const base64 = await file.base64();

  const mimeType = imageUri.toLowerCase().endsWith('.png')
    ? 'image/png'
    : 'image/jpeg';

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: [
      {
        role: 'user',
        parts: [
          { inlineData: { mimeType, data: base64 } },
          {
            text: `Extract ALL text from this receipt image exactly as it appears. Return ONLY the raw text, preserving line breaks. Do not add any commentary, formatting, or markdown — just the text from the receipt.`,
          },
        ],
      },
    ],
    config: {
      temperature: 0.1,
      maxOutputTokens: 4096,
    },
  });

  const text = response.text?.trim();

  if (!text) {
    throw new Error('No text found in the image. Please try a clearer photo.');
  }

  return text;
}
