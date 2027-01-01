import { useState } from 'react';
import { speak } from '../audio/speech';
import { phrases as allPhrases, sceneById, scenes } from '../core/content';
import { conversationPrompt } from '../core/conversation';
import { diffDays, learningDay } from '../core/day';
import { cardStates } from '../core/schedule';
import { weeklyPhrase } from '../core/stats';
import type { Phrase } from '../core/types';
import { formOf } from './common';
import { useStore } from './store';

export function WeeklyPhrase({ phrases }: { phrases: Phrase[] }) {
  const { events, today, settings, voice, add } = useStore();
  const phrase = weeklyPhrase(phrases, events, today);
  if (!phrase) return null;
  const form = formOf(phrase, settings.gender);
  const recorded = events.some((e) => e.type === 'realuse' && e.phraseId === phrase.id && e.day === today);
  return (
    <section className="card">
      <h2>今週、誰かに使ってみる</h2>
      <p className="weekly">{form.kana}</p>
      <p className="deva" lang="hi">
        {form.hi}
      </p>
      <p className="muted">{phrase.ja}</p>
      <div className="row">
        {voice === 'ready' && (
          <button className="soft" onClick={() => void speak(form.hi)}>
            ▶ 聞く
          </button>
        )}
        <button className="soft" disabled={recorded} onClick={() => add({ type: 'realuse', phraseId: phrase.id })}>
          {recorded ? '✓ 記録しました' : '使えた'}
        </button>
      </div>
    </section>
  );
}

export function ConversationCopy() {
  const { events, settings } = useStore();
  const states = cardStates(events);
  const known = allPhrases.filter((p) => states.has(p.id));
  const knownScenes = scenes.filter((s) => known.some((p) => p.scene === s.id));
  const latest = [...states.keys()].at(-1);
  const latestScene = allPhrases.find((p) => p.id === latest)?.scene;
  const [chosen, setChosen] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle');
  const scene = sceneById.get(chosen ?? latestScene ?? '');
  if (!scene) return <p className="muted">フレーズを1つ覚えると使えます。</p>;
  const text = conversationPrompt(scene, known, settings.gender ?? 'm');

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('copied');
    } catch {
      setStatus('manual');
    }
  }

  return (
    <div>
      <label className="field">
        場面
        <select
          value={scene.id}
          onChange={(e) => {
            setChosen(e.target.value);
            setStatus('idle');
          }}
        >
          {knownScenes.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name_ja}
            </option>
          ))}
        </select>
      </label>
      <button className="soft big" onClick={() => void copy()}>
        会話練習をコピー
      </button>
      {status === 'copied' && <p role="status">コピーしました。いつものAIチャットに貼ってください。</p>}
      {status === 'manual' && (
        <>
          <p role="status">自動でコピーできませんでした。下の文を長押ししてコピーしてください。</p>
          <textarea readOnly rows={8} value={text} onFocus={(e) => e.target.select()} />
        </>
      )}
    </div>
  );
}

export function ExportReminder() {
  const { events, today, lastExport } = useStore();
  const since = lastExport !== null ? learningDay(lastExport) : events[0]?.day;
  if (!since || diffDays(since, today) < 30) return null;
  return <p className="muted">記録の書き出しから30日以上たちました（「記録・設定」→ 書き出す）。</p>;
}
