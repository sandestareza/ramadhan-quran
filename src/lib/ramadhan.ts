import { addDays, differenceInCalendarDays, format, startOfDay } from 'date-fns';

export const RAMADHAN_YEAR = 2027;
export const RAMADHAN_HIJRI_YEAR = 1448;
export const RAMADHAN_DURATION_DAYS = 30;
export const DEFAULT_RAMADHAN_START_DATE = '2027-02-08'; // Senin, 8 Feb 2027 (1 Ramadhan 1448 H)
export const RAMADHAN_TRACKER_STORAGE_KEY = `ramadhan-tracker-data-${RAMADHAN_YEAR}`;
export const RAMADHAN_START_DATE_STORAGE_KEY = `ramadhan-start-date-${RAMADHAN_YEAR}`;

/** Parse YYYY-MM-DD as local midnight to avoid UTC timezone shift. */
export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function isValidDateString(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const parsed = parseLocalDate(dateStr);
  return !Number.isNaN(parsed.getTime()) && format(parsed, 'yyyy-MM-dd') === dateStr;
}

export function loadRamadhanStartDate(): string {
  try {
    const raw = localStorage.getItem(RAMADHAN_START_DATE_STORAGE_KEY);
    if (raw && isValidDateString(raw)) return raw;
  } catch {
    // ignore storage errors
  }
  return DEFAULT_RAMADHAN_START_DATE;
}

export function saveRamadhanStartDate(dateStr: string): void {
  try {
    localStorage.setItem(RAMADHAN_START_DATE_STORAGE_KEY, dateStr);
  } catch {
    // ignore storage errors
  }
}

export function clampDateToRamadhan(targetDate: Date, startDateStr: string): string {
  const start = parseLocalDate(startDateStr);
  const end = addDays(start, RAMADHAN_DURATION_DAYS - 1);
  const target = startOfDay(targetDate);
  if (target < start) return format(start, 'yyyy-MM-dd');
  if (target > end) return format(end, 'yyyy-MM-dd');
  return format(target, 'yyyy-MM-dd');
}

export type RamadhanStatus =
  | { phase: 'before'; days: number; hours: number; minutes: number; seconds: number }
  | { phase: 'during'; day: number }
  | { phase: 'after' };

export function getRamadhanStatus(now: Date, startDateStr: string): RamadhanStatus {
  const start = parseLocalDate(startDateStr);
  const endExclusive = addDays(start, RAMADHAN_DURATION_DAYS);

  if (now < start) {
    const totalSeconds = Math.max(0, Math.floor((start.getTime() - now.getTime()) / 1000));
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return { phase: 'before', days, hours, minutes, seconds };
  }

  if (now < endExclusive) {
    const day = differenceInCalendarDays(startOfDay(now), start) + 1;
    return { phase: 'during', day };
  }

  return { phase: 'after' };
}
