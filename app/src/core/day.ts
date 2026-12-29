/** 学習日は端末の現地時間で午前3時に切り替わる。日付は 'YYYY-MM-DD'。 */
export const DAY_START_HOUR = 3;

export function learningDay(t: number, timeZone?: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(t));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const day = `${get('year')}-${pad(get('month'))}-${pad(get('day'))}`;
  return get('hour') < DAY_START_HOUR ? addDays(day, -1) : day;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** 暦の計算はUTC正午で行い、夏時間やタイムゾーンの影響を受けないようにする。 */
export function dayToDate(day: string): Date {
  return new Date(`${day}T12:00:00Z`);
}

export function dayNumber(day: string): number {
  return Math.floor(dayToDate(day).getTime() / 86_400_000);
}

export function addDays(day: string, n: number): string {
  const d = dayToDate(day);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const diffDays = (from: string, to: string) => dayNumber(to) - dayNumber(from);

/** 月曜始まりの週の月曜日。 */
export function weekStart(day: string): string {
  const dow = dayToDate(day).getUTCDay();
  return addDays(day, -((dow + 6) % 7));
}
