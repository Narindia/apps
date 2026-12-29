import { describe, expect, it } from 'vitest';
import { addDays, learningDay, weekStart } from '../../app/src/core/day';
import type { AppEvent } from '../../app/src/core/events';
import {
  computeStats, pendingMilestone, streaks, studyMs, todaysChange,
} from '../../app/src/core/stats';

let n = 0;
const base = (day: string, t = Date.parse(`${day}T12:00:00Z`)) => ({ id: `e${n++}`, t, day });
const review = (day: string, grade: 'good' | 'hard' | 'again' = 'good', phraseId = 'p1', silent = false): AppEvent =>
  ({ ...base(day), type: 'review', phraseId, grade, silent });
const tap = (t: number, session = 's'): AppEvent => ({ ...base('2026-03-02', t), type: 'tap', session });

// 2026-03-02 は月曜日。
const MON = '2026-03-02';
const days = (...offsets: number[]) => new Set(offsets.map((o) => addDays(MON, o)));

describe('午前3時の区切り', () => {
  it('3時前は前の日、3時からは当日', () => {
    expect(learningDay(Date.parse('2026-03-10T02:59:00+05:30'), 'Asia/Kolkata')).toBe('2026-03-09');
    expect(learningDay(Date.parse('2026-03-10T03:00:00+05:30'), 'Asia/Kolkata')).toBe('2026-03-10');
  });
  it('月や年をまたぐ', () => {
    expect(learningDay(Date.parse('2027-01-01T01:00:00+09:00'), 'Asia/Tokyo')).toBe('2026-12-31');
  });
  it('週は月曜始まり', () => {
    expect(weekStart('2026-03-08')).toBe(MON);
    expect(weekStart('2026-03-09')).toBe('2026-03-09');
  });
});

describe('連続日数', () => {
  const at = (offset: number) => addDays(MON, offset);
  it('週1日の休みでは途切れず、休みは数に足さない', () => {
    expect(streaks(days(0, 1, 3, 4), at(4)).current).toBe(4);
    expect([...streaks(days(0, 1, 3, 4), at(4)).rest]).toEqual([at(2)]);
  });
  it('週2日目の休みで途切れる', () => {
    const s = streaks(days(0, 1, 4, 5), at(5));
    expect(s.current).toBe(2);
    expect(s.longest).toBe(2);
  });
  it('3日目以降の休みがあっても、その後の学習から数え直す', () => {
    expect(streaks(days(0, 4), at(4)).current).toBe(1);
  });
  it('週をまたぐ日曜と月曜の休みは、それぞれの週の1日目', () => {
    expect(streaks(days(0, 1, 2, 3, 4, 5, 8), at(8)).current).toBe(7);
  });
  it('今日まだ学習していないことは休みに数えない', () => {
    // 火曜を休み、今日は木曜でまだ未学習。
    expect(streaks(days(0, 2), at(3)).current).toBe(2);
    // 木曜が終わると2日目の休みになる。
    expect(streaks(days(0, 2), at(4)).current).toBe(0);
  });
  it('最長の連続は途切れたあとも残る', () => {
    const s = streaks(days(0, 1, 2, 3, 4, 5, 6, 14), at(14));
    expect(s.longest).toBe(7);
    expect(s.current).toBe(1);
  });
});

describe('時差のある国への移動', () => {
  it('記録した時点の日付を使うので、移動しても過去は変わらない', () => {
    // インドで3日学習して日本へ、さらにアメリカへ移動。
    const stamps: [string, string][] = [
      ['2026-03-02T21:00:00+05:30', 'Asia/Kolkata'],
      ['2026-03-03T23:30:00+05:30', 'Asia/Kolkata'],
      ['2026-03-05T08:00:00+09:00', 'Asia/Tokyo'],
      ['2026-03-05T20:00:00-08:00', 'America/Los_Angeles'],
      ['2026-03-06T20:00:00-08:00', 'America/Los_Angeles'],
    ];
    const events = stamps.map(([iso, zone]) => {
      const t = Date.parse(iso);
      return { ...base(learningDay(t, zone), t), type: 'review', phraseId: 'p1', grade: 'good', silent: false } as AppEvent;
    });
    const s = computeStats(events, '2026-03-06');
    expect(s.totalDays).toBe(4); // 3/5はインド→日本とアメリカで同じ日付
    expect(s.currentStreak).toBe(4); // 3/4の移動日は週1回のお休み
  });
  it('西へ移動して記録の日付が今日より先でも、数字は減らない', () => {
    const events = [review('2026-03-02'), review('2026-03-03')];
    const s = computeStats(events, '2026-03-02');
    expect(s.totalDays).toBe(2);
    expect(s.currentStreak).toBe(2);
  });
});

describe('回数と時間', () => {
  it('言えた・迷ったと入れ替えだけを数え、言えないと心の中は数えない', () => {
    const events: AppEvent[] = [
      review(MON, 'good'),
      review(MON, 'hard', 'p2'),
      review(MON, 'again', 'p3'),
      review(MON, 'good', 'p4', true),
      { ...base(MON), type: 'new', phraseId: 'p5', grade: 'good', silent: false },
      { ...base(MON), type: 'swap', phraseId: 'p1', index: 0, silent: false },
      { ...base(MON), type: 'swap', phraseId: 'p1', index: 1, silent: true },
      { ...base(MON), type: 'listen', ms: 30_000 },
    ];
    const s = computeStats(events, MON);
    expect(s.utterancesTotal).toBe(4);
    expect(s.utterancesToday).toBe(4);
    expect(s.listenMs).toBe(30_000);
    expect(s.totalDays).toBe(1);
  });
  it('聞き分けや耳だけでは学習日にならない', () => {
    const events: AppEvent[] = [
      { ...base(MON), type: 'sound', pairId: 'x', correct: true },
      { ...base(MON), type: 'listen', ms: 1000 },
    ];
    expect(computeStats(events, MON).totalDays).toBe(0);
  });
  it('60秒を超えた間隔は60秒まで、別のセッションはつながない', () => {
    expect(studyMs([tap(0), tap(10_000), tap(200_000), tap(900_000, 't'), tap(905_000, 't')])).toBe(75_000);
  });
  it('今週と先週', () => {
    const s = computeStats([review(addDays(MON, -1)), review(MON), review(addDays(MON, 1), 'again')], addDays(MON, 1));
    expect(s.thisWeek).toEqual({ days: 2, utterances: 1 });
    expect(s.lastWeek).toEqual({ days: 1, utterances: 1 });
  });
  it('迷わず言える：直近2回が言えたで間隔7日以上。忘れたら減る', () => {
    const events = [
      { ...base(MON), type: 'new', phraseId: 'p1', grade: 'good', silent: false } as AppEvent,
      review(addDays(MON, 1)),
      review(addDays(MON, 4)),
    ];
    expect(computeStats(events, addDays(MON, 4)).mastered).toBe(1);
    expect(todaysChange(events, addDays(MON, 4))).toBe('迷わず言えるフレーズが 0 → 1 になりました');
    events.push(review(addDays(MON, 20), 'again'));
    expect(computeStats(events, addDays(MON, 20)).mastered).toBe(0);
    expect(todaysChange(events, addDays(MON, 20))).not.toContain('迷わず');
  });
});

describe('節目', () => {
  const week = Array.from({ length: 7 }, (_, i) => review(addDays(MON, i)));
  it('通算7日で出し、翌日以降は出さない', () => {
    const today = addDays(MON, 6);
    const m = pendingMilestone(week, computeStats(week, today), today)!;
    expect(m.keys).toEqual(['days-7']);
    expect(m.message).toBe('通算7日。声に出したヒンディー語は7回です');
    const shown: AppEvent[] = [...week, { ...base(today), type: 'milestone', key: 'days-7' }];
    expect(pendingMilestone(shown, computeStats(shown, today), today)).not.toBeNull();
    const tomorrow = addDays(today, 1);
    expect(pendingMilestone(shown, computeStats(shown, tomorrow), tomorrow)).toBeNull();
  });
  it('声に出した100回', () => {
    const events = Array.from({ length: 100 }, () => review(MON));
    expect(pendingMilestone(events, computeStats(events, MON), MON)!.message).toContain('100回');
  });
});
