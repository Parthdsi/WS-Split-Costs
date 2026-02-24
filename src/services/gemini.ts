import { GoogleGenAI } from '@google/genai';
import { File } from 'expo-file-system';
import { ParsedReceipt, LineItem } from '../types/receipt';

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '';

const PROMPT = `Analyze this receipt image and extract the data as JSON. Return ONLY valid JSON with no markdown formatting, no code fences, no explanation.

Required JSON structure:
{
  "restaurantName": "string - name of the restaurant/store",
  "items": [
    {
      "name": "string - item name",
      "price": number - price per unit,
      "quantity": number - quantity (default 1)
    }
  ],
  "subtotal": number,
  "tax": number,
  "tip": number (0 if not present),
  "total": number
}

Rules:
- Extract EVERY line item visible on the receipt
- Prices should be numbers, not strings (e.g. 12.99 not "$12.99")
- If you can't determine the subtotal, sum the items
- If tax is not visible, estimate it as total minus subtotal minus tip
- If tip is not shown, set it to 0
- If total is not visible, sum subtotal + tax + tip
- Return ONLY the JSON object, nothing else`;

export async function parseReceipt(imageUri: string): Promise<ParsedReceipt> {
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
          { text: PROMPT },
        ],
      },
    ],
    config: {
      temperature: 0.1,
      maxOutputTokens: 8192,
      responseMimeType: 'application/json',
    },
  });

  const textContent = response.text;

  if (!textContent) {
    throw new Error('No text response from Gemini');
  }

  let jsonStr = textContent.trim();
  const fenceMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenceMatch) {
    jsonStr = fenceMatch[1].trim();
  } else if (jsonStr.startsWith('```')) {
    jsonStr = jsonStr.replace(/^```(?:json)?\s*/, '').replace(/```\s*$/, '');
  }

  console.log('=== PARSED RECEIPT JSON ===');
  console.log(jsonStr);
  console.log('===========================');

  const parsed = JSON.parse(jsonStr);

  const items: LineItem[] = parsed.items.map((item: any, index: number) => ({
    id: `item-${index}`,
    name: item.name,
    price: Number(item.price) || 0,
    quantity: Number(item.quantity) || 1,
    assignedTo: [],
  }));

  return {
    restaurantName: parsed.restaurantName || 'Receipt',
    items,
    subtotal: Number(parsed.subtotal) || 0,
    tax: Number(parsed.tax) || 0,
    tip: Number(parsed.tip) || 0,
    total: Number(parsed.total) || 0,
  };
}
