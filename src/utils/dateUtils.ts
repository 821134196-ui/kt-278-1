export type Granularity = 'hour' | 'day' | 'week' | 'month';

export function formatDate(date: Date, fmt: string = 'YYYY-MM-DD'): string {
  const map: Record<string, string> = {
    YYYY: String(date.getFullYear()),
    MM: String(date.getMonth() + 1).padStart(2, '0'),
    DD: String(date.getDate()).padStart(2, '0'),
    HH: String(date.getHours()).padStart(2, '0'),
    mm: String(date.getMinutes()).padStart(2, '0'),
    ss: String(date.getSeconds()).padStart(2, '0'),
  };
  return fmt.replace(/YYYY|MM|DD|HH|mm|ss/g, (m) => map[m]);
}

export function parseDate(s: string): Date {
  return new Date(s.replace(' ', 'T'));
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function addHours(date: Date, hours: number): Date {
  const d = new Date(date);
  d.setHours(d.getHours() + hours);
  return d;
}

export function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

export function daysBetween(a: Date, b: Date): number {
  const ms = Math.abs(startOfDay(b).getTime() - startOfDay(a).getTime());
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

export function isWeekend(date: Date): boolean {
  const day = date.getDay();
  return day === 0 || day === 6;
}

export function isHoliday(date: Date): boolean {
  const md = `${date.getMonth() + 1}-${date.getDate()}`;
  const holidays = ['1-1', '2-10', '2-11', '2-12', '2-13', '2-14', '2-15', '2-16', '2-17', '4-4', '4-5', '4-6', '5-1', '5-2', '5-3', '6-10', '6-11', '6-12', '9-15', '9-16', '9-17', '10-1', '10-2', '10-3', '10-4', '10-5', '10-6', '10-7'];
  return holidays.includes(md);
}

export function getDayType(date: Date): 'weekday' | 'weekend' | 'holiday' {
  if (isHoliday(date)) return 'holiday';
  if (isWeekend(date)) return 'weekend';
  return 'weekday';
}

export function generateDateRange(start: Date, end: Date, granularity: Granularity = 'day'): Date[] {
  const result: Date[] = [];
  const current = new Date(start);
  while (current <= end) {
    result.push(new Date(current));
    if (granularity === 'hour') current.setHours(current.getHours() + 1);
    else if (granularity === 'day') current.setDate(current.getDate() + 1);
    else if (granularity === 'week') current.setDate(current.getDate() + 7);
    else current.setMonth(current.getMonth() + 1);
  }
  return result;
}

export function getDateKey(date: Date, granularity: Granularity): string {
  if (granularity === 'hour') return formatDate(date, 'YYYY-MM-DD HH:00');
  if (granularity === 'day') return formatDate(date, 'YYYY-MM-DD');
  if (granularity === 'week') {
    const d = startOfWeek(date);
    return formatDate(d, 'YYYY-MM-DD');
  }
  return formatDate(date, 'YYYY-MM');
}

export function startOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = (day + 6) % 7;
  d.setDate(d.getDate() - diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function startOfMonth(date: Date): Date {
  const d = new Date(date);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
}
