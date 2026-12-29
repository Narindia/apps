import { useState } from 'react';
import { phraseById, phrases, soundPairs } from '../core/content';
import { addDays, weekStart } from '../core/day';
import { exportSchema, parseExport, type ExportFile, type Settings } from '../core/events';
import { PHRASE_GOAL, computeStats, studyDays, type Stats } from '../core/stats';
import { replaceAll } from '../data/db';
import { ConversationCopy, ExportReminder, WeeklyPhrase } from './Extras';
import { Roadmap } from './Overview';
import { useStore } from './store';

export function Records() {
  const { events, today } = useStore();
  const stats = computeStats(events, today);
  const flagged = [...new Set(events.flatMap((e) => (e.type === 'flag' ? [e.phraseId] : [])))];
  return (
    <main className="screen">
      <div className="body records">
        <Roadmap stats={stats} />
        <Numbers stats={stats} />
        <Calendar stats={stats} />
        <section className="card">
          <h2>今週と先週</h2>
          <table>
            <thead>
              <tr>
                <td />
                <th>今週</th>
                <th>先週</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th>学習した日数</th>
                <td>{stats.thisWeek.days}日</td>
                <td>{stats.lastWeek.days}日</td>
              </tr>
              <tr>
                <th>声に出した回数</th>
                <td>{stats.thisWeek.utterances}回</td>
                <td>{stats.lastWeek.utterances}回</td>
              </tr>
            </tbody>
          </table>
        </section>
        <WeeklyPhrase phrases={phrases} />
        <section className="card">
          <h2>会話練習（任意）</h2>
          <ConversationCopy />
        </section>
        <SettingsSection />
        <DataSection />
        {flagged.length > 0 && (
          <section className="card">
            <h2>「変だと思う」の記録</h2>
            <ul>
              {flagged.map((id) => {
                const phrase = phraseById.get(id);
                const pair = soundPairs.find((p) => p.id === id);
                return (
                  <li key={id}>
                    <span lang="hi" className="deva">
                      {phrase?.hi ?? (pair ? `${pair.a.hi} / ${pair.b.hi}` : id)}
                    </span>{' '}
                    {phrase?.ja ?? (pair && `聞き分け：${pair.a.ja} / ${pair.b.ja}`)}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}

/**
 * 共有シートで渡せたら true。AndroidのChromeは canShare が true でもJSONの共有を拒むことがあるので、
 * 利用者が取り消した場合以外の失敗はダウンロードに回す。
 */
async function share(file: File): Promise<boolean> {
  if (!navigator.canShare?.({ files: [file] })) return false;
  try {
    await navigator.share({ files: [file] });
    return true;
  } catch (error) {
    if ((error as Error).name === 'AbortError') throw error;
    return false;
  }
}

function download(file: File) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}

export function formatDuration(ms: number) {
  const min = Math.floor(ms / 60_000);
  return min < 60 ? `${min}分` : `${Math.floor(min / 60)}時間${min % 60}分`;
}

function Numbers({ stats }: { stats: Stats }) {
  const items: [string, string][] = [
    ['通算日数', `${stats.totalDays}日`],
    ['現在の連続', `${stats.currentStreak}日`],
    ['最長の連続', `${stats.longestStreak}日`],
    ['声に出した累計', `${stats.utterancesTotal}回`],
    ['累計学習時間', formatDuration(stats.studyMs)],
    ['聞いた時間', formatDuration(stats.listenMs)],
    ['迷わず言えるフレーズ', `${stats.mastered} / ${PHRASE_GOAL}`],
    ['現実で使った回数', `${stats.realUse}回`],
  ];
  return (
    <dl className="numbers">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const WEEKDAYS = ['月', '火', '水', '木', '金', '土', '日'];

function Calendar({ stats }: { stats: Stats }) {
  const { today, events } = useStore();
  const [selected, setSelected] = useState<string | null>(null);
  const start = addDays(weekStart(today), -77);
  const days = studyDays(events);
  const label = (day: string) => {
    const [, m, d] = day.split('-').map(Number);
    const count = days.get(day);
    const state = count !== undefined ? `声に出した回数 ${count}回` : stats.rest.has(day) ? 'お休み' : '学習なし';
    return `${m}月${d}日：${state}`;
  };
  return (
    <section className="card">
      <h2>直近12週間</h2>
      <div className="calendar">
        {WEEKDAYS.map((w) => (
          <span key={w} className="weekday">
            {w}
          </span>
        ))}
        {Array.from({ length: 84 }, (_, i) => addDays(start, i)).map((day) =>
          day > today ? (
            <span key={day} />
          ) : (
            <button
              key={day}
              className={days.has(day) ? 'studied' : ''}
              aria-label={label(day)}
              aria-pressed={selected === day}
              onClick={() => setSelected(day)}
            >
              {days.has(day) ? '●' : ''}
            </button>
          ),
        )}
      </div>
      <p role="status">{selected ? label(selected) : '● は学習した日。押すと日付と回数が出ます。'}</p>
    </section>
  );
}

function Choice<K extends keyof Settings>(props: { name: K; label: string; options: [Settings[K], string][] }) {
  const { settings, setSettings } = useStore();
  return (
    <fieldset>
      <legend>{props.label}</legend>
      <div className="row">
        {props.options.map(([value, text]) => (
          <button
            key={text}
            className="soft"
            aria-pressed={settings[props.name] === value}
            onClick={() => setSettings({ [props.name]: value })}
          >
            {settings[props.name] === value ? '✓ ' : ''}
            {text}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function SettingsSection() {
  return (
    <section className="card">
      <h2>設定</h2>
      <Choice name="gender" label="話し手の形" options={[['m', '男性'], ['f', '女性']]} />
      <Choice name="silent" label="声を出せない場所" options={[[false, '声に出す'], [true, '心の中で言う']]} />
      <Choice name="kana" label="カタカナ（音の目安）" options={[[false, '出さない'], [true, '出す']]} />
      <Choice name="fontSize" label="文字の大きさ" options={[['normal', '標準'], ['large', '大'], ['xlarge', '特大']]} />
      <Choice name="theme" label="画面の色" options={[['auto', '端末に合わせる'], ['light', '明るい'], ['dark', '暗い']]} />
    </section>
  );
}

function DataSection() {
  const { events, settings, markExported, reload } = useStore();
  const [pending, setPending] = useState<ExportFile | null>(null);
  const [message, setMessage] = useState('');

  async function exportData() {
    setMessage('');
    const now = Date.now();
    const data = exportSchema.parse({ app: 'hindi-speaking', version: 1, exportedAt: now, settings, events });
    const name = `hindi-record-${new Date(now).toISOString().slice(0, 10)}.json`;
    const file = new File([JSON.stringify(data)], name, { type: 'application/json' });
    try {
      // ホーム画面に追加したiPhoneではダウンロードしにくいので、共有シートを使う。
      if (!(await share(file))) download(file);
      markExported(now);
      setMessage('書き出しました。');
    } catch (error) {
      if ((error as Error).name !== 'AbortError') setMessage('書き出せませんでした。もう一度試してください。');
    }
  }

  async function choose(file: File | undefined) {
    if (!file) return;
    setMessage('');
    setPending(null);
    try {
      setPending(parseExport(await file.text()));
    } catch (error) {
      setMessage((error as Error).message);
    }
  }

  async function apply() {
    if (!pending) return;
    try {
      await replaceAll(pending);
      await reload();
      setPending(null);
      setMessage('読み込みました。');
    } catch {
      setMessage('読み込めませんでした。記録は変わっていません。');
    }
  }

  return (
    <section className="card">
      <h2>記録の書き出しと読み込み</h2>
      <p className="muted">記録はこの端末の中だけにあります。機種変更や万一に備えて書き出してください。録音は含みません。</p>
      <ExportReminder />
      <button className="soft big" onClick={() => void exportData()}>
        書き出す
      </button>
      <label className="file">
        読み込むファイルを選ぶ
        <input
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            void choose(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </label>
      {pending && (
        <div className="notice">
          <p>
            ファイルの記録（通算{studyDays(pending.events).size}日）で、今の記録（通算{studyDays(events).size}
            日）を置き換えます。今の記録は消えます。
          </p>
          <div className="row">
            <button className="soft" onClick={() => void apply()}>
              置き換える
            </button>
            <button className="soft" onClick={() => setPending(null)}>
              やめる
            </button>
          </div>
        </div>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
