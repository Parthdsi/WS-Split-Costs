export interface LineItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  assignedTo: string[];
}

export interface ParsedReceipt {
  restaurantName: string;
  items: LineItem[];
  subtotal: number;
  tax: number;
  tip: number;
  total: number;
}

export interface Person {
  id: string;
  name: string;
  color: string;
}

export interface PersonSummary {
  person: Person;
  items: { name: string; share: number }[];
  itemsSubtotal: number;
  taxShare: number;
  tipShare: number;
  total: number;
}

export interface Transaction {
  id: string;
  merchant: string;
  amount: number;
  date: string;
  category: string;
  icon: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

export interface SplitAssignment {
  people: { name: string; items: string[] }[];
  receipt: ParsedReceipt;
}
