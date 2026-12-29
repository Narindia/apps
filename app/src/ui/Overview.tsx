import { phrases, soundPairs } from '../core/content';
import { addDays } from '../core/day';
import { SWAP_COUNT, planToday, type Plan } from '../core/plan';
import { PHRASE_GOAL, computeStats, type Stats } from '../core/stats';
import { useStore } from './store';

/** 仕様1の表。迷わず言えるフレーズ数の目安。 */
const GOALS = [
  { count: 20, when: '1か月', can: 'あいさつ、お礼、「ゆっくり話して」「わかりません」' },
  { count: 50, when: '3か月', can: '車の指示、値段を聞く、水や会計を頼む' },
  { count: 90, when: '6か月', can: '注文、配達や修理の人との短いやり取り、時間' },
  { count: PHRASE_GOAL, when: '12か月', can: '自己紹介と、決まった話題で数往復' },
];

/** 残りのおおよその分数（仕様2の配分から）。 */
export function minutesLeft(plan: Plan): number {
  const seconds =
    plan.reviews.filter((r) => !r.done).length * 12 +
    (plan.newPhrase && !plan.newPhrase.done ? 60 : 0) +
    (plan.swap ? Math.max(0, SWAP_COUNT - plan.swap.done) * 20 : 0) +
    plan.sounds.filter((s) => !s.done).length * 6;
  return Math.max(1, Math.ceil(seconds / 60));
}

export function NextGoal({ stats }: { stats: Stats }) {
  const goal = GOALS.find((g) => stats.mastered < g.count) ?? GOALS.at(-1)!;
  return (
    <div className="goal">
      <p>
        次の目標：迷わず言える <b>{goal.count}</b> フレーズ
      </p>
      <progress max={goal.count} value={stats.mastered} aria-label="目標までの進み具合" />
      <p className="muted">
        いま {stats.mastered}（覚え始め {stats.learned}）
      </p>
    </div>
  );
}

export function Roadmap({ stats }: { stats: Stats }) {
  const next = GOALS.find((g) => stats.mastered < g.count);
  return (
    <section className="card">
      <h2>どこまで進むか</h2>
      <NextGoal stats={stats} />
      <ol className="roadmap">
        {GOALS.map((g) => (
          <li key={g.count} aria-current={g === next ? 'step' : undefined}>
            <b>
              {stats.mastered >= g.count ? '✓ ' : ''}
              {g.when}・{g.count}フレーズ
            </b>
            <span>{g.can}</span>
          </li>
        ))}
      </ol>
      <p className="muted">いまの教材は{phrases.length}フレーズです。残りは今後追加します。</p>
    </section>
  );
}

export function tomorrowText(events: Parameters<typeof planToday>[2], today: string): string {
  const plan = planToday(phrases, soundPairs, events, addDays(today, 1));
  const parts = [
    ...(plan.reviews.length ? [`復習${plan.reviews.length}つ`] : []),
    ...(plan.newPhrase ? ['新しい言葉1つ'] : []),
  ];
  return `明日：${parts.join('と') || '練習'}`;
}

/** その日の最初に、今日の分量と目標を見せる。 */
export function Start({ plan, onStart, onListen, onHelp }: {
  plan: Plan;
  onStart: () => void;
  onListen: () => void;
  onHelp: () => void;
}) {
  const { events, today } = useStore();
  const stats = computeStats(events, today);
  const rows: [string, string][] = [
    ...(plan.reviews.length ? [['復習', `${plan.reviews.length}つ`] as [string, string]] : []),
    ...(plan.newPhrase ? [['新しい言葉', '1つ'] as [string, string]] : []),
    ['入れ替え', `${SWAP_COUNT}回`],
    ['聞き分け', `${plan.sounds.length}問`],
  ];
  return (
    <>
      <div className="body start">
        <p className="day">{stats.totalDays + 1}日目</p>
        <h1>今日は約{minutesLeft(plan)}分</h1>
        <ol className="menu">
          {rows.map(([name, amount]) => (
            <li key={name}>
              <span>{name}</span>
              <b>{amount}</b>
            </li>
          ))}
        </ol>
        <p className="muted">最初の1つができれば、今日の記録がつきます。途中でやめても大丈夫です。</p>
        <NextGoal stats={stats} />
        <button className="link" onClick={onHelp}>
          使い方を見る
        </button>
      </div>
      <div className="actions">
        <button onClick={onListen}>🎧 耳だけで聞く</button>
        <button className="primary" onClick={onStart}>
          はじめる
        </button>
      </div>
    </>
  );
}
