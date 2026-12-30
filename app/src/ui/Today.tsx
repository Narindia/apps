import { useEffect, useRef, useState } from 'react';
import { speak, stopSpeaking } from '../audio/speech';
import { phraseById, phrases, sceneById, soundPairs } from '../core/content';
import { SWAP_COUNT, nextStep, planToday, swapItems, type Plan, type Step } from '../core/plan';
import type { Grade, Phrase } from '../core/types';
import { Done } from './Done';
import { Hindi, PatternNote, PlayButtons, Recorder, ReviewMark, formOf } from './common';
import { Help, Todo } from './Help';
import { Start, minutesLeft } from './Overview';
import { FirstBasics, Grammar, Parts } from './Sentence';
import { Listen } from './Listen';
import { Sound } from './Sound';
import { useStore } from './store';

export function Today() {
  const { events, today, add } = useStore();
  const [listening, setListening] = useState(false);
  const [finished, setFinished] = useState(false);
  const [sheet, setSheet] = useState<'help' | 'grammar' | null>(null);
  const [basicsSeen, setBasicsSeen] = useState(false);
  const [begun, setBegun] = useState(false);
  const [session] = useState(() => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`);
  const started = useRef(false);
  const hidden = useRef(0);
  const plan = planToday(phrases, soundPairs, events, today);
  const step = nextStep(plan);
  const achieved = events.some((e) => e.day === today && (e.type === 'review' || e.type === 'new'));

  // 学習時間：開いた時刻と操作の時刻を残す。画面を離れたら区切る。
  useEffect(() => {
    if (!started.current) {
      started.current = true;
      add({ type: 'tap', session: `${session}-0` });
    }
    const onVisibility = () => {
      if (document.hidden) hidden.current += 1;
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [add, session]);

  if (listening) return <Listen onClose={() => setListening(false)} />;

  const listen = () => {
    stopSpeaking();
    setListening(true);
  };

  const showDone = finished || step.kind === 'done';
  // まだ1つも覚えていない人には、最初の単語の前に文のしくみを見せる。
  const beginner = !events.some((e) => e.type === 'new');

  return (
    <main
      className="screen"
      onClickCapture={(e) => {
        if ((e.target as HTMLElement).closest('button')) add({ type: 'tap', session: `${session}-${hidden.current}` });
      }}
    >
      {sheet === 'help' ? (
        <Help onClose={() => setSheet(null)} />
      ) : sheet === 'grammar' ? (
        <Grammar onClose={() => setSheet(null)} />
      ) : showDone ? (
        <Done onListen={listen} onContinue={step.kind === 'done' ? undefined : () => setFinished(false)} />
      ) : !begun ? (
        <Start
          plan={plan}
          step={step}
          onStart={() => setBegun(true)}
          onListen={listen}
          onHelp={() => setSheet('help')}
          onGrammar={() => setSheet('grammar')}
        />
      ) : beginner && !basicsSeen ? (
        <FirstBasics onDone={() => setBasicsSeen(true)} />
      ) : (
        <>
          <Progress plan={plan} step={step} onOverview={() => setBegun(false)} onGrammar={() => setSheet('grammar')} />
          {achieved && (
            <div className="achieved" role="status">
              <span>今日の記録はつきました。いつでもやめられます。</span>
              <button className="link" onClick={() => setFinished(true)}>
                やめる
              </button>
            </div>
          )}
          <StepCard key={stepKey(step)} step={step} />
        </>
      )}
    </main>
  );
}

/** 今どこにいるか：何番目か、残り時間、それぞれの件数。 */
function Progress(props: { plan: Plan; step: Step; onOverview: () => void; onGrammar: () => void }) {
  const { plan, step } = props;
  const count = (done: number, total: number) => `${Math.min(done + 1, total)}/${total}`;
  const parts: { kind: Step['kind']; name: string; done: number; total: number }[] = [
    { kind: 'review', name: '復習', done: plan.reviews.filter((r) => r.done).length, total: plan.reviews.length },
    { kind: 'new', name: '新しい', done: plan.newPhrase?.done ? 1 : 0, total: plan.newPhrase ? 1 : 0 },
    { kind: 'swap', name: '入れ替え', done: plan.swap?.done ?? 0, total: plan.swap ? SWAP_COUNT : 0 },
    { kind: 'sound', name: '聞き分け', done: plan.sounds.filter((s) => s.done).length, total: plan.sounds.length },
  ];
  const shown = parts.filter((p) => p.total > 0);
  const now = shown.findIndex((p) => p.kind === step.kind);
  return (
    <header className="where">
      <div className="where-line">
        <b>
          {shown.length}つ中{now + 1}つ目
        </b>
        <span>あと約{minutesLeft(plan)}分</span>
        <button className="link push" onClick={props.onGrammar}>
          文のしくみ
        </button>
        <button className="link" onClick={props.onOverview}>
          全体を見る
        </button>
      </div>
      <ol className="progress" aria-label="今日の進み具合">
        {shown.map((p, i) => (
          <li key={p.kind} className={p.done >= p.total ? 'done' : ''} aria-current={i === now ? 'step' : undefined}>
            {p.done >= p.total ? '✓ ' : ''}
            {p.name}
            {p.kind !== 'new' && ` ${i === now ? count(p.done, p.total) : p.total}`}
          </li>
        ))}
      </ol>
    </header>
  );
}

function stepKey(step: Step) {
  if (step.kind === 'review') return `review-${step.phraseId}`;
  if (step.kind === 'new') return `new-${step.phraseId}`;
  if (step.kind === 'swap') return `swap-${step.index}`;
  if (step.kind === 'sound') return `sound-${step.question.pairId}`;
  return 'done';
}

function StepCard({ step }: { step: Step }) {
  if (step.kind === 'sound') return <Sound {...step} />;
  if (step.kind === 'done') return null;
  const phrase = phraseById.get(step.phraseId)!;
  if (step.kind === 'review') return <Review phrase={phrase} />;
  if (step.kind === 'new') return <NewPhrase phrase={phrase} />;
  return <Swap phrase={phrase} index={step.index} />;
}

function Prompt({ phrase, ja, label }: { phrase: Phrase; ja: string; label?: string }) {
  return (
    <>
      <p className="label">
        {label && `${label}・`}
        {sceneById.get(phrase.scene)?.name_ja}
      </p>
      <p className="ja">{ja}</p>
    </>
  );
}

function GradeButtons({ onGrade }: { onGrade: (g: Grade) => void }) {
  return (
    <>
      <p className="ask">自分で判定（「言えない」は明日また）</p>
      <div className="grades">
      <button onClick={() => onGrade('again')}>言えない</button>
      <button onClick={() => onGrade('hard')}>迷った</button>
      <button className="primary" onClick={() => onGrade('good')}>
        言えた
      </button>
      </div>
    </>
  );
}

function useAnswer(phrase: Phrase) {
  const { settings } = useStore();
  const [shown, setShown] = useState(false);
  const show = () => {
    setShown(true);
    // タップの中で呼ぶので、iPhoneでも自動で鳴らせる。
    void speak(formOf(phrase, settings.gender).hi);
  };
  return [shown, show] as const;
}

function Review({ phrase }: { phrase: Phrase }) {
  const { add, settings } = useStore();
  const [shown, show] = useAnswer(phrase);
  const model = formOf(phrase, settings.gender).hi;
  return (
    <>
      <div className="body">
        <Todo speaking>
          {shown ? '聞いて確かめて、下の3つから選ぶ' : `${settings.silent ? '心の中で' : '声に出して'}言う → 答え合わせ`}
        </Todo>
        <Prompt phrase={phrase} ja={phrase.ja} />
        {shown ? (
          <>
            <Hindi u={phrase} />
            <PlayButtons text={model} />
            <Parts u={phrase} />
            <PatternNote phrase={phrase} />
            <Recorder phraseId={phrase.id} model={model} />
            <ReviewMark item={phrase} />
          </>
        ) : null}
      </div>
      <div className="actions">
        {shown ? (
          <GradeButtons
            onGrade={(grade) => add({ type: 'review', phraseId: phrase.id, grade, silent: settings.silent })}
          />
        ) : (
          <button className="primary" onClick={show}>
            答え合わせ
          </button>
        )}
      </div>
    </>
  );
}

function NewPhrase({ phrase }: { phrase: Phrase }) {
  const { add, settings, voice } = useStore();
  const [stage, setStage] = useState<'listen' | 'mimic' | 'recall'>('listen');
  const [shown, show] = useAnswer(phrase);
  const model = formOf(phrase, settings.gender).hi;

  useEffect(() => {
    if (voice === 'ready') void speak(model);
  }, [model, voice]);

  const aloud = settings.silent ? '心の中で' : '声に出して';
  const todo = {
    listen: '「▶ 聞く」で音を聞く',
    mimic: `まねて、${aloud}2回言う`,
    recall: shown ? '聞いて確かめて、下の3つから選ぶ' : `見ないで、${aloud}言う → 答え合わせ`,
  }[stage];

  return (
    <>
      <div className="body">
        <Todo speaking>{todo}</Todo>
        <Prompt
          phrase={phrase}
          ja={phrase.ja}
          label={`新しいフレーズ：${{ listen: '1/3 聞く', mimic: '2/3 まねる', recall: '3/3 見ないで言う' }[stage]}`}
        />
        {(stage !== 'recall' || shown) && (
          <>
            <Hindi u={phrase} />
            <PlayButtons text={model} />
            {stage === 'mimic' && <Recorder phraseId={phrase.id} model={model} />}
            <Parts u={phrase} />
            <PatternNote phrase={phrase} />
          </>
        )}
        {stage !== 'recall' && <ReviewMark item={phrase} />}
      </div>
      <div className="actions">
        {stage === 'listen' && (
          <button
            className="primary"
            onClick={() => {
              setStage('mimic');
              void speak(model);
            }}
          >
            次へ：まねして言う
          </button>
        )}
        {stage === 'mimic' && (
          <button
            className="primary"
            onClick={() => {
              stopSpeaking();
              setStage('recall');
            }}
          >
            次へ：見ないで言う
          </button>
        )}
        {stage === 'recall' &&
          (shown ? (
            <GradeButtons
              onGrade={(grade) => add({ type: 'new', phraseId: phrase.id, grade, silent: settings.silent })}
            />
          ) : (
            <button className="primary" onClick={show}>
              答え合わせ
            </button>
          ))}
      </div>
    </>
  );
}

function Swap({ phrase, index }: { phrase: Phrase; index: number }) {
  const { add, settings } = useStore();
  const items = swapItems(phrase);
  const item = items[index % items.length]!;
  const [shown, setShown] = useState(false);
  const model = formOf(item, settings.gender).hi;
  return (
    <>
      <div className="body">
        <Todo speaking>
          {shown
            ? 'まねてもう一度言う →「言い終えた」'
            : `${item === phrase ? '覚えた文を' : '一部を変えて'}${settings.silent ? '心の中で' : '声に出して'}言う → 答え合わせ`}
        </Todo>
        <Prompt phrase={phrase} ja={item.ja} />
        {item !== phrase && (
          <p className="muted">
            ヒント（覚えた文）：{formOf(phrase, settings.gender).iast}＝{phrase.ja}
          </p>
        )}
        {shown && (
          <>
            <Hindi u={item} />
            <PlayButtons text={model} />
            <Parts u={item} base={phrase} />
            <ReviewMark item={phrase} />
          </>
        )}
      </div>
      <div className="actions">
        {shown ? (
          <button
            className="primary"
            onClick={() => add({ type: 'swap', phraseId: phrase.id, index, silent: settings.silent })}
          >
            言い終えた
          </button>
        ) : (
          <button
            className="primary"
            onClick={() => {
              setShown(true);
              void speak(model);
            }}
          >
            答え合わせ
          </button>
        )}
      </div>
    </>
  );
}
