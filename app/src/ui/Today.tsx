import { useEffect, useRef, useState } from 'react';
import { stopSpeaking } from '../audio/speech';
import { phrases } from '../core/content';
import { planToday } from '../core/plan';
import { Done } from './Done';
import { Help } from './Help';
import { Lesson } from './Lesson';
import { Listen } from './Listen';
import { Path } from './Path';
import { Grammar } from './Sentence';
import { useStore } from './store';

type View = 'path' | 'lesson' | 'done' | 'listen' | 'help' | 'grammar';

export function Today({ first, onLesson }: { first: boolean; onLesson: (inLesson: boolean) => void }) {
  const { events, today, add } = useStore();
  const [view, setView] = useState<View>(first ? 'lesson' : 'path');
  const [session] = useState(() => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`);
  const started = useRef(false);
  const hidden = useRef(0);
  const plan = planToday(phrases, events, today);
  // レッスン中は上のタブを隠して、課題に集中できるようにする。
  useEffect(() => {
    onLesson(view === 'lesson');
    return () => onLesson(false);
  }, [view, onLesson]);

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

  const go = (v: View) => {
    stopSpeaking();
    setView(v);
  };

  if (view === 'listen') return <Listen onClose={() => go('path')} />;

  return (
    <main
      className="screen"
      onClickCapture={(e) => {
        if ((e.target as HTMLElement).closest('button')) add({ type: 'tap', session: `${session}-${hidden.current}` });
      }}
    >
      {view === 'lesson' ? (
        <Lesson plan={plan} onClose={() => go('path')} onFinish={() => go('done')} />
      ) : view === 'help' ? (
        <Help onClose={() => go('path')} />
      ) : view === 'grammar' ? (
        <Grammar onClose={() => go('path')} />
      ) : view === 'done' ? (
        <Done onListen={() => go('listen')} onClose={() => go('path')} />
      ) : (
        <Path
          plan={plan}
          onStart={() => go('lesson')}
          onDone={() => go('done')}
          onListen={() => go('listen')}
          onHelp={() => go('help')}
          onGrammar={() => go('grammar')}
        />
      )}
    </main>
  );
}
