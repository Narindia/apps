import { createEmptyCard, fsrs, generatorParameters, Rating, type Card, type Grade as FsrsGrade } from 'ts-fsrs';
import { addDays, dayToDate } from './day';
import type { AppEvent } from './events';
import type { Grade } from './types';

// 1日1回の利用なので分単位の学習ステップは使わない。fuzzを切り、予定日を再現可能にする。
const scheduler = fsrs(generatorParameters({ enable_short_term: false, enable_fuzz: false }));

const RATING: Record<Grade, FsrsGrade> = { again: Rating.Again, hard: Rating.Hard, good: Rating.Good };

export interface CardState {
  phraseId: string;
  learnedDay: string;
  dueDay: string;
  intervalDays: number;
  recent: Grade[];
  card: Card | null;
}

/** 学習履歴を頭から再生して、各フレーズの復習状態を作る。 */
export function cardStates(events: AppEvent[]): Map<string, CardState> {
  const states = new Map<string, CardState>();
  for (const e of events) {
    if (e.type === 'new') {
      if (states.has(e.phraseId)) continue;
      // 覚えた翌日に最初の復習を出す。FSRSは最初の復習の評価から始める。
      states.set(e.phraseId, {
        phraseId: e.phraseId,
        learnedDay: e.day,
        dueDay: addDays(e.day, 1),
        intervalDays: 1,
        recent: [],
        card: null,
      });
    } else if (e.type === 'review') {
      const prev = states.get(e.phraseId);
      const at = dayToDate(e.day);
      const { card } = scheduler.next(prev?.card ?? createEmptyCard(at), at, RATING[e.grade]);
      const intervalDays = Math.max(1, card.scheduled_days);
      states.set(e.phraseId, {
        phraseId: e.phraseId,
        learnedDay: prev?.learnedDay ?? e.day,
        dueDay: addDays(e.day, intervalDays),
        intervalDays,
        recent: [...(prev?.recent ?? []), e.grade].slice(-2),
        card,
      });
    }
  }
  return states;
}

/** 迷わず言える：直近2回が続けて「言えた」で、次の復習間隔が7日以上。 */
export const isMastered = (s: CardState) =>
  s.recent.length === 2 && s.recent.every((g) => g === 'good') && s.intervalDays >= 7;
