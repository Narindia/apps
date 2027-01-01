import { useEffect } from 'react';
import { phrases } from '../core/content';
import { computeStats, pendingMilestone, todaysChange } from '../core/stats';
import { ExportReminder, WeeklyPhrase } from './Extras';
import { tomorrowText } from './Overview';
import { useStore } from './store';

/** その日の終わりの画面。タップなしで読める1画面。 */
export function Done({ onClose, onListen }: { onClose: () => void; onListen: () => void }) {
  const { events, today, add } = useStore();
  const stats = computeStats(events, today);
  const milestone = pendingMilestone(events, stats, today);
  const unrecorded = milestone?.keys.filter(
    (key) => !events.some((e) => e.type === 'milestone' && e.key === key),
  );
  const toRecord = unrecorded?.join(',') ?? '';

  useEffect(() => {
    if (toRecord) add(...toRecord.split(',').map((key) => ({ type: 'milestone' as const, key })));
  }, [toRecord, add]);

  return (
    <>
      <div className="body done">
        <p className="muted">今日のレッスンは終わりです</p>
        <p className="total">
          通算 <strong>{stats.totalDays}</strong> 日目
        </p>
        <p className="sub">
          連続 {stats.currentStreak} 日
        </p>
        <p className="sub">
          今日 声に出した回数 {stats.utterancesToday} 回（累計 {stats.utterancesTotal} 回）
        </p>
        <p className="change">{todaysChange(events, today)}</p>
        <p>{tomorrowText(events, today)}</p>
        {milestone && <p className="milestone">{milestone.message}</p>}
        <WeeklyPhrase phrases={phrases} />
        <ExportReminder />
      </div>
      <div className="actions">
        <button onClick={onListen}>🎧 耳だけで聞く</button>
        <button className="primary" onClick={onClose}>
          道のりを見る
        </button>
      </div>
    </>
  );
}
