import { useEffect, useState } from 'react';

const synth = () => (typeof window !== 'undefined' ? window.speechSynthesis : undefined);

/** 端末に入っている声だけを使う（通信が必要な声は使わない）。 */
export function findVoice(lang: 'hi' | 'ja'): SpeechSynthesisVoice | null {
  const re = new RegExp(`^${lang}([-_]|$)`, 'i');
  return synth()?.getVoices().find((v) => re.test(v.lang) && v.localService !== false) ?? null;
}

export type VoiceState = 'loading' | 'ready' | 'none';

export function useHindiVoice(): VoiceState {
  const [state, setState] = useState<VoiceState>(() => (findVoice('hi') ? 'ready' : synth() ? 'loading' : 'none'));
  useEffect(() => {
    const s = synth();
    if (!s) return;
    const check = () => {
      if (findVoice('hi')) setState('ready');
      else if (s.getVoices().length) setState('none');
    };
    check();
    s.addEventListener?.('voiceschanged', check);
    // 声の一覧が空のまま通知が来ない端末がある。
    const timer = setTimeout(() => setState(findVoice('hi') ? 'ready' : 'none'), 1500);
    return () => {
      s.removeEventListener?.('voiceschanged', check);
      clearTimeout(timer);
    };
  }, []);
  return state;
}

export const RATE_NORMAL = 0.95;
export const RATE_SLOW = 0.6;

/** 読み上げる。ヒンディー語の声がなければ何もしない。終了・失敗・時間切れで解決する。 */
export function speak(text: string, lang: 'hi' | 'ja' = 'hi', rate = RATE_NORMAL): Promise<void> {
  const s = synth();
  const voice = findVoice(lang);
  if (!s || (lang === 'hi' && !voice)) return Promise.resolve();
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'hi' ? 'hi-IN' : 'ja-JP';
    if (voice) u.voice = voice;
    u.rate = rate;
    // end イベントが来ない端末があるので時間切れも用意する。
    const timer = setTimeout(done, 4000 + (text.length * 300) / rate);
    function done() {
      clearTimeout(timer);
      resolve();
    }
    u.onend = done;
    u.onerror = done;
    s.cancel();
    s.speak(u);
  });
}

export const stopSpeaking = () => synth()?.cancel();
