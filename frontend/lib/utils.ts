import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

export function formatDate(dateStr: string | Date): string {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function daysUntil(dateStr: string | Date): number {
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.round(diff / (1000 * 60 * 60 * 24));
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'overdue': return 'text-red-400';
    case 'due_soon': return 'text-yellow-400';
    case 'upcoming': return 'text-green-400';
    default: return 'text-gray-400';
  }
}

export function getStatusLabel(status: string): string {
  switch (status) {
    case 'overdue': return 'Likely Empty';
    case 'due_soon': return 'Running Low';
    case 'upcoming': return 'Running Low Soon';
    default: return 'Track';
  }
}

export function getConfidenceColor(score: number): string {
  if (score >= 85) return 'text-green-400';
  if (score >= 70) return 'text-yellow-400';
  return 'text-orange-400';
}

export function truncate(str: string, maxLen: number): string {
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen) + '…';
}

export const SUGGESTED_PROMPTS = [
  { label: 'Monthly groceries for family', icon: '🛒' },
  { label: 'Guests arriving tonight', icon: '🎉' },
  { label: 'I have a headache and fever', icon: '🤒' },
  { label: 'Planning a road trip', icon: '🚗' },
  { label: 'Restock household essentials', icon: '🏠' },
  { label: 'Baby needs care supplies', icon: '👶' },
  { label: 'My pet needs monthly supplies', icon: '🐾' },
  { label: 'Exam night fuel', icon: '📚' },
];

export const INTENT_ICONS: Record<string, string> = {
  monthly_groceries: '🛒',
  guests_arriving: '🎉',
  cold_fever: '🤒',
  road_trip: '🚗',
  restock_essentials: '🏠',
  baby_care: '👶',
  pet_care: '🐾',
  exam_night: '📚',
  power_outage: '🔦',
  emergency: '🚨',
  custom: '✨',
};
