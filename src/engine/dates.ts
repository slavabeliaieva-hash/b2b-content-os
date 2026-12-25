/**
 * Calendar days are plain `YYYY-MM-DD` strings and all arithmetic is done in UTC,
 * so a post never moves to another day because of a time zone or a clock change.
 */
const parse = (iso: string): Date => new Date(`${iso}T00:00:00Z`);
const format = (d: Date): string => d.toISOString().slice(0, 10);

export const isISODate = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(parse(value).getTime()) && format(parse(value)) === value;

export const todayISO = (now = new Date()): string =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

export const addDays = (iso: string, days: number): string => {
  const d = parse(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return format(d);
};

/** Monday = 0 … Sunday = 6. */
export const weekday = (iso: string): number => (parse(iso).getUTCDay() + 6) % 7;

export const startOfWeek = (iso: string): string => addDays(iso, -weekday(iso));

export const startOfMonth = (iso: string): string => `${iso.slice(0, 7)}-01`;

export const addMonths = (iso: string, months: number): string => {
  const d = parse(startOfMonth(iso));
  d.setUTCMonth(d.getUTCMonth() + months);
  return format(d);
};

/** Whole weeks, Monday to Sunday, covering the month of `iso`. */
export const monthGrid = (iso: string): string[] => {
  const start = startOfWeek(startOfMonth(iso));
  const last = addDays(addMonths(iso, 1), -1);
  const days: string[] = [];
  for (let d = start; d <= last || weekday(d) !== 0; d = addDays(d, 1)) days.push(d);
  return days;
};

export const formatDate = (iso: string, options: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' }): string =>
  new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }).format(parse(iso));
