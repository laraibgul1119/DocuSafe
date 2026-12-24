import {
  addDays,
  daysUntil,
  formatDate,
  getExpiryStatus,
  getReminderSchedule,
  parseISODate,
  toISODate,
} from '@/lib/dates';

describe('date helpers', () => {
  test('parseISODate and toISODate round-trip', () => {
    expect(toISODate(parseISODate('2026-12-28'))).toBe('2026-12-28');
    expect(toISODate(parseISODate('2024-02-29'))).toBe('2024-02-29');
  });

  test('addDays crosses month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  test('addDays handles leap days', () => {
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDays('2024-02-29', 1)).toBe('2024-03-01');
  });

  test('daysUntil counts calendar days between dates', () => {
    const from = new Date(2026, 0, 1);
    expect(daysUntil('2026-01-10', from)).toBe(9);
    expect(daysUntil('2026-01-01', from)).toBe(0);
    expect(daysUntil('2025-12-31', from)).toBe(-1);
  });

  test('formatDate renders short, medium and long forms', () => {
    expect(formatDate('2026-03-05', 'short')).toBe('05 Mar');
    expect(formatDate('2026-03-05')).toBe('05 Mar 2026');
    expect(formatDate('2026-03-05', 'long')).toBe('5 March 2026');
  });

  test('getExpiryStatus buckets days left correctly', () => {
    const from = new Date(2026, 5, 1);
    expect(getExpiryStatus('2026-05-31', from).key).toBe('expired');
    expect(getExpiryStatus('2026-06-01', from).key).toBe('urgent');
    expect(getExpiryStatus('2026-06-08', from).key).toBe('urgent');
    expect(getExpiryStatus('2026-06-09', from).key).toBe('soon');
    expect(getExpiryStatus('2026-08-30', from).key).toBe('soon');
    expect(getExpiryStatus('2026-08-31', from).key).toBe('valid');
  });
});

describe('getReminderSchedule (90 / 30 / 7 day rules)', () => {
  test('returns the three offsets dated expiry minus offset', () => {
    const schedule = getReminderSchedule('2026-08-15', new Date(2026, 5, 1));
    expect(schedule.map((reminder) => reminder.offset)).toEqual([90, 30, 7]);
    expect(schedule.map((reminder) => reminder.date)).toEqual([
      '2026-05-17',
      '2026-07-16',
      '2026-08-08',
    ]);
  });

  test('marks reminders already in the past as sent', () => {
    const schedule = getReminderSchedule('2026-08-15', new Date(2026, 5, 1));
    expect(schedule[0].state).toBe('sent');
    expect(schedule[1].state).toBe('scheduled');
    expect(schedule[2].state).toBe('scheduled');
  });

  test('all reminders are scheduled when none has passed', () => {
    const schedule = getReminderSchedule('2026-08-15', new Date(2026, 4, 1));
    expect(schedule.every((reminder) => reminder.state === 'scheduled')).toBe(true);
  });
});
