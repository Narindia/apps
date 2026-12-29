import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { defaultSettings, settingsSchema, sortEvents, type AppEvent, type ExportFile, type Settings } from '../core/events';

export const DB_NAME = 'hindi-speaking';
export const MAX_RECORDINGS = 10;

export interface Recording {
  id?: number;
  phraseId: string;
  t: number;
  data: ArrayBuffer;
  mime: string;
}

interface Schema extends DBSchema {
  events: { key: string; value: AppEvent };
  meta: { key: string; value: unknown };
  /** 自分の声。直近10件だけ残す。 */
  recordings: { key: number; value: Recording };
  /** 知り合いに録ってもらった聞き分け用の声。 */
  voices: { key: string; value: { data: ArrayBuffer; mime: string } };
}

let handle: Promise<IDBPDatabase<Schema>> | null = null;

function db() {
  handle ??= openDB<Schema>(DB_NAME, 1, {
    upgrade(d) {
      d.createObjectStore('events', { keyPath: 'id' });
      d.createObjectStore('meta');
      d.createObjectStore('recordings', { keyPath: 'id', autoIncrement: true });
      d.createObjectStore('voices');
    },
  }).catch((error) => {
    handle = null;
    throw error;
  });
  return handle;
}

export async function loadAll(): Promise<{ events: AppEvent[]; settings: Settings; lastExport: number | null }> {
  const d = await db();
  const [events, settings, lastExport] = await Promise.all([
    d.getAll('events'),
    d.get('meta', 'settings'),
    d.get('meta', 'lastExport'),
  ]);
  const parsed = settingsSchema.safeParse(settings);
  return {
    events: sortEvents(events),
    settings: parsed.success ? parsed.data : defaultSettings,
    lastExport: typeof lastExport === 'number' ? lastExport : null,
  };
}

export async function putEvents(events: AppEvent[]) {
  const tx = (await db()).transaction('events', 'readwrite');
  for (const e of events) void tx.store.put(e);
  tx.commit(); // 直後に閉じられても残るように、すぐ確定する
  await tx.done;
}

export async function saveSettings(settings: Settings) {
  await (await db()).put('meta', settings, 'settings');
}

export async function saveLastExport(t: number) {
  await (await db()).put('meta', t, 'lastExport');
}

/** 読み込み：学習記録と設定をファイルの内容に置き換える。途中で失敗したら何も変わらない。 */
export async function replaceAll(file: ExportFile) {
  const tx = (await db()).transaction(['events', 'meta'], 'readwrite');
  const events = tx.objectStore('events');
  void events.clear();
  for (const e of file.events) void events.put(e);
  void tx.objectStore('meta').put(file.settings, 'settings');
  void tx.objectStore('meta').put(file.exportedAt, 'lastExport');
  await tx.done;
}

export async function addRecording(r: Recording) {
  const tx = (await db()).transaction('recordings', 'readwrite');
  await tx.store.add(r);
  const keys = await tx.store.getAllKeys();
  for (const key of keys.slice(0, Math.max(0, keys.length - MAX_RECORDINGS))) void tx.store.delete(key);
  await tx.done;
}

export async function latestRecording(phraseId: string): Promise<Recording | undefined> {
  const all = await (await db()).getAll('recordings');
  return all.filter((r) => r.phraseId === phraseId).at(-1);
}

export async function getVoice(wordId: string) {
  return (await db()).get('voices', wordId);
}

export async function putVoice(wordId: string, data: ArrayBuffer, mime: string) {
  await (await db()).put('voices', { data, mime }, wordId);
}

export async function deleteVoice(wordId: string) {
  await (await db()).delete('voices', wordId);
}
