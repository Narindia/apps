import { useState } from 'react';
import { speak } from '../audio/speech';
import { phrases, scenes } from '../core/content';
import { nextStep, type Plan } from '../core/plan';
import { cardStates } from '../core/schedule';
import { computeStats } from '../core/stats';
import type { Phrase } from '../core/types';
import { PlayButtons, formOf } from './common';
import { minutesLeft } from './Overview';
import { Blocks, Explain } from './Sentence';
import { useStore } from './store';

/** 道のり：全部の文を場面ごとに並べ、済んだもの・次にやるものを示す。 */
export function Path({ plan, onStart, onDone, onListen, onHelp, onGrammar }: {
  plan: Plan;
  onStart: () => void;
  onDone: () => void;
  onListen: () => void;
  onHelp: () => void;
  onGrammar: () => void;
}) {
  const { events, today, settings } = useStore();
  const [opened, setOpened] = useState<Phrase | null>(null);
  const stats = computeStats(events, today);
  const states = cardStates(events);
  const finished = nextStep(plan).kind === 'done';
  const started = events.some((e) => e.day === today && ['review', 'new', 'swap'].includes(e.type));
  const nextId = plan.newPhrase && !plan.newPhrase.done ? plan.newPhrase.phraseId : undefined;
  const currentScene = (phrases.find((p) => p.id === nextId) ?? phrases.find((p) => !states.has(p.id)))?.scene;
  const chapters = scenes
    .map((s) => ({ scene: s, list: phrases.filter((p) => p.scene === s.id) }))
    .filter((c) => c.list.length)
    .sort((a, b) => a.list[0]!.priority - b.list[0]!.priority);

  if (opened) {
    return (
      <>
        <div className="body">
          <p className="label">習った文</p>
          <p className="ja">{opened.ja}</p>
          <p className="kana-big">{formOf(opened, settings.gender).kana}</p>
          <PlayButtons text={formOf(opened, settings.gender).hi} />
          <Blocks u={opened} />
          <Explain phrase={opened} />
        </div>
        <div className="actions">
          <button className="primary" onClick={() => setOpened(null)}>
            戻る
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="body path">
        <p className="day">
          通算 {stats.totalDays} 日・習った文 {states.size}/{phrases.length}
        </p>
        <h1>{finished ? '今日の分は終わりました' : started ? '今日の続きがあります' : '今日のレッスン'}</h1>
        {chapters.map(({ scene, list }, i) => (
          <details key={scene.id} open={scene.id === currentScene}>
            <summary>
              第{i + 1}章 {scene.name_ja}
              <span>
                {list.filter((p) => states.has(p.id)).length}/{list.length}
              </span>
            </summary>
            <ol>
              {list.map((p) => {
                const done = states.has(p.id);
                const now = p.id === nextId;
                return (
                  <li key={p.id} aria-current={now ? 'step' : undefined} className={done ? 'done' : now ? 'now' : 'later'}>
                    {done ? (
                      <button
                        onClick={() => {
                          setOpened(p);
                          void speak(formOf(p, settings.gender).hi);
                        }}
                      >
                        ✓ {p.ja}
                      </button>
                    ) : (
                      <p>
                        {now ? '● ' : '○ '}
                        {p.ja}
                        {now && <b>次はここ</b>}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          </details>
        ))}
        <div className="row menu-row">
          <button className="soft" onClick={onGrammar}>
            文のしくみ
          </button>
          <button className="soft" onClick={onHelp}>
            使い方
          </button>
          <button className="soft" onClick={onListen}>
            耳だけで聞く
          </button>
        </div>
      </div>
      <div className="actions">
        {finished ? (
          <button className="primary" onClick={onDone}>
            今日の結果を見る
          </button>
        ) : (
          <button className="primary" onClick={onStart}>
            {started ? 'つづきから' : 'レッスンをはじめる'}（約{minutesLeft(plan)}分）
          </button>
        )}
      </div>
    </>
  );
}
