import { Transaction } from '../types/receipt';

export const transactions: Transaction[] = [
  {
    id: 'txn-1',
    merchant: 'Pai Northern Thai Kitchen',
    amount: 86.42,
    date: '2026-02-23',
    category: 'Restaurants',
    icon: '🍜',
  },
  {
    id: 'txn-2',
    merchant: 'Uber Eats',
    amount: 34.18,
    date: '2026-02-22',
    category: 'Food Delivery',
    icon: '🚗',
  },
  {
    id: 'txn-3',
    merchant: 'Loblaws',
    amount: 127.63,
    date: '2026-02-21',
    category: 'Groceries',
    icon: '🛒',
  },
  {
    id: 'txn-4',
    merchant: 'Bar Raval',
    amount: 62.00,
    date: '2026-02-20',
    category: 'Bars & Pubs',
    icon: '🍷',
  },
  {
    id: 'txn-5',
    merchant: 'Tim Hortons',
    amount: 6.85,
    date: '2026-02-20',
    category: 'Coffee Shops',
    icon: '☕',
  },
  {
    id: 'txn-6',
    merchant: 'MLSE - Scotiabank Arena',
    amount: 214.00,
    date: '2026-02-19',
    category: 'Entertainment',
    icon: '🏒',
  },
  {
    id: 'txn-7',
    merchant: 'Montecito Restaurant',
    amount: 153.27,
    date: '2026-02-18',
    category: 'Restaurants',
    icon: '🍽️',
  },
  {
    id: 'txn-8',
    merchant: 'Shell Gas Station',
    amount: 58.41,
    date: '2026-02-17',
    category: 'Gas',
    icon: '⛽',
  },
  {
    id: 'txn-9',
    merchant: 'Amazon.ca',
    amount: 43.99,
    date: '2026-02-17',
    category: 'Shopping',
    icon: '📦',
  },
  {
    id: 'txn-10',
    merchant: 'Kinka Izakaya',
    amount: 97.80,
    date: '2026-02-16',
    category: 'Restaurants',
    icon: '🍣',
  },
];

export function formatTransactionDate(dateStr: string): string {
  const date = new Date(dateStr + 'T12:00:00');
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const txDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((today.getTime() - txDate.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) {
    return date.toLocaleDateString('en-US', { weekday: 'long' });
  }
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
