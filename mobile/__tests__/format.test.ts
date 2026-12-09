import {
  combineDateAndTimeIso,
  formatCurrency,
  formatPercent,
  formatTime,
  roundMoney,
} from '../src/utils/format';

test('formatTime returns "never" without a date', () => {
  expect(formatTime(null)).toBe('never');
});

test('formatTime pads hours, minutes and seconds', () => {
  expect(formatTime(new Date(2026, 0, 1, 3, 4, 5))).toBe('03:04:05');
});

test('formatCurrency formats signed, compact, and multi-currency amounts', () => {
  expect(formatCurrency(1250.5, 'USD')).toBe('$1,250.50');
  expect(formatCurrency(-42.1, 'INR', { signed: true })).toBe('-₹42.10');
  expect(formatCurrency(500, 'EUR', { signed: true })).toBe('+€500.00');
  expect(formatCurrency(1500, 'USD', { compact: true })).toBe('$1.5K');
  expect(formatCurrency(150000, 'INR', { compact: true })).toBe('₹1.5L');
  expect(formatCurrency(1000, 'JPY')).toBe('¥1,000');
});

test('roundMoney avoids floating point drift', () => {
  expect(roundMoney(0.1 + 0.2)).toBe(0.3);
});

test('combineDateAndTimeIso validates calendar dates and times', () => {
  const iso = combineDateAndTimeIso('2026-06-15', '14:30');
  expect(iso).not.toBeNull();
  expect(combineDateAndTimeIso('2026-02-31', '12:00')).toBeNull();
  expect(combineDateAndTimeIso('2026-06-15', '25:00')).toBeNull();
});

test('formatPercent handles finite and non-finite inputs', () => {
  expect(formatPercent(45.6)).toBe('46%');
  expect(formatPercent(Number.NaN)).toBe('0%');
});
