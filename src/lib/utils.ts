
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const formatSafeDate = (dateStr: string, formatStr: string) => {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return 'N/A';
    const { format, isValid } = require('date-fns');
    if (!isValid(d)) return 'N/A';
    return format(d, formatStr);
  } catch (e) {
    return 'N/A';
  }
};
