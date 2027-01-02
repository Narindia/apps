import { useEffect, useRef, useState, type ReactNode } from 'react';
import { speak, stopSpeaking } from '../audio/speech';
import { phraseById, phrases } from '../core/content';
import { distractors, isQuizzable, newWords, partKana, shuffle } from '../core/lesson';
import { SWAP_COUNT, nextStep, swapItems, type Plan, type Step } from '../core/plan';
import { cardStates } from '../core/schedule';
import type { Grade, Part, Phrase, Utterance } from '../core/types';
import { PlayButtons, ReviewMark, formOf } from './common';
import { Blocks, Explain } from './Sentence';
import { useStore } from './store';

const known = (events: Parameters<typeof cardStates>[0]) => {
  const states = cardStates(events);
  return phrases.filter((p) => states.has(p.id));
};

/**
 * 1回のレッスン：復習 → 新しいことば → 文を作る → 声に出す → ことばを替える。
 * 画面には一度に1つの課題だけを出す。
 */
export function Lesson({ plan, onClose, onFinish }: { plan: Plan; onClose: () => void; onFinish: () => void }) {
  const { events, today } = useStore();
  const achieved = events.some((e) => e.day === today && (e.type === 'review' || e.type === 'new'));
  const current = nextStep(plan);
  // 記録した直後も、答えを見せ終わるまでは同じ課題を出し続ける。
  const [pinned, setStep] = useState<Step | null>(current);
  const [inner, setInner] = useState(0);
  // null にすると、記録を反映した次の描画で次の課題を取り込む。
  if (pinned === null) setStep(current);
  const step = pinned ?? current;
  const next = () => {
    stopSpeaking();
    setInner(0);
    setStep(null);
  };
  useEffect(() => {
    if (step.kind === 'done') onFinish();
  }, [step.kind, onFinish]);
  if (step.kind === 'done') return null;

  const total =
    plan.reviews.length + (plan.newPhrase ? NEW_WEIGHT : 0) + (plan.swap ? SWAP_COUNT : 0);
  const done =
    step.kind === 'review'
      ? step.position - 1
      : step.kind === 'new'
        ? plan.reviews.length + inner
        : plan.reviews.length + (plan.newPhrase ? NEW_WEIGHT : 0) + step.index;
  const phrase = phraseById.get(step.phraseId)!;

  return (
    <>
      <header className="lesson-head">
        <button className="close" onClick={onClose}>
          × やめる
        </button>
        <progress max={total} value={done} aria-label="レッスンの進み具合" />
      </header>
      {achieved && (
        <p className="achieved" role="status">
          ✓ 今日の記録はつきました。いつやめても残ります。
        </p>
      )}
      {step.kind === 'review' && <Review key={step.phraseId} phrase={phrase} step={step} onNext={next} />}
      {step.kind === 'new' && <NewPhrase key={step.phraseId} phrase={phrase} onProgress={setInner} onNext={next} />}
      {step.kind === 'swap' && <Swap key={step.index} phrase={phrase} index={step.index} onNext={next} />}
    </>
  );
}

const NEW_WEIGHT = 4;

/** 出題する日本語。アプリの指示と見分けられるようにする。 */
function Question({ ja }: { ja: string }) {
  return (
    <div className="question-card">
      <span>ヒンディー語でこう言いたい</span>
      <p className="ja">{ja}</p>
    </div>
  );
}

function Screen({ kind, title, children, actions }: {
  kind: string;
  title: string;
  children: ReactNode;
  actions: ReactNode;
}) {
  return (
    <>
      <div className="body">
        <p className="label">{kind}</p>
        <h1>{title}</h1>
        {children}
      </div>
      <div className="actions">{actions}</div>
    </>
  );
}

/** ことばを順に押して文を作り、その場で正誤を出す。 */
function Build({ kind, target, seed, onResult, onNext, retry, today: extra = [], base, speakAfter, explain }: {
  kind: string;
  target: Utterance;
  /** 今日すでに見せた語（おとりに使ってよい）。 */
  today?: Utterance[];
  /** 「ことばを替える」の元の文。 */
  base?: Phrase;
  /** 正誤のあと、声に出してから次へ進む。 */
  speakAfter?: boolean;
  seed: string;
  /** 正誤が決まったとき（押した「答え合わせ」の中で呼ぶ）。 */
  onResult?: (correct: boolean) => void;
  onNext: () => void;
  /** 間違えたら、作り直すこともできる。 */
  retry?: boolean;
  /** 答えのあとに文法を出す文。 */
  explain?: Phrase;
}) {
  const { settings, events } = useStore();
  const g = settings.gender;
  const [tiles] = useState(() => {
    // おとりは、習った語と今日見た語だけ。知らない語は混ぜない。
    const pool = [...known(events), ...extra];
    const all: Part[] = [...target.parts, ...distractors(target.parts, pool, 2, seed, g)];
    return shuffle(all, `${seed}:tiles`);
  });
  const [picked, setPicked] = useState<number[]>([]);
  const [result, setResult] = useState<boolean | null>(null);
  const [gaveUp, setGaveUp] = useState(false);
  const answer = target.parts.map((p) => partKana(p, g));
  const model = formOf(target, g).hi;
  const hiOf = (p: Part) => (g === 'f' ? (p.hi_f ?? p.hi) : p.hi);

  function check() {
    const correct = picked.map((i) => partKana(tiles[i]!, g)).join(' ') === answer.join(' ');
    setResult(correct);
    onResult?.(correct);
    void speak(model);
  }

  function reveal() {
    setGaveUp(true);
    setResult(false);
    onResult?.(false);
    void speak(model);
  }

  function again() {
    setPicked([]);
    setGaveUp(false);
    setResult(null);
  }

  const spokenLabel = `${settings.silent ? '心の中で' : '声に出して'}言った → 次へ`;

  return (
    <Screen
      kind={kind}
      title="ことばを順に押して、文を作る"
      actions={
        result === null ? (
          <>
            <button className="primary" disabled={!picked.length} onClick={check}>
              答え合わせ
            </button>
            <button onClick={reveal}>わからないので答えを見る</button>
          </>
        ) : (
          <div className={`feedback ${result ? 'ok' : 'ng'}`} role="status">
            <p>{result ? '✓ 正解' : `${gaveUp ? '答え：' : '✕ 正しくは'}「${answer.join(' ')}」`}</p>
            {speakAfter && <p className="say">{settings.silent ? '心の中で' : '声に出して'}1回言いましょう</p>}
            <button className="primary" onClick={onNext}>
              {speakAfter ? spokenLabel : '次へ'}
            </button>
            {!result && retry && <button onClick={again}>もう一度作る</button>}
          </div>
        )
      }
    >
      <Question ja={target.ja} />
      {base && result === null && (
        <div className="base">
          <p className="muted">
            もとの文「{base.ja}」＝{formOf(base, g).kana}
          </p>
        </div>
      )}
      {result === null ? (
        <>
          <div className="answer" aria-label="あなたの答え">
            {picked.map((i, at) => (
              <button key={i} className="tile" onClick={() => setPicked(picked.filter((_, k) => k !== at))}>
                {partKana(tiles[i]!, g)}
              </button>
            ))}
          </div>
          <div className="bank" aria-label="ことば">
            {tiles.map((p, i) => (
              <button
                key={i}
                className="tile"
                disabled={picked.includes(i)}
                onClick={() => {
                  setPicked([...picked, i]);
                  void speak(hiOf(p));
                }}
              >
                {partKana(p, g)}
              </button>
            ))}
          </div>
          <p className="muted">
            押した順に上に並びます。{tiles.length > target.parts.length && '使わないことばも混ざっています。'}
          </p>
        </>
      ) : (
        <>
          <Blocks u={target} base={base} />
          <PlayButtons text={model} />
          {explain && <Explain phrase={explain} u={target} />}
        </>
      )}
    </Screen>
  );
}

function Review({ phrase, step, onNext }: {
  phrase: Phrase;
  step: { position: number; total: number };
  onNext: () => void;
}) {
  const { add, settings, today } = useStore();
  return (
    <Build
      kind={`復習 ${step.position}/${step.total}`}
      target={phrase}
      explain={phrase}
      seed={`${today}:${phrase.id}`}
      onResult={(correct) =>
        add({ type: 'review', phraseId: phrase.id, grade: correct ? 'good' : 'again', silent: settings.silent })
      }
      onNext={onNext}
      speakAfter
    />
  );
}

type Stage = { name: 'word' | 'quiz'; index: number } | { name: 'build' | 'say' };

function NewPhrase({ phrase, onProgress, onNext }: {
  phrase: Phrase;
  onProgress: (n: number) => void;
  onNext: () => void;
}) {
  const { events, today } = useStore();
  const [words] = useState(() => newWords(phrase, known(events)));
  const [quiz] = useState(() => {
    const pool = [...known(events), phrase];
    const askable = words.filter((w) => isQuizzable(w) && distractors([w], pool, 1, 'x', null).length > 0);
    return shuffle(askable, `${today}:${phrase.id}`);
  });
  const [stage, setStage] = useState<Stage>(words.length ? { name: 'word', index: 0 } : { name: 'build' });

  const go = (s: Stage) => {
    stopSpeaking();
    setStage(s);
    onProgress({ word: 0, quiz: 1, build: 2, say: 3 }[s.name]);
  };

  if (stage.name === 'word') {
    const last = stage.index === words.length - 1;
    return (
      <WordCard
        key={stage.index}
        word={words[stage.index]!}
        phrase={phrase}
        position={`${stage.index + 1}/${words.length}`}
        onNext={() =>
          go(!last ? { name: 'word', index: stage.index + 1 } : quiz.length ? { name: 'quiz', index: 0 } : { name: 'build' })
        }
      />
    );
  }
  if (stage.name === 'quiz') {
    const last = stage.index === quiz.length - 1;
    return (
      <Quiz
        key={stage.index}
        word={quiz[stage.index]!}
        phrase={phrase}
        seed={`${today}:${phrase.id}:${stage.index}`}
        onNext={() => go(last ? { name: 'build' } : { name: 'quiz', index: stage.index + 1 })}
      />
    );
  }
  if (stage.name === 'build') {
    return (
      <Build
        kind="新しい文"
        target={phrase}
        explain={phrase}
        today={[phrase]}
        seed={`${today}:${phrase.id}:new`}
        retry
        onNext={() => go({ name: 'say' })}
      />
    );
  }
  return <Say phrase={phrase} onNext={onNext} />;
}

function WordCard({ word, phrase, position, onNext }: {
  word: Part;
  phrase: Utterance;
  position: string;
  onNext: () => void;
}) {
  const { settings, voice } = useStore();
  const hi = settings.gender === 'f' ? (word.hi_f ?? word.hi) : word.hi;
  const spoken = useRef(false);

  useEffect(() => {
    if (voice !== 'ready' || spoken.current) return;
    spoken.current = true;
    void speak(hi);
  }, [hi, voice]);

  return (
    <Screen
      kind={`新しいことば ${position}`}
      title={voice === 'none' ? 'カタカナを読んで言う' : '聞いて、まねして言う'}
      actions={
        <button className="primary" onClick={onNext}>
          次へ
        </button>
      }
    >
      <div className="word">
        <p className="kana-big">{partKana(word, settings.gender)}</p>
        <p className="meaning">{word.ja}</p>
        <p className="pos-line">
          <span>{word.pos}</span>
          {word.note}
        </p>
        <p className="deva" lang="hi">
          {hi}
        </p>
        {settings.romaji && <p lang="hi-Latn">{settings.gender === 'f' ? (word.iast_f ?? word.iast) : word.iast}</p>}
      </div>
      <PlayButtons text={hi} />
      <p className="muted">このあと「{phrase.ja}」という文で使います。</p>
    </Screen>
  );
}

function Quiz({ word, phrase, seed, onNext }: { word: Part; phrase: Phrase; seed: string; onNext: () => void }) {
  const { settings, events } = useStore();
  const g = settings.gender;
  const [choices] = useState(() =>
    shuffle([word, ...distractors([word], [...known(events), phrase], 2, seed, g)], `${seed}:c`),
  );
  const [chosen, setChosen] = useState<Part | null>(null);
  const correct = chosen === word;
  return (
    <Screen
      kind="ことばを確かめる"
      title={`「${word.ja}」はどれ？`}
      actions={
        chosen && (
          <div className={`feedback ${correct ? 'ok' : 'ng'}`} role="status">
            <p>{correct ? '✓ 正解' : `✕ 正しくは「${partKana(word, g)}」`}</p>
            <button className="primary" onClick={onNext}>
              次へ
            </button>
          </div>
        )
      }
    >
      <div className="choices">
        {choices.map((c, i) => (
          <button
            key={i}
            className="tile"
            disabled={chosen !== null}
            aria-pressed={chosen === c}
            onClick={() => {
              setChosen(c);
              void speak(g === 'f' ? (c.hi_f ?? c.hi) : c.hi);
            }}
          >
            {partKana(c, g)}
          </button>
        ))}
      </div>
    </Screen>
  );
}

/** 日本語だけを見て声に出し、答えを見て自分で判定する。 */
function Say({ phrase, onNext }: { phrase: Phrase; onNext: () => void }) {
  const { add, settings } = useStore();
  const [shown, setShown] = useState(false);
  const model = formOf(phrase, settings.gender).hi;
  const grade = (g: Grade) => {
    add({ type: 'new', phraseId: phrase.id, grade: g, silent: settings.silent });
    onNext();
  };
  return (
    <Screen
      kind="声に出す"
      title={shown ? '思い出して言えましたか？' : `思い出して、${settings.silent ? '心の中で' : '声に出して'}言う`}
      actions={
        shown ? (
          <div className="row">
            <button onClick={() => grade('again')}>まだ言えない</button>
            <button className="primary" onClick={() => grade('good')}>
              言えた
            </button>
          </div>
        ) : (
          <button
            className="primary"
            onClick={() => {
              setShown(true);
              void speak(model);
            }}
          >
            答えを見る
          </button>
        )
      }
    >
      <Question ja={phrase.ja} />
      {shown && (
        <>
          <Answer u={phrase} />
          <PlayButtons text={model} />
          <Blocks u={phrase} />
          <Explain phrase={phrase} />
          <ReviewMark item={phrase} />
        </>
      )}
    </Screen>
  );
}

function Answer({ u }: { u: Utterance }) {
  const { settings } = useStore();
  const form = formOf(u, settings.gender);
  return (
    <div className="hindi">
      <p className="kana-big">{form.kana}</p>
      {settings.romaji && <p lang="hi-Latn">{form.iast}</p>}
      <p className="deva" lang="hi">
        {form.hi}
      </p>
    </div>
  );
}

function Swap({ phrase, index, onNext }: { phrase: Phrase; index: number; onNext: () => void }) {
  const { add, settings, today, events } = useStore();
  const items = swapItems(phrase);
  const item = items[index % items.length]!;
  const seen = [phrase, ...items.slice(0, index)];
  // 出題の前に、まだ見ていない語をカードで教える。
  const [words] = useState(() => newWords(item, [...known(events), ...seen]));
  const [at, setAt] = useState(0);
  const kind = `ことばを替える ${index + 1}/${SWAP_COUNT}`;
  if (at < words.length) {
    return (
      <WordCard
        key={at}
        word={words[at]!}
        phrase={item}
        position={`${at + 1}/${words.length}`}
        onNext={() => {
          stopSpeaking();
          setAt(at + 1);
        }}
      />
    );
  }
  return (
    <Build
      kind={kind}
      target={item}
      explain={phrase}
      base={phrase}
      today={[...seen, item]}
      seed={`${today}:${phrase.id}:${index}`}
      onResult={() => add({ type: 'swap', phraseId: phrase.id, index, silent: settings.silent })}
      onNext={onNext}
      speakAfter
    />
  );
}
