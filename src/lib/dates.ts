export const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export const MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const WEEKDAYS_SHORT = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;

export const WEEKDAYS_LONG = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export type ExpiryStatusKey = 'valid' | 'soon' | 'urgent' | 'expired';

export type ExpiryStatus = {
  key: ExpiryStatusKey;
  label: string;
  shortLabel: string;
  description: string;
  daysLeft: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;

const pad = (value: number) => value.toString().padStart(2, '0');

export function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseISODate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

export function addDays(value: string | Date, amount: number): string {
  const date = typeof value === 'string' ? parseISODate(value) : value;
  return toISODate(new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount));
}

export function addMonths(value: string, amount: number): string {
  const date = parseISODate(value);
  return toISODate(new Date(date.getFullYear(), date.getMonth() + amount, date.getDate()));
}

export function daysUntil(value: string, from: Date = startOfToday()): number {
  const target = parseISODate(value);
  const targetUtc = Date.UTC(target.getFullYear(), target.getMonth(), target.getDate());
  const fromUtc = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  return Math.round((targetUtc - fromUtc) / DAY_MS);
}

export function formatDate(value: string, format: 'short' | 'medium' | 'long' = 'medium') {
  const date = parseISODate(value);
  const day = date.getDate();
  const monthShort = MONTHS_SHORT[date.getMonth()];
  const monthLong = MONTHS_LONG[date.getMonth()];
  const year = date.getFullYear();

  if (format === 'short') return `${pad(day)} ${monthShort}`;
  if (format === 'long') return `${day} ${monthLong} ${year}`;
  return `${pad(day)} ${monthShort} ${year}`;
}

export function formatMonthYear(year: number, month: number): string {
  return `${MONTHS_LONG[month]} ${year}`;
}

export function formatWeekdayDate(date: Date = startOfToday()): string {
  return `${WEEKDAYS_LONG[date.getDay()]}, ${date.getDate()} ${MONTHS_LONG[date.getMonth()]}`;
}

export function getExpiryStatus(value: string, from: Date = startOfToday()): ExpiryStatus {
  const daysLeft = daysUntil(value, from);

  if (daysLeft < 0) {
    return {
      key: 'expired',
      label: 'Expired',
      shortLabel: 'Expired',
      description:
        daysLeft === -1 ? 'Expired yesterday' : `Expired ${Math.abs(daysLeft)} days ago`,
      daysLeft,
    };
  }

  if (daysLeft <= 7) {
    return {
      key: 'urgent',
      label: 'Renew now',
      shortLabel: daysLeft === 0 ? 'Today' : daysLeft === 1 ? '1 day' : `${daysLeft} days`,
      description:
        daysLeft === 0
          ? 'Expires today'
          : daysLeft === 1
            ? '1 day left'
            : `${daysLeft} days left`,
      daysLeft,
    };
  }

  if (daysLeft <= 90) {
    return {
      key: 'soon',
      label: 'Expiring soon',
      shortLabel: `${daysLeft} days`,
      description: `${daysLeft} days left`,
      daysLeft,
    };
  }

  return {
    key: 'valid',
    label: 'Valid',
    shortLabel: `${daysLeft} days`,
    description: `${daysLeft} days left`,
    daysLeft,
  };
}

export function daysLeftText(value: string): string {
  return getExpiryStatus(value).description;
}

export function isFutureDate(value: string, from: Date = startOfToday()): boolean {
  return daysUntil(value, from) >= 0;
}

export type ReminderOffset = 90 | 30 | 7;

export type ScheduledReminder = {
  offset: ReminderOffset;
  date: string;
  daysAway: number;
  state: 'sent' | 'scheduled';
};

export function getReminderSchedule(
  expiryDate: string,
  from: Date = startOfToday(),
): ScheduledReminder[] {
  return ([90, 30, 7] as const).map((offset) => {
    const date = addDays(expiryDate, -offset);
    const daysAway = daysUntil(date, from);
    return {
      offset,
      date,
      daysAway,
      state: daysAway < 0 ? 'sent' : 'scheduled',
    };
  });
}

export function getNextReminder(expiryDate: string, from: Date = startOfToday()) {
  return getReminderSchedule(expiryDate, from).find((reminder) => reminder.state === 'scheduled');
}

export function monthMatrix(year: number, month: number): (Date | null)[] {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = [];

  for (let index = 0; index < firstDay; index += 1) {
    cells.push(null);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(year, month, day));
  }

  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  return cells;
}

export function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}
