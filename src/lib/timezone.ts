/**
 * Timezone utilities for handling AEDT (Australian Eastern Daylight Time)
 */

// AEDT is UTC+11 (during daylight saving time)
// AEST is UTC+10 (during standard time)
// Australia/Sydney automatically handles the transition
const AEDT_TIMEZONE = 'Australia/Sydney';

/**
 * Get current date and time in AEDT timezone
 */
export function nowAEDT(): Date {
  return new Date(new Date().toLocaleString("en-US", { timeZone: AEDT_TIMEZONE }));
}

/**
 * Convert a date to AEDT timezone
 */
export function toAEDT(date: Date): Date {
  return new Date(date.toLocaleString("en-US", { timeZone: AEDT_TIMEZONE }));
}

/**
 * Format a date in AEDT timezone for display
 */
export function formatAEDT(date: Date, options?: Intl.DateTimeFormatOptions): string {
  const defaultOptions: Intl.DateTimeFormatOptions = {
    timeZone: AEDT_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  };
  
  return date.toLocaleString('en-AU', { ...defaultOptions, ...options });
}

/**
 * Parse a time string (HH:MM) and create a Date object for today in AEDT
 */
export function parseTimeAEDT(timeString: string): Date {
  const [hours, minutes] = timeString.split(':').map(Number);
  
  if (isNaN(hours) || isNaN(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    throw new Error('Invalid time format. Use HH:MM format.');
  }
  
  // Create date in AEDT timezone
  const now = nowAEDT();
  const targetDate = new Date(now);
  targetDate.setHours(hours, minutes, 0, 0);
  
  // If the time is in the past today, assume it's for tomorrow
  if (targetDate <= now) {
    targetDate.setDate(targetDate.getDate() + 1);
  }
  
  return targetDate;
}

/**
 * Get timezone offset string for AEDT (e.g., "+11:00" or "+10:00")
 */
export function getAEDTOffset(): string {
  const date = new Date();
  const utcDate = new Date(date.toISOString());
  const aedtDate = new Date(date.toLocaleString("en-US", { timeZone: AEDT_TIMEZONE }));
  
  const offsetMinutes = (aedtDate.getTime() - utcDate.getTime()) / (1000 * 60);
  const offsetHours = Math.floor(Math.abs(offsetMinutes) / 60);
  const offsetMins = Math.abs(offsetMinutes) % 60;
  
  const sign = offsetMinutes >= 0 ? '+' : '-';
  return `${sign}${offsetHours.toString().padStart(2, '0')}:${offsetMins.toString().padStart(2, '0')}`;
}