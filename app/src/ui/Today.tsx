import { useEffect, useRef, useState } from 'react';
import { speak, stopSpeaking } from '../audio/speech';
import { phraseById, phrases, sceneById, soundPairs } from '../core/content';
import { nextStep, planToday, swapItems, type Step } from '../core/plan';
import type { Grade, Phrase } from '../core/types';
import { Done } from './Done';
import { Hindi, PatternNote, PlayButtons, Recorder, ReviewMark, formOf } from './common';
import { Listen } from './Listen';
import { Sound } from './Sound';
import { useStore } from './store';

export function Today() {
  const { events, settings, today, add, setSettings } = useStore();
  const [listening, setListening] = useState(false);
  const [finished, setFinished] = useState(false);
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

  const showDone = finished || step.kind === 'done';

  return (
    <main
      className="screen"
      onClickCapture={(e) => {
        if ((e.target as HTMLElement).closest('button')) add({ type: 'tap', session: `${session}-${hidden.current}` });
      }}
    >
      {showDone ? (
        <Done onContinue={step.kind === 'done' ? undefined : () => setFinished(false)} />
      ) : (
        <>
          <header className="toolbar">
            <button
              className="chip"
              aria-pressed={settings.silent}
              onClick={() => setSettings({ silent: !settings.silent })}
            >
              {settings.silent ? '✓ ' : ''}心の中で言う
            </button>
            <button
              className="chip"
              onClick={() => {
                stopSpeaking();
                setListening(true);
              }}
            >
              🎧 耳だけ
            </button>
          </header>
          {achieved && (
            <div className="achieved" role="status">
              <span>✓ 今日の分は完了</span>
              <button className="link" onClick={() => setFinished(true)}>
                ここまでにする
              </button>
            </div>
          )}
          <StepCard key={stepKey(step)} step={step} />
        </>
      )}
    </main>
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
  if (step.kind === 'review') return <Review phrase={phrase} label={`復習 ${step.position}/${step.total}`} />;
  if (step.kind === 'new') return <NewPhrase phrase={phrase} />;
  return <Swap phrase={phrase} index={step.index} />;
}

function Prompt({ phrase, ja, label }: { phrase: Phrase; ja: string; label: string }) {
  return (
    <>
      <p className="label">
        {label}・{sceneById.get(phrase.scene)?.name_ja}
      </p>
      <p className="ja">{ja}</p>
    </>
  );
}

function GradeButtons({ onGrade }: { onGrade: (g: Grade) => void }) {
  return (
    <div className="grades">
      <button onClick={() => onGrade('again')}>言えない</button>
      <button onClick={() => onGrade('hard')}>迷った</button>
      <button className="primary" onClick={() => onGrade('good')}>
        言えた
      </button>
    </div>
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

function Review({ phrase, label }: { phrase: Phrase; label: string }) {
  const { add, settings } = useStore();
  const [shown, show] = useAnswer(phrase);
  const model = formOf(phrase, settings.gender).hi;
  return (
    <>
      <div className="body">
        <Prompt phrase={phrase} ja={phrase.ja} label={label} />
        {shown ? (
          <>
            <Hindi u={phrase} />
            <PlayButtons text={model} />
            <Recorder phraseId={phrase.id} model={model} />
            <PatternNote phrase={phrase} />
            <ReviewMark phrase={phrase} />
          </>
        ) : (
          <p className="instruction">
            {settings.silent ? 'ヒンディー語で、心の中で言ってみてください' : 'ヒンディー語で、声に出してみてください'}
          </p>
        )}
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

  return (
    <>
      <div className="body">
        <Prompt
          phrase={phrase}
          ja={phrase.ja}
          label={`新しいフレーズ：${{ listen: '聞く', mimic: 'まねる', recall: '見ないで言う' }[stage]}`}
        />
        {stage !== 'recall' || shown ? (
          <>
            <Hindi u={phrase} />
            <PlayButtons text={model} />
          </>
        ) : (
          <p className="instruction">
            {settings.silent ? '見ないで、心の中で言ってください' : '見ないで、声に出して言ってください'}
          </p>
        )}
        {stage === 'mimic' && (
          <>
            <p className="instruction">
              {settings.silent ? '音をまねて、心の中で2回' : '音をまねて、声に出して2回'}
            </p>
            <Recorder phraseId={phrase.id} model={model} />
          </>
        )}
        {shown && <PatternNote phrase={phrase} />}
        {stage !== 'recall' && <ReviewMark phrase={phrase} />}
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
            まねる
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
            見ないで言う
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
        <Prompt phrase={phrase} ja={item.ja} label={`入れ替え ${index + 1}/3`} />
        <p className="muted">元の形：{formOf(phrase, settings.gender).iast}</p>
        {shown ? (
          <>
            <Hindi u={item} />
            <PlayButtons text={model} />
            <ReviewMark phrase={phrase} />
          </>
        ) : (
          <p className="instruction">
            {settings.silent ? '一部を入れ替えて、心の中で言ってください' : '一部を入れ替えて、声に出してください'}
          </p>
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
