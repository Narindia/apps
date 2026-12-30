import { phrases, soundPairs } from '../core/content';
import { addDays } from '../core/day';
import type { Settings } from '../core/events';
import { SWAP_COUNT, planToday, type Plan, type Step } from '../core/plan';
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

const ROUTINE: { kind: Step['kind']; name: string; what: string }[] = [
  { kind: 'review', name: '復習', what: '前に覚えた文を、日本語を見て言う' },
  { kind: 'new', name: '新しい文', what: '1つだけ。意味と組み立てを見て、まねる' },
  { kind: 'swap', name: '入れ替え', what: '覚えた文の語を替えて、別の文を作る' },
  { kind: 'sound', name: '聞き分け', what: '日本語にない音の違いに耳を慣らす' },
];

const ANCHORS: [Settings['anchor'], string][] = [
  ['morning', '朝の飲み物のあと'],
  ['commute', '移動中'],
  ['night', '寝る前'],
];

/** 全体像：毎日やること、今日の状況、次にやること、目標。 */
export function Start({ plan, step, onStart, onListen, onHelp, onGrammar }: {
  plan: Plan;
  step: Step;
  onStart: () => void;
  onListen: () => void;
  onHelp: () => void;
  onGrammar: () => void;
}) {
  const { events, today, settings, setSettings } = useStore();
  const stats = computeStats(events, today);
  const studied = stats.days.has(today);
  const started = events.some((e) => e.day === today && ['review', 'new', 'swap', 'sound'].includes(e.type));
  const status: Record<string, { amount: string; done: boolean }> = {
    review: { amount: plan.reviews.length ? `${plan.reviews.length}つ` : 'なし', done: plan.reviews.every((r) => r.done) },
    new: { amount: plan.newPhrase ? '1つ' : 'お休み', done: plan.newPhrase?.done ?? true },
    swap: { amount: `${SWAP_COUNT}回`, done: (plan.swap?.done ?? 0) >= SWAP_COUNT },
    sound: { amount: `${plan.sounds.length}問`, done: plan.sounds.every((s) => s.done) },
  };
  const next = ROUTINE.find((r) => r.kind === step.kind);
  return (
    <>
      <div className="body">
        <p className="day">
          {stats.totalDays + (studied ? 0 : 1)}日目・あと約{minutesLeft(plan)}分
        </p>
        <h1>毎日5分、この順にやります</h1>
        <ol className="menu">
          {ROUTINE.map((r) => {
            const s = status[r.kind]!;
            const empty = s.amount === 'なし' || s.amount === 'お休み';
            const now = r.kind === step.kind;
            return (
              <li key={r.kind} aria-current={now ? 'step' : undefined} className={empty ? 'empty' : ''}>
                <div>
                  <b>{r.name}</b>
                  <span>{r.what}</span>
                </div>
                <em>{empty ? s.amount : s.done ? '✓ 済' : now ? `次はここ ${s.amount}` : s.amount}</em>
              </li>
            );
          })}
        </ol>
        <p className="muted">最初の1つで今日の記録がつきます。途中でやめても続きから始まります。</p>
        <fieldset>
          <legend>いつやるか決めておくと続きます</legend>
          <div className="row">
            {ANCHORS.map(([value, label]) => (
              <button
                key={value}
                className="chip"
                aria-pressed={settings.anchor === value}
                onClick={() => setSettings({ anchor: settings.anchor === value ? '' : value })}
              >
                {settings.anchor === value ? '✓ ' : ''}
                {label}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="row">
          <button className="soft" onClick={onGrammar}>
            文のしくみ
          </button>
          <button className="soft" onClick={onHelp}>
            使い方
          </button>
        </div>
        <NextGoal stats={stats} />
      </div>
      <div className="actions">
        <button onClick={onListen}>🎧 耳だけで聞く</button>
        <button className="primary" onClick={onStart}>
          {started ? `つづきから：${next?.name}` : `はじめる：${next?.name}`}
        </button>
      </div>
    </>
  );
}
