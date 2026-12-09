import {
  SUPPORTED_CURRENCIES,
  type CurrencyCode,
} from '../types/finance.types';

/** Formats a date as HH:MM:SS (24-hour), or 'never' when there is no date. */
export function formatTime(date: Date | null): string {
  if (date === null) {
    return 'never';
  }
  const two = (value: number): string => String(value).padStart(2, '0');
  return `${two(date.getHours())}:${two(date.getMinutes())}:${two(
    date.getSeconds(),
  )}`;
}

export function getCurrencyInfo(currency: CurrencyCode) {
  return (
    SUPPORTED_CURRENCIES.find(item => item.code === currency) ??
    SUPPORTED_CURRENCIES[0]
  );
}

export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatCurrency(
  amount: number,
  currency: CurrencyCode = 'INR',
  options?: { signed?: boolean; compact?: boolean },
): string {
  const info = getCurrencyInfo(currency);
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : options?.signed && amount > 0 ? '+' : '';

  if (options?.compact && abs >= 1000) {
    if (currency === 'INR' && abs >= 100000) {
      const unitsIn: ReadonlyArray<[number, string]> = [
        [10_000_000, 'Cr'],
        [100_000, 'L'],
      ];
      for (const [threshold, suffix] of unitsIn) {
        if (abs >= threshold) {
          const scaled = (abs / threshold).toFixed(
            abs >= threshold * 10 ? 0 : 1,
          );
          return `${sign}${info.symbol}${scaled.replace(/\.0$/, '')}${suffix}`;
        }
      }
    }
    const units: ReadonlyArray<[number, string]> = [
      [1_000_000_000, 'B'],
      [1_000_000, 'M'],
      [1_000, 'K'],
    ];
    for (const [threshold, suffix] of units) {
      if (abs >= threshold) {
        const scaled = (abs / threshold).toFixed(abs >= threshold * 10 ? 0 : 1);
        return `${sign}${info.symbol}${scaled.replace(/\.0$/, '')}${suffix}`;
      }
    }
  }

  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  try {
    const formatted = abs.toLocaleString(locale, {
      minimumFractionDigits: info.decimals,
      maximumFractionDigits: info.decimals,
    });
    return `${sign}${info.symbol}${formatted}`;
  } catch {
    return `${sign}${info.symbol}${abs.toFixed(info.decimals)}`;
  }
}

export function formatShortDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  const months = [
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
  ];
  return `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  const two = (n: number): string => String(n).padStart(2, '0');
  return `${formatShortDate(isoString)} · ${two(date.getHours())}:${two(
    date.getMinutes(),
  )}`;
}

export function toDateInputValue(date: Date): string {
  const two = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(
    date.getDate(),
  )}`;
}

export function toTimeInputValue(date: Date): string {
  const two = (n: number): string => String(n).padStart(2, '0');
  return `${two(date.getHours())}:${two(date.getMinutes())}`;
}

export function combineDateAndTimeIso(
  dateStr: string,
  timeStr: string,
): string | null {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(timeStr.trim());
  if (!dateMatch || !timeMatch) {
    return null;
  }
  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null;
  }
  const d = new Date(year, month - 1, day, hour, minute, 0, 0);
  if (
    d.getFullYear() !== year ||
    d.getMonth() !== month - 1 ||
    d.getDate() !== day
  ) {
    return null;
  }
  return d.toISOString();
}

export function formatPercent(value: number): string {
  if (!Number.isFinite(value)) {
    return '0%';
  }
  return `${Math.round(value)}%`;
}
