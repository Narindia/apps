import { z } from 'zod';

const base = {
  id: z.string().min(1),
  t: z.number().finite(),
  /** 記録した時点の現地の学習日。あとで国を移動しても過去の日付は変わらない。 */
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
};
const grade = z.enum(['good', 'hard', 'again']);

export const eventSchema = z.discriminatedUnion('type', [
  z.object({ ...base, type: z.literal('review'), phraseId: z.string(), grade, silent: z.boolean() }),
  z.object({ ...base, type: z.literal('new'), phraseId: z.string(), grade, silent: z.boolean() }),
  z.object({ ...base, type: z.literal('swap'), phraseId: z.string(), index: z.number(), silent: z.boolean() }),
  /** correct が null は「とばした」。 */
  z.object({ ...base, type: z.literal('sound'), pairId: z.string(), correct: z.boolean().nullable() }),
  z.object({ ...base, type: z.literal('realuse'), phraseId: z.string() }),
  z.object({ ...base, type: z.literal('flag'), phraseId: z.string() }),
  z.object({ ...base, type: z.literal('tap'), session: z.string() }),
  z.object({ ...base, type: z.literal('listen'), ms: z.number().nonnegative() }),
  z.object({ ...base, type: z.literal('milestone'), key: z.string() }),
]);

export type AppEvent = z.infer<typeof eventSchema>;
type DistributiveOmit<T, K extends keyof never> = T extends unknown ? Omit<T, K> : never;
export type NewEvent = DistributiveOmit<AppEvent, 'id' | 't' | 'day'>;

export const settingsSchema = z.object({
  gender: z.enum(['m', 'f']).nullable(),
  kana: z.boolean(),
  fontSize: z.enum(['normal', 'large', 'xlarge']),
  theme: z.enum(['auto', 'light', 'dark']),
  silent: z.boolean(),
  /** いつ練習するか。古い書き出しファイルにはないので既定値を持つ。 */
  anchor: z.enum(['', 'morning', 'commute', 'night']).default(''),
  /** ローマ字も表示する。 */
  romaji: z.boolean().default(false),
});
export type Settings = z.infer<typeof settingsSchema>;

export const defaultSettings: Settings = {
  gender: null,
  kana: false,
  fontSize: 'normal',
  theme: 'auto',
  silent: false,
  anchor: '',
  romaji: false,
};

export const exportSchema = z.object({
  app: z.literal('hindi-speaking'),
  version: z.literal(1),
  exportedAt: z.number(),
  settings: settingsSchema,
  events: z.array(eventSchema),
});
export type ExportFile = z.infer<typeof exportSchema>;

export function parseExport(text: string): ExportFile {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error('ファイルを読み取れません。このアプリで書き出したJSONファイルを選んでください。');
  }
  const result = exportSchema.safeParse(json);
  if (!result.success) {
    throw new Error('このアプリの学習記録ではないか、壊れています。何も変更していません。');
  }
  return result.data;
}

export const sortEvents = (events: AppEvent[]) => events.slice().sort((a, b) => a.t - b.t);
