import { useEffect, useRef, useState } from 'react';
import { canRecord, preparePlayer, startRecording, type ActiveRecording } from '../audio/record';
import { RATE_NORMAL, RATE_SLOW, speak, stopSpeaking } from '../audio/speech';
import { phrases } from '../core/content';
import { cardStates } from '../core/schedule';
import type { Phrase, ReviewStatus, Utterance } from '../core/types';
import { addRecording, latestRecording, type Recording } from '../data/db';
import { useStore } from './store';

export const formOf = (u: Utterance, gender: 'm' | 'f' | null) => u.speaker_forms[gender ?? 'm'];

/** 3か月目までの表示：ローマ字を大きく、デーヴァナーガリーを小さく。 */
export function Hindi({ u }: { u: Utterance }) {
  const { settings } = useStore();
  const form = formOf(u, settings.gender);
  return (
    <div className="hindi">
      <p className="iast" lang="hi-Latn">
        {form.iast}
      </p>
      <p className="deva" lang="hi">
        {form.hi}
      </p>
      {settings.kana && <p className="kana">{form.kana}（目安）</p>}
    </div>
  );
}

export function PlayButtons({ text }: { text: string }) {
  const { voice } = useStore();
  if (voice === 'none') return <VoiceHelp />;
  return (
    <div className="row">
      <button className="soft" onClick={() => void speak(text, 'hi', RATE_NORMAL)}>
        ▶ 聞く
      </button>
      <button className="soft" onClick={() => void speak(text, 'hi', RATE_SLOW)}>
        ▶ ゆっくり
      </button>
    </div>
  );
}

export function VoiceHelp() {
  return (
    <details className="notice">
      <summary>ヒンディー語の声がありません（設定の手順）</summary>
      <p>声がなくても、ローマ字を読んで先に進めます。追加するには次の手順です。</p>
      <p>
        <b>iPhone</b>：設定 → アクセシビリティ → 読み上げコンテンツ → 声 → ヒンディー語 → 声をダウンロード
      </p>
      <p>
        <b>Android</b>：設定 → 「テキスト読み上げ」を検索 → Googleの音声サービス →
        音声データをインストール → ヒンディー語（インド）
      </p>
      <p>追加したら、アプリを一度閉じて開き直してください。</p>
    </details>
  );
}

/** 録音は任意。模範のあとに自分の声を続けて聞ける。 */
export function Recorder({ phraseId, model }: { phraseId: string; model: string }) {
  const [last, setLast] = useState<Recording | null>(null);
  const [state, setState] = useState<'idle' | 'starting' | 'recording'>('idle');
  const [message, setMessage] = useState('');
  const active = useRef<ActiveRecording | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    latestRecording(phraseId).then(
      (r) => mounted.current && setLast(r ?? null),
      () => {},
    );
    return () => {
      mounted.current = false;
      active.current?.stop();
    };
  }, [phraseId]);

  if (!canRecord()) return <p className="muted">この端末では録音できません。そのまま先に進めます。</p>;

  async function record() {
    setMessage('');
    setState('starting');
    stopSpeaking();
    try {
      const rec = await startRecording();
      active.current = rec;
      if (!mounted.current) return rec.stop();
      setState('recording');
      const audio = await rec.result;
      const saved = { phraseId, t: Date.now(), ...audio };
      await addRecording(saved).catch(() => setMessage('録音を保存できませんでした。'));
      if (mounted.current) {
        setLast(saved);
        setState('idle');
      }
    } catch {
      if (mounted.current) {
        setState('idle');
        setMessage('マイクが使えません。録音しなくても先に進めます。使う場合はブラウザの設定でマイクを許可してください。');
      }
    }
  }

  async function compare() {
    if (!last) return;
    const play = preparePlayer(last.data, last.mime);
    await speak(model);
    await play().catch(() => setMessage('再生できませんでした。もう一度押してください。'));
  }

  return (
    <div>
      <div className="row">
        {state === 'recording' ? (
          <button className="soft recording" onClick={() => active.current?.stop()}>
            ■ 録音を止める
          </button>
        ) : (
          <button className="soft" disabled={state === 'starting'} onClick={() => void record()}>
            ● 録音（任意）
          </button>
        )}
        {last && state === 'idle' && (
          <button className="soft" onClick={() => void compare()}>
            ▶ 模範→自分
          </button>
        )}
      </div>
      {message && (
        <p className="notice" role="status">
          {message}
        </p>
      )}
    </div>
  );
}

/** 人の確認が済んでいない教材の印と報告ボタン。 */
export function ReviewMark({ item }: { item: { id: string; review_status: ReviewStatus } }) {
  const { events, add } = useStore();
  if (item.review_status === 'native_checked') return null;
  // flag の phraseId には聞き分けの組のIDも入る。
  const flagged = events.some((e) => e.type === 'flag' && e.phraseId === item.id);
  return (
    <div className="mark">
      <span>{item.review_status === 'draft' ? '◇ 未確認' : '◇ AI確認のみ'}</span>
      <button className="link" disabled={flagged} onClick={() => add({ type: 'flag', phraseId: item.id })}>
        {flagged ? '記録しました' : '変だと思う'}
      </button>
    </div>
  );
}

/** 同じ共通点のフレーズを3つ覚えたら、2行で見せる。 */
export function PatternNote({ phrase }: { phrase: Phrase }) {
  const { events } = useStore();
  if (!phrase.pattern_note_ja) return null;
  const states = cardStates(events);
  const known = phrases.filter(
    (p) => p.pattern_note_ja === phrase.pattern_note_ja && (states.has(p.id) || p.id === phrase.id),
  );
  if (known.length < 3) return null;
  return <p className="pattern">{phrase.pattern_note_ja}</p>;
}
