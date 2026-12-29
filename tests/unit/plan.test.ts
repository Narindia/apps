import { describe, expect, it } from 'vitest';
import { conversationPrompt } from '../../app/src/core/conversation';
import { phrases, sceneById, soundPairs } from '../../app/src/core/content';
import { addDays } from '../../app/src/core/day';
import { parseExport, type AppEvent } from '../../app/src/core/events';
import { nextStep, planToday, swapItems } from '../../app/src/core/plan';
import { cardStates } from '../../app/src/core/schedule';
import { weeklyPhrase } from '../../app/src/core/stats';

let n = 0;
const base = (day: string) => ({ id: `e${n++}`, t: Date.parse(`${day}T12:00:00Z`) + n, day });
const learn = (day: string, i: number): AppEvent =>
  ({ ...base(day), type: 'new', phraseId: phrases[i]!.id, grade: 'good', silent: false });
const review = (day: string, i: number, grade: 'good' | 'hard' | 'again' = 'good'): AppEvent =>
  ({ ...base(day), type: 'review', phraseId: phrases[i]!.id, grade, silent: false });
const plan = (events: AppEvent[], today: string) => planToday(phrases, soundPairs, events, today);

const D = '2026-03-02';

describe('今日のメニュー', () => {
  it('初日は新しいフレーズから', () => {
    expect(nextStep(plan([], D))).toEqual({ kind: 'new', phraseId: phrases[0]!.id });
    expect(plan([], D).swap?.phraseId).toBe(phrases[0]!.id); // 初日は今日のフレーズで入れ替え
    expect(plan([], D).sounds).toHaveLength(5);
  });

  it('覚えた翌日に復習し、言えたら間隔が延びて予定日に出る', () => {
    const events = [learn(D, 0)];
    const d1 = addDays(D, 1);
    expect(plan(events, D).reviews).toEqual([]);
    expect(plan(events, d1).reviews).toEqual([{ phraseId: phrases[0]!.id, done: false }]);
    events.push(review(d1, 0));
    const due = cardStates(events).get(phrases[0]!.id)!.dueDay;
    expect(due > addDays(d1, 1)).toBe(true);
    const ids = (day: string) => plan(events, day).reviews.map((r) => r.phraseId);
    // 予定日より前は、ほかに何もない日の「前倒し」以外では出ない。
    expect(ids(addDays(due, -1))).not.toContain(phrases[0]!.id);
    expect(ids(due)).toContain(phrases[0]!.id);
  });

  it('言えない は翌日にもう一度', () => {
    const events = [learn(D, 0), review(addDays(D, 1), 0, 'again')];
    expect(cardStates(events).get(phrases[0]!.id)!.dueDay).toBe(addDays(D, 2));
  });

  it('2週間空けても復習は10枚まで、重要な順。新規は止まる', () => {
    const events = Array.from({ length: 25 }, (_, i) => learn(addDays(D, i), i));
    const p = plan(events, addDays(D, 24 + 14));
    expect(p.reviews).toHaveLength(10);
    expect(p.reviews.map((r) => r.phraseId)).toEqual(phrases.slice(0, 10).map((x) => x.id));
    expect(p.newPhrase).toBeNull();
    expect(p.newStopped).toBe(true);
  });

  it('持ち越しを片づけると新規が再開する', () => {
    const events = Array.from({ length: 5 }, (_, i) => learn(addDays(D, i), i));
    const back = addDays(D, 20);
    expect(plan(events, back).newPhrase).toBeNull();
    for (let i = 0; i < 5; i++) events.push(review(back, i));
    expect(plan(events, back).newPhrase).toBeNull(); // その日のメニューは途中で変えない
    expect(plan(events, addDays(back, 1)).newPhrase?.phraseId).toBe(phrases[5]!.id);
  });

  it('1枚終えて閉じても続きから。新規は1日1つ', () => {
    const events = [learn(D, 0), learn(D, 1)];
    const d1 = addDays(D, 1);
    events.push(review(d1, 0));
    expect(nextStep(plan(events, d1))).toMatchObject({ kind: 'review', position: 2, total: 2 });
    events.push(review(d1, 1), learn(d1, 2));
    expect(plan(events, d1).newPhrase).toEqual({ phraseId: phrases[2]!.id, done: true });
    expect(nextStep(plan(events, d1))).toMatchObject({ kind: 'swap', index: 0 });
  });

  it('全部覚えて予定がない日も、1枚は出る', () => {
    const events = phrases.map((_, i) => learn(D, i));
    for (let i = 0; i < phrases.length; i++) events.push(review(addDays(D, 1), i));
    const p = plan(events, addDays(D, 2));
    expect(p.newPhrase).toBeNull();
    expect(p.reviews.length).toBeGreaterThan(0);
  });

  it('入れ替えは3文', () => {
    for (const p of phrases) expect(swapItems(p)).toHaveLength(3);
  });

  it('今週のフレーズは週の中で変わらない', () => {
    const events = [learn(D, 0), learn(addDays(D, 1), 1), learn(addDays(D, 7), 2)];
    const first = weeklyPhrase(phrases, events, addDays(D, 7))!.id;
    expect(weeklyPhrase(phrases, [...events, learn(addDays(D, 8), 3)], addDays(D, 13))!.id).toBe(first);
  });
});

describe('会話練習の文', () => {
  it('埋め込みが残らず、選んだ性の形が入る', () => {
    const text = conversationPrompt(sceneById.get('trouble')!, [phrases[2]!], 'f');
    expect(text).toContain('मैं समझी नहीं।');
    expect(text).toContain('女性形');
    expect(text).toContain('場面：困ったとき');
    expect(text).not.toContain('{{');
  });
});

describe('読み込みの検査', () => {
  it('壊れたファイルは理由を出して拒否する', () => {
    expect(() => parseExport('{')).toThrow('読み取れません');
    expect(() => parseExport('{"app":"other"}')).toThrow('何も変更していません');
  });
});
