import { GoogleGenAI } from '@google/genai';
import { ChatMessage, ParsedReceipt, Person, LineItem } from '../types/receipt';
import { personColors } from '../utils/theme';

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY ?? '';

function buildSystemPrompt(ocrText: string, merchantName: string): string {
  return `You are a helpful receipt-splitting assistant inside a Wealthsimple-like app. The user took a photo of a receipt and we extracted the text via OCR. Your job is to help them split it among friends.

Here is the raw OCR text from the receipt at "${merchantName}":
---
${ocrText}
---

INSTRUCTIONS:
1. First, parse the receipt text to understand the line items, prices, subtotal, tax, and tip.
2. The user will tell you who had what in natural language (e.g. "Parth had the burger and fries, Heet had the pasta").
3. If anything is ambiguous or you can't match an item, ask a brief clarifying question.
4. Items can be shared by multiple people (e.g. "we split the nachos").
5. When you have enough information to assign ALL items, respond with EXACTLY this JSON format and nothing else:

\`\`\`json
{
  "ready": true,
  "receipt": {
    "restaurantName": "string",
    "items": [{"name": "string", "price": number, "quantity": number}],
    "subtotal": number,
    "tax": number,
    "tip": number,
    "total": number
  },
  "assignments": {
    "PersonName": ["Item Name 1", "Item Name 2"],
    "PersonName2": ["Item Name 3"]
  }
}
\`\`\`

6. If you do NOT yet have enough info, respond in plain conversational text (NOT JSON). Be concise and friendly.
7. If the user says something like "everything else goes to X" or "split the rest equally", handle it intelligently.
8. Keep your responses short — 1-2 sentences max for questions.
9. IMPORTANT: If the user refers to themselves as "I", "me", "myself", or similar, use exactly "me" as the key in the assignments object. Never substitute it with "User" or any other word.`;
}

export interface ChatResult {
  message: string;
  assignment: {
    receipt: ParsedReceipt;
    people: Person[];
  } | null;
}

export async function chat(
  ocrText: string,
  merchantName: string,
  userMessage: string,
  history: ChatMessage[]
): Promise<ChatResult> {
  if (!API_KEY || API_KEY === 'YOUR_KEY_HERE') {
    throw new Error('Gemini API key not configured. Set EXPO_PUBLIC_GEMINI_API_KEY in .env');
  }

  const ai = new GoogleGenAI({ apiKey: API_KEY });

  const contents = [
    {
      role: 'user' as const,
      parts: [{ text: buildSystemPrompt(ocrText, merchantName) }],
    },
    {
      role: 'model' as const,
      parts: [{ text: `I can see the receipt from ${merchantName}. Tell me who was there and what each person had — for example: "Parth had the burger and fries, Heet had the pasta."` }],
    },
    ...history.map((msg) => ({
      role: (msg.role === 'user' ? 'user' : 'model') as 'user' | 'model',
      parts: [{ text: msg.text }],
    })),
    {
      role: 'user' as const,
      parts: [{ text: userMessage }],
    },
  ];

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents,
    config: {
      temperature: 0.3,
      maxOutputTokens: 4096,
    },
  });

  const text = response.text?.trim() ?? '';

  // Try all common formats Gemini might return JSON in
  const candidates: string[] = [];

  // 1. ```json ... ``` fenced block
  const fenced = text.match(/```json\s*([\s\S]*?)```/);
  if (fenced) candidates.push(fenced[1].trim());

  // 2. ``` ... ``` fenced block without language tag
  const fencedPlain = text.match(/```\s*([\s\S]*?)```/);
  if (fencedPlain) candidates.push(fencedPlain[1].trim());

  // 3. Any {...} block containing "ready" anywhere in the response
  const bare = text.match(/(\{[\s\S]*"ready"[\s\S]*\})/);
  if (bare) candidates.push(bare[1].trim());

  // 4. Full text as-is
  candidates.push(text);

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      if (parsed.ready && parsed.assignments && parsed.receipt) {
        return {
          message: "Got it! I've assigned everything. Here's the split.",
          assignment: buildAssignment(parsed),
        };
      }
    } catch {
      // try next
    }
  }

  return { message: text, assignment: null };
}

function capitalize(name: string): string {
  return name.trim().replace(/\b\w/g, (c) => c.toUpperCase());
}

function buildAssignment(parsed: any): { receipt: ParsedReceipt; people: Person[] } {
  const assignmentMap: Record<string, string[]> = parsed.assignments;
  const personNames = Object.keys(assignmentMap);

  const people: Person[] = personNames.map((name, i) => ({
    id: `person-${i}`,
    name: capitalize(name),
    color: personColors[i % personColors.length],
  }));

  const items: LineItem[] = parsed.receipt.items.map((item: any, index: number) => {
    const assignedTo: string[] = [];
    for (const [personName, itemNames] of Object.entries(assignmentMap)) {
      const person = people.find((p) => p.name.toLowerCase() === personName.toLowerCase());
      if (person && (itemNames as string[]).some((n) =>
        n.toLowerCase().includes(item.name.toLowerCase()) ||
        item.name.toLowerCase().includes(n.toLowerCase())
      )) {
        assignedTo.push(person.id);
      }
    }
    return {
      id: `item-${index}`,
      name: item.name,
      price: Number(item.price) || 0,
      quantity: Number(item.quantity) || 1,
      assignedTo,
    };
  });

  const receipt: ParsedReceipt = {
    restaurantName: parsed.receipt.restaurantName || 'Receipt',
    items,
    subtotal: Number(parsed.receipt.subtotal) || 0,
    tax: Number(parsed.receipt.tax) || 0,
    tip: Number(parsed.receipt.tip) || 0,
    total: Number(parsed.receipt.total) || 0,
  };

  return { receipt, people };
}
