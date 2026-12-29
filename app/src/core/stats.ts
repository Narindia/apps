import { addDays, weekStart } from './day';
import type { AppEvent } from './events';
import { cardStates, isMastered } from './schedule';
import type { Phrase } from './types';

export const DAY_MILESTONES = [7, 30, 50, 100, 200, 300];
export const UTTERANCE_MILESTONES = [100, 500, 1000, 3000];
const IDLE_LIMIT_MS = 60_000;
export const PHRASE_GOAL = 150;

/** 声に出した回数に数えるのは1回分か。「心の中で言う」は数えない。 */
function isSpoken(e: AppEvent): boolean {
  if (e.type === 'review' || e.type === 'new') return !e.silent && e.grade !== 'again';
  return e.type === 'swap' && !e.silent;
}

/** 学習日（復習か新規を1枚以上終えた日）ごとの、声に出した回数。 */
export function studyDays(events: AppEvent[]): Map<string, number> {
  const studied = new Set(events.filter((e) => e.type === 'review' || e.type === 'new').map((e) => e.day));
  const days = new Map([...studied].map((d) => [d, 0]));
  for (const e of events) {
    if (isSpoken(e) && days.has(e.day)) days.set(e.day, days.get(e.day)! + 1);
  }
  return days;
}

/** 月曜始まりの各週で、最初の1日の休みは「お休み」。2日目の休みで途切れる。 */
export function streaks(days: Set<string>, today: string): { current: number; longest: number; rest: Set<string> } {
  const rest = new Set<string>();
  const first = [...days].sort()[0];
  if (!first) return { current: 0, longest: 0, rest };
  // 西への移動で記録の日付が「今日」より先になることがある。
  const last = [...days].sort().at(-1)!;
  const end = last > today ? last : today;
  let current = 0;
  let longest = 0;
  let week = '';
  let missed = 0;
  for (let d = first; d <= end; d = addDays(d, 1)) {
    if (weekStart(d) !== week) {
      week = weekStart(d);
      missed = 0;
    }
    if (days.has(d)) {
      current += 1;
      longest = Math.max(longest, current);
    } else if (d < today) {
      missed += 1;
      if (missed === 1) rest.add(d);
      else current = 0;
    }
  }
  return { current, longest, rest };
}

export function studyMs(events: AppEvent[]): number {
  const last = new Map<string, number>();
  let total = 0;
  for (const e of events) {
    if (e.type !== 'tap') continue;
    const prev = last.get(e.session);
    if (prev !== undefined) total += Math.min(Math.max(0, e.t - prev), IDLE_LIMIT_MS);
    last.set(e.session, e.t);
  }
  return total;
}

export interface Stats {
  totalDays: number;
  currentStreak: number;
  longestStreak: number;
  utterancesToday: number;
  utterancesTotal: number;
  studyMs: number;
  listenMs: number;
  learned: number;
  mastered: number;
  realUse: number;
  days: Map<string, number>;
  rest: Set<string>;
  thisWeek: { days: number; utterances: number };
  lastWeek: { days: number; utterances: number };
}

export function computeStats(events: AppEvent[], today: string): Stats {
  const days = studyDays(events);
  const { current, longest, rest } = streaks(new Set(days.keys()), today);
  const states = [...cardStates(events).values()];
  const monday = weekStart(today);
  const week = (from: string) => {
    const to = addDays(from, 6);
    const inWeek = [...days].filter(([d]) => d >= from && d <= to);
    return { days: inWeek.length, utterances: inWeek.reduce((n, [, u]) => n + u, 0) };
  };
  return {
    totalDays: days.size,
    currentStreak: current,
    longestStreak: longest,
    // 累計は学習日の有無にかかわらず数える（減らない数字）。
    utterancesToday: events.filter((e) => e.day === today && isSpoken(e)).length,
    utterancesTotal: events.filter(isSpoken).length,
    studyMs: studyMs(events),
    listenMs: events.reduce((n, e) => (e.type === 'listen' ? n + e.ms : n), 0),
    learned: states.length,
    mastered: states.filter(isMastered).length,
    realUse: events.filter((e) => e.type === 'realuse').length,
    days,
    rest,
    thisWeek: week(monday),
    lastWeek: week(addDays(monday, -7)),
  };
}

/** 今日動いた数字を1つだけ言葉にする。減った数字は出さない。 */
export function todaysChange(events: AppEvent[], today: string): string {
  const before = computeStats(
    events.filter((e) => e.day < today),
    today,
  );
  const now = computeStats(events, today);
  const line = (label: string, a: number, b: number) => `${label}が ${a} → ${b} になりました`;
  if (now.mastered > before.mastered) return line('迷わず言えるフレーズ', before.mastered, now.mastered);
  if (now.learned > before.learned) return line('覚え始めたフレーズ', before.learned, now.learned);
  if (now.realUse > before.realUse) return line('現実で使った回数', before.realUse, now.realUse);
  if (now.utterancesTotal > before.utterancesTotal) {
    return line('声に出した累計回数', before.utterancesTotal, now.utterancesTotal);
  }
  return line('通算日数', before.totalDays, now.totalDays);
}

export interface Milestone {
  keys: string[];
  message: string;
}

/** まだ出していない節目（今日出したものは同じ日のうちは出し続ける）。 */
export function pendingMilestone(events: AppEvent[], stats: Stats, today: string): Milestone | null {
  const shownBefore = new Set(events.flatMap((e) => (e.type === 'milestone' && e.day < today ? [e.key] : [])));
  const reached = (prefix: string, list: number[], value: number) =>
    list.filter((n) => value >= n && !shownBefore.has(`${prefix}-${n}`));
  const d = reached('days', DAY_MILESTONES, stats.totalDays);
  const u = reached('utterances', UTTERANCE_MILESTONES, stats.utterancesTotal);
  if (!d.length && !u.length) return null;
  const message = d.length
    ? `通算${d.at(-1)}日。声に出したヒンディー語は${stats.utterancesTotal.toLocaleString('ja-JP')}回です`
    : `声に出したヒンディー語が${u.at(-1)!.toLocaleString('ja-JP')}回になりました`;
  return { keys: [...d.map((n) => `days-${n}`), ...u.map((n) => `utterances-${n}`)], message };
}

/** 「今週、誰かに使ってみるフレーズ」。週の途中では変わらない。 */
export function weeklyPhrase(phrases: Phrase[], events: AppEvent[], today: string): Phrase | null {
  const monday = weekStart(today);
  const states = cardStates(events);
  const learned = phrases.filter((p) => states.has(p.id));
  const earlier = learned.filter((p) => states.get(p.id)!.learnedDay < monday);
  // 最初の週は、最初に覚えたフレーズにする。
  if (!earlier.length) return learned[0] ?? null;
  const uses = (id: string) =>
    events.filter((e) => e.type === 'realuse' && e.phraseId === id && e.day < monday).length;
  const least = Math.min(...earlier.map((p) => uses(p.id)));
  const candidates = earlier.filter((p) => uses(p.id) === least);
  const weekNo = Math.floor(Date.parse(`${monday}T00:00:00Z`) / (7 * 86_400_000));
  return candidates[weekNo % candidates.length]!;
}
