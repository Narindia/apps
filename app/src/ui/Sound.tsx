import { useEffect, useRef, useState } from 'react';
import { canRecord, startRecording, type ActiveRecording } from '../audio/record';
import { speak } from '../audio/speech';
import { soundPairs } from '../core/content';
import type { SoundQuestion } from '../core/plan';
import type { SoundWord } from '../core/types';
import { deleteVoice, getVoice, putVoice } from '../data/db';
import { ReviewMark } from './common';
import { Todo } from './Help';
import { useStore } from './store';

type Voice = { data: ArrayBuffer; mime: string } | null;

function play(voice: Voice, text: string, onError: () => void) {
  if (!voice) return void speak(text);
  const url = URL.createObjectURL(new Blob([voice.data], { type: voice.mime }));
  const audio = new Audio(url);
  audio.onended = () => URL.revokeObjectURL(url);
  audio.play().catch(onError);
}

export function Sound({ question, position, total }: { question: SoundQuestion; position: number; total: number }) {
  const { add, voice } = useStore();
  const pair = soundPairs.find((p) => p.id === question.pairId)!;
  const target = question.answer;
  const [voices, setVoices] = useState<{ a: Voice; b: Voice }>({ a: null, b: null });
  const [chosen, setChosen] = useState<'a' | 'b' | null>(null);
  const [error, setError] = useState('');
  const ids = { a: `${pair.id}:a`, b: `${pair.id}:b` };

  useEffect(() => {
    let alive = true;
    Promise.all([getVoice(`${pair.id}:a`), getVoice(`${pair.id}:b`)]).then(
      ([a, b]) => alive && setVoices({ a: a ?? null, b: b ?? null }),
      () => {},
    );
    return () => {
      alive = false;
    };
  }, [pair.id]);

  // 片方だけだと声の違いで答えが分かるので、登録した声は2語そろってから使う。
  const useRegistered = Boolean(voices.a && voices.b);
  const registered = useRegistered ? voices[target] : null;
  const playable = voice !== 'none' || useRegistered;
  const correct = chosen === target;
  // 画面を進めるまで記録しない（答えの確認中に次の問題へ切り替わらないように）。
  const answer = () => add({ type: 'sound', pairId: pair.id, correct });
  const skipAll = () => {
    const rest = total - position + 1;
    add(...Array.from({ length: rest }, () => ({ type: 'sound' as const, pairId: pair.id, correct: null })));
  };

  return (
    <>
      <div className="body">
        <Todo>
          {chosen === null
            ? '耳の練習です。「▶ 音を聞く」を押して、聞こえた方の言葉を下から選びます。'
            : '下の「次へ」を押します。'}
        </Todo>
        <p className="label">
          聞き分け {position}/{total} <span className="badge">試験版</span>
        </p>
        <p className="muted">端末の声は、似た音を正しく出し分けないことがあります。</p>
        {playable ? (
          <button
            className="soft big"
            onClick={() =>
              play(registered, pair[target].hi, () => setError('再生できませんでした。もう一度押してください。'))
            }
          >
            ▶ 音を聞く{registered ? '（登録した声）' : ''}
          </button>
        ) : (
          <p className="notice">
            ヒンディー語の声がないため、この問題は出せません。知り合いの声を下で2語とも登録するか、とばしてください。
          </p>
        )}
        {error && <p className="notice">{error}</p>}
        <div className="choices">
          {(['a', 'b'] as const).map((key) => (
            <button
              key={key}
              disabled={!playable || chosen !== null}
              className={chosen !== null && key === target ? 'answer' : ''}
              onClick={() => setChosen(key)}
            >
              <Word word={pair[key]} />
              {chosen !== null && key === target && <span>✓ 正解</span>}
              {chosen === key && key !== target && <span>✕ 選んだ方</span>}
            </button>
          ))}
        </div>
        {chosen !== null && (
          <p className="instruction" role="status">
            {correct ? '聞き分けられました' : '聞き比べてみてください'}
          </p>
        )}
        <ReviewMark item={pair} />
        <details>
          <summary>知り合いの声を登録する</summary>
          <p className="muted">ヒンディー語を話す人に読んでもらいます。声はこの端末にだけ保存し、2語そろうと端末の声の代わりに使います。</p>
          {(['a', 'b'] as const).map((key) => (
            <Register
              key={key}
              wordId={ids[key]}
              word={pair[key]}
              voice={voices[key]}
              onChange={(v) => setVoices((prev) => ({ ...prev, [key]: v }))}
            />
          ))}
        </details>
      </div>
      <div className="actions">
        {chosen !== null ? (
          <button className="primary" onClick={answer}>
            次へ
          </button>
        ) : (
          <button onClick={skipAll}>聞き分けをとばして終わる</button>
        )}
      </div>
    </>
  );
}

function Word({ word }: { word: SoundWord }) {
  return (
    <>
      <span className="iast">{word.iast}</span>
      <span className="deva" lang="hi">
        {word.hi}
      </span>
      <span>{word.ja}</span>
    </>
  );
}

function Register(props: { wordId: string; word: SoundWord; voice: Voice; onChange: (v: Voice) => void }) {
  const [recording, setRecording] = useState(false);
  const [message, setMessage] = useState('');
  const active = useRef<ActiveRecording | null>(null);
  useEffect(() => () => active.current?.stop(), []);

  async function record() {
    setMessage('');
    try {
      const rec = await startRecording();
      active.current = rec;
      setRecording(true);
      const audio = await rec.result;
      setRecording(false);
      await putVoice(props.wordId, audio.data, audio.mime);
      props.onChange(audio);
      setMessage('登録しました');
    } catch {
      setRecording(false);
      setMessage('録音できませんでした。マイクの許可を確認してください。');
    }
  }

  if (!canRecord()) return <p className="muted">この端末では録音できません。</p>;
  return (
    <div className="register">
      <b>
        {props.word.iast}
        <span className="deva" lang="hi">
          {' '}
          {props.word.hi}
        </span>
      </b>
      <div className="row">
        {recording ? (
          <button className="soft recording" onClick={() => active.current?.stop()}>
            ■ 止める
          </button>
        ) : (
          <button className="soft" onClick={() => void record()}>
            ● {props.voice ? '録り直す' : '録音する'}
          </button>
        )}
        {props.voice && !recording && (
          <>
            <button className="soft" onClick={() => play(props.voice, props.word.hi, () => setMessage('再生できません'))}>
              ▶ 聞く
            </button>
            <button
              className="soft"
              onClick={() => {
                void deleteVoice(props.wordId).then(() => props.onChange(null));
                setMessage('');
              }}
            >
              削除
            </button>
          </>
        )}
      </div>
      {message && <p className="muted">{message}</p>}
    </div>
  );
}
