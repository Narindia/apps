import { useCallback, useEffect, useRef, useState } from 'react';
import { useHindiVoice } from '../audio/speech';
import { learningDay } from '../core/day';
import { defaultSettings, type AppEvent, type NewEvent, type Settings } from '../core/events';
import { loadAll, putEvents, saveLastExport, saveSettings } from '../data/db';
import { Records } from './Records';
import { StoreContext } from './store';
import { Today } from './Today';

type Status = 'loading' | 'ready' | 'error';

export function App() {
  const [status, setStatus] = useState<Status>('loading');
  const [events, setEvents] = useState<AppEvent[]>([]);
  const [settings, setSettingsState] = useState<Settings>(defaultSettings);
  const [lastExport, setLastExport] = useState<number | null>(null);
  const [today, setToday] = useState(() => learningDay(Date.now()));
  const [tab, setTab] = useState<'today' | 'records'>('today');
  const [saveFailed, setSaveFailed] = useState(false);
  const [inLesson, setInLesson] = useState(false);
  const [first, setFirst] = useState(false);
  const [introduced, setIntroduced] = useState(false);
  const unsaved = useRef<AppEvent[]>([]);
  const settingsRef = useRef(settings);
  const voice = useHindiVoice();

  const reload = useCallback(async () => {
    try {
      const data = await loadAll();
      setEvents(data.events);
      settingsRef.current = data.settings;
      setSettingsState(data.settings);
      setLastExport(data.lastExport);
      setStatus('ready');
    } catch (error) {
      console.error(error);
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void reload();
    // ブラウザに学習記録を勝手に消さないよう頼む（断られても続行）。
    void navigator.storage?.persist?.().catch(() => {});
  }, [reload]);

  // 開いたまま午前3時をまたいだり、移動して時差が変わったりしたら日付を更新する。
  useEffect(() => {
    const update = () => setToday(learningDay(Date.now()));
    const timer = setInterval(update, 30_000);
    document.addEventListener('visibilitychange', update);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = settings.theme;
    root.dataset.font = settings.fontSize;
  }, [settings.theme, settings.fontSize]);

  const flush = useCallback(() => {
    const batch = unsaved.current;
    unsaved.current = [];
    putEvents(batch).then(
      () => setSaveFailed(unsaved.current.length > 0),
      (error) => {
        console.error(error);
        unsaved.current = [...batch, ...unsaved.current];
        setSaveFailed(true);
      },
    );
  }, []);

  const add = useCallback(
    (...list: NewEvent[]) => {
      const t = Date.now();
      const day = learningDay(t);
      const created = list.map((e) => ({ ...e, id: newId(), t, day }) as AppEvent);
      unsaved.current.push(...created);
      setEvents((prev) => [...prev, ...created]);
      setToday(day);
      flush();
    },
    [flush],
  );

  const setSettings = useCallback((patch: Partial<Settings>) => {
    const next = { ...settingsRef.current, ...patch };
    settingsRef.current = next;
    setSettingsState(next);
    saveSettings(next).catch(() => setSaveFailed(true));
  }, []);

  const markExported = useCallback((t: number) => {
    setLastExport(t);
    saveLastExport(t).catch(() => setSaveFailed(true));
  }, []);

  if (status === 'loading') return <div className="screen center" aria-busy="true" />;
  if (status === 'error') {
    return (
      <div className="screen center">
        <h1>学習記録を開けません</h1>
        <p>
          ブラウザがこのアプリのデータ保存を許可していない可能性があります。プライベートブラウズを終了するか、端末の空き容量を確認してください。
        </p>
        <button className="primary" onClick={() => void reload()}>
          もう一度試す
        </button>
      </div>
    );
  }

  const store = { events, settings, today, voice, lastExport, add, setSettings, markExported, reload };

  return (
    <StoreContext.Provider value={store}>
      <div className="app">
        {settings.gender === null ? (
          introduced ? (
            <Gender
              onChoose={(gender) => {
                setFirst(true);
                setSettings({ gender });
              }}
            />
          ) : (
            <Welcome onStart={() => setIntroduced(true)} />
          )
        ) : (
          <>
            {!inLesson && (
              <nav className="tabs">
                <button aria-current={tab === 'today' ? 'page' : undefined} onClick={() => setTab('today')}>
                  レッスン
                </button>
                <button
                  aria-current={tab === 'records' ? 'page' : undefined}
                  onClick={() => {
                    setFirst(false);
                    setTab('records');
                  }}
                >
                  記録・設定
                </button>
              </nav>
            )}
            {saveFailed && (
              <div className="alert" role="alert">
                保存できませんでした。空き容量を確認してください。
                <button onClick={flush}>保存し直す</button>
              </div>
            )}
            {tab === 'today' ? <Today key={today} first={first} onLesson={setInLesson} /> : <Records />}
          </>
        )}
      </div>
    </StoreContext.Provider>
  );
}

const newId = () => crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

function Welcome({ onStart }: { onStart: () => void }) {
  return (
    <main className="screen">
      <div className="body welcome">
        <h1>ヒンディー語で、ひとこと話せるようになる</h1>
        <p>1日1回、約5分。ことばを覚えて、並べて文を作り、声に出します。</p>
        <p>ヒンディー語は日本語と同じように、動詞があとに来ます。</p>
      </div>
      <div className="actions">
        <button className="primary" onClick={onStart}>
          はじめる
        </button>
      </div>
    </main>
  );
}

function Gender({ onChoose }: { onChoose: (g: 'm' | 'f') => void }) {
  return (
    <main className="screen">
      <div className="body welcome">
        <h1>どちらの話し方で覚えますか</h1>
        <p>ヒンディー語は、話す人の性別で少し変わります。あとで変更できます。</p>
      </div>
      <div className="actions">
        <button className="primary" onClick={() => onChoose('m')}>
          男性
        </button>
        <button className="primary" onClick={() => onChoose('f')}>
          女性
        </button>
      </div>
    </main>
  );
}
