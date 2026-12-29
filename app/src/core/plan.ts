import { dayNumber, diffDays } from './day';
import type { AppEvent } from './events';
import { cardStates } from './schedule';
import type { Phrase, SoundPair } from './types';

export const MAX_REVIEWS = 10;
export const SWAP_COUNT = 3;
export const SOUND_COUNT = 5;
/** 復習の持ち越しがこの日数分たまったら新規を止める。 */
export const BACKLOG_DAYS = 3;
const EXTRA_REVIEWS = 3;

export interface SoundQuestion {
  pairId: string;
  answer: 'a' | 'b';
  done: boolean;
}

export interface Plan {
  reviews: { phraseId: string; done: boolean }[];
  newPhrase: { phraseId: string; done: boolean } | null;
  newStopped: boolean;
  swap: { phraseId: string; done: number } | null;
  sounds: SoundQuestion[];
}

export type Step =
  | { kind: 'review'; phraseId: string; position: number; total: number }
  | { kind: 'new'; phraseId: string }
  | { kind: 'swap'; phraseId: string; index: number }
  | { kind: 'sound'; question: SoundQuestion; position: number; total: number }
  | { kind: 'done' };

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** 今日のメニュー。今日より前の記録から決めるので、中断しても同じ内容で再開できる。 */
export function planToday(phrases: Phrase[], pairs: SoundPair[], events: AppEvent[], today: string): Plan {
  const before = events.filter((e) => e.day < today);
  const todays = events.filter((e) => e.day >= today);
  const states = cardStates(before);
  const byId = new Map(phrases.map((p) => [p.id, p]));
  const priority = (id: string) => byId.get(id)?.priority ?? Number.MAX_SAFE_INTEGER;
  const known = [...states.values()].filter((s) => byId.has(s.phraseId));

  const due = known
    .filter((s) => s.dueDay <= today)
    .sort((a, b) => priority(a.phraseId) - priority(b.phraseId));
  let queue = due.slice(0, MAX_REVIEWS).map((s) => s.phraseId);

  const newStopped =
    due.length >= MAX_REVIEWS * BACKLOG_DAYS || due.some((s) => diffDays(s.dueDay, today) >= BACKLOG_DAYS);

  const todaysNew = todays.find((e) => e.type === 'new');
  const nextNew = phrases.find((p) => !states.has(p.id));
  const newPhrase = todaysNew
    ? { phraseId: todaysNew.phraseId, done: true }
    : nextNew && !newStopped
      ? { phraseId: nextNew.id, done: false }
      : null;

  // 復習も新規もない日も、1枚は前に進めるように予定の近いものを出す。
  if (queue.length === 0 && !newPhrase) {
    queue = known
      .sort((a, b) => a.dueDay.localeCompare(b.dueDay) || priority(a.phraseId) - priority(b.phraseId))
      .slice(0, EXTRA_REVIEWS)
      .map((s) => s.phraseId);
  }

  const reviewed = new Set(todays.flatMap((e) => (e.type === 'review' ? [e.phraseId] : [])));
  const reviews = queue.map((phraseId) => ({ phraseId, done: reviewed.has(phraseId) }));

  // 入れ替え：以前に覚えたものを日替わりで。初日は今日のフレーズ。
  const swapEvents = todays.flatMap((e) => (e.type === 'swap' ? [e] : []));
  const swappable = known
    .map((s) => s.phraseId)
    .filter((id) => (byId.get(id)?.swaps.length ?? 0) > 0)
    .sort((a, b) => priority(a) - priority(b));
  const swapId =
    swapEvents[0]?.phraseId ??
    swappable[dayNumber(today) % Math.max(1, swappable.length)] ??
    (newPhrase && (byId.get(newPhrase.phraseId)?.swaps.length ?? 0) > 0 ? newPhrase.phraseId : undefined);
  const swap = swapId && byId.has(swapId) ? { phraseId: swapId, done: swapEvents.length } : null;

  const answered = todays.filter((e) => e.type === 'sound').length;
  const sounds = pairs
    .map((p) => ({ id: p.id, order: hash(`${today}:${p.id}`) }))
    .sort((a, b) => a.order - b.order)
    .slice(0, SOUND_COUNT)
    .map((p, i) => ({
      pairId: p.id,
      answer: hash(`${p.id}:${today}:answer`) % 2 === 0 ? ('a' as const) : ('b' as const),
      done: i < answered,
    }));

  return { reviews, newPhrase, newStopped, swap, sounds };
}

export function nextStep(plan: Plan): Step {
  const r = plan.reviews.findIndex((x) => !x.done);
  if (r >= 0) return { kind: 'review', phraseId: plan.reviews[r]!.phraseId, position: r + 1, total: plan.reviews.length };
  if (plan.newPhrase && !plan.newPhrase.done) return { kind: 'new', phraseId: plan.newPhrase.phraseId };
  if (plan.swap && plan.swap.done < SWAP_COUNT) {
    return { kind: 'swap', phraseId: plan.swap.phraseId, index: plan.swap.done };
  }
  const s = plan.sounds.findIndex((x) => !x.done);
  if (s >= 0) return { kind: 'sound', question: plan.sounds[s]!, position: s + 1, total: plan.sounds.length };
  return { kind: 'done' };
}

/** 入れ替え練習で言う3文：元の文と差し替え2つ（差し替えが3つ以上なら差し替えだけ）。 */
export function swapItems(p: Phrase) {
  return [p, ...p.swaps].slice(-SWAP_COUNT);
}
