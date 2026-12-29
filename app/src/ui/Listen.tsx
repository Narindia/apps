import { useEffect, useRef, useState } from 'react';
import { speak, stopSpeaking } from '../audio/speech';
import { phrases } from '../core/content';
import { cardStates } from '../core/schedule';
import type { Phrase } from '../core/types';
import { Hindi, VoiceHelp, formOf } from './common';
import { useStore } from './store';

/** 耳だけモード：日本語 → 4秒 → ヒンディー語×2 を繰り返す。 */
export function Listen({ onClose }: { onClose: () => void }) {
  const { events, settings, voice, add } = useStore();
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState<Phrase | null>(null);
  const [wake, setWake] = useState<'on' | 'unavailable' | null>(null);
  const run = useRef(0);
  const position = useRef(0);
  const states = cardStates(events);
  const learned = phrases.filter((p) => states.has(p.id));
  const list = learned.length ? learned : phrases.slice(0, 3);

  useEffect(() => {
    if (!playing) return;
    let lock: WakeLockSentinel | null = null;
    let alive = true;
    const request = async () => {
      if (document.hidden) return;
      try {
        if (!navigator.wakeLock) throw new Error('unsupported');
        lock = await navigator.wakeLock.request('screen');
        if (!alive) return void lock.release();
        setWake('on');
      } catch {
        if (alive) setWake('unavailable');
      }
    };
    void request();
    const onVisibility = () => void request();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', onVisibility);
      void lock?.release();
    };
  }, [playing]);

  useEffect(
    () => () => {
      run.current += 1;
      stopSpeaking();
    },
    [],
  );

  async function start() {
    const id = ++run.current;
    const stopped = () => run.current !== id;
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    setPlaying(true);
    while (!stopped()) {
      const phrase = list[position.current % list.length]!;
      const hi = formOf(phrase, settings.gender).hi;
      const began = Date.now();
      setCurrent(phrase);
      await speak(phrase.ja, 'ja', 1);
      for (const [pause, text] of [
        [4000, hi],
        [1200, hi],
      ] as const) {
        if (stopped()) return;
        await wait(pause);
        if (stopped()) return;
        await speak(text);
      }
      if (stopped()) return;
      // 端末が止まっていた時間まで「聞いた時間」に入れない。
      add({ type: 'listen', ms: Math.min(Date.now() - began, 60_000) });
      position.current += 1;
      await wait(1500);
    }
  }

  function stop() {
    run.current += 1;
    stopSpeaking();
    setPlaying(false);
    setWake(null);
  }

  return (
    <main className="screen">
      <div className="body">
        <p className="label">耳だけモード</p>
        <p>日本語 → 4秒 → ヒンディー語2回。間の4秒で言ってみてください。</p>
        {!learned.length && <p className="muted">まだ覚えたフレーズがないので、最初の3つを流します。</p>}
        {voice === 'none' && <VoiceHelp />}
        {current && playing && (
          <>
            <p className="ja">{current.ja}</p>
            <Hindi u={current} />
          </>
        )}
        {wake === 'on' && <p className="muted">再生中は画面が消えないようにしています。</p>}
        {wake === 'unavailable' && (
          <p className="notice">
            この端末では画面が消えるのを止められません。端末の自動ロックを長めに設定してください。画面が消えると再生が止まることがあります。
          </p>
        )}
      </div>
      <div className="actions">
        {playing ? (
          <button className="primary" onClick={stop}>
            停止
          </button>
        ) : (
          <button className="primary" disabled={voice !== 'ready'} onClick={() => void start()}>
            {voice === 'loading' ? '声を準備しています' : '再生する'}
          </button>
        )}
        <button
          onClick={() => {
            stop();
            onClose();
          }}
        >
          今日の画面に戻る
        </button>
      </div>
    </main>
  );
}
