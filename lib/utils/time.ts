export function toDate(value: string | undefined): Date | null {
  if (!value) {
    return null;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed;
}

export function inDateRange(value: string, startDate?: string, endDate?: string): boolean {
  const date = new Date(value);
  const start = toDate(startDate);
  const end = toDate(endDate);

  if (start && date < start) {
    return false;
  }
  if (end && date > end) {
    return false;
  }

  return true;
}

export function dayLabelFromIso(value: string): string {
  return new Date(value).toLocaleDateString('en-US', { weekday: 'short' });
}

export function dateKey(value: string): string {
  return value.slice(0, 10);
}

export function clampPercent(value: number): number {
  if (value < 0) {
    return 0;
  }
  if (value > 1) {
    return 1;
  }
  return value;
}
