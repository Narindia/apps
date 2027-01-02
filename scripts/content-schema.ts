import { z } from 'zod';

const DEVANAGARI = /^[\u0900-\u097F ,?!।‘’-]+$/;
const text = z.string().min(1);
const form = z.strictObject({
  hi: text.regex(DEVANAGARI, 'デーヴァナーガリー以外の文字があります'),
  iast: text,
  kana: text,
});

export const wordCount = (s: string) => s.replace(/[,?!।.]/g, ' ').trim().split(/\s+/).length;

const part = z.strictObject({
  hi: text.regex(DEVANAGARI),
  iast: text,
  hi_f: text.regex(DEVANAGARI).optional(),
  iast_f: text.optional(),
  kana: text,
  kana_f: text.optional(),
  ja: text,
  pos: text,
  note: text.optional(),
});

const words = (s: string) => s.replace(/[,?!।]/g, '').trim();

const utteranceShape = {
  parts: z.array(part).min(1),
  hi: text,
  iast: text,
  ja: text,
  en: text,
  speaker_forms: z.strictObject({ m: form, f: form }),
};

type Utterance = z.infer<z.ZodObject<typeof utteranceShape>>;

function checkUtterance(u: Utterance, ctx: z.RefinementCtx) {
  if (u.hi !== u.speaker_forms.m.hi || u.iast !== u.speaker_forms.m.iast) {
    ctx.addIssue({ code: 'custom', message: 'hi と iast は男性形と同じにします' });
  }
  // 組み立ての語を順に並べると、男女それぞれの全文になること。
  const joined = {
    m: [u.parts.map((p) => p.hi), u.parts.map((p) => p.iast)],
    f: [u.parts.map((p) => p.hi_f ?? p.hi), u.parts.map((p) => p.iast_f ?? p.iast)],
  };
  for (const g of ['m', 'f'] as const) {
    const kana = u.parts.map((p) => (g === 'f' ? (p.kana_f ?? p.kana) : p.kana)).join(' ');
    if (kana !== words(u.speaker_forms[g].kana).replace(/[。、？！.]/g, '')) {
      ctx.addIssue({ code: 'custom', message: `parts のカタカナが全文と一致しません（${g}）：${u.speaker_forms[g].kana}` });
    }
  }
  for (const g of ['m', 'f'] as const) {
    const [hi, iast] = joined[g].map((list) => list!.join(' '));
    if (hi !== words(u.speaker_forms[g].hi) || iast !== words(u.speaker_forms[g].iast)) {
      ctx.addIssue({ code: 'custom', message: `parts が全文と一致しません（${g}）：${u.speaker_forms[g].hi}` });
    }
  }
  for (const g of ['m', 'f'] as const) {
    const n = wordCount(u.speaker_forms[g].hi);
    if (n < 2 || n > 6) ctx.addIssue({ code: 'custom', message: `語数が${n}です（2〜6語）：${u.speaker_forms[g].hi}` });
  }
}

const utterance = z.strictObject(utteranceShape).superRefine(checkUtterance);
const status = z.enum(['draft', 'ai_checked', 'native_checked']);

const phrase = z
  .strictObject({
    ...utteranceShape,
    id: text,
    scene: text,
    priority: z.number().int().positive(),
    swaps: z.array(utterance).refine((a) => a.length === 0 || a.length >= 2, '差し替えは0個か2個以上'),
    pattern_note_ja: z
      .string()
      .refine((s) => s.split('\n').length <= 2, '文法の説明は2行まで')
      .nullable(),
    review_status: status,
  })
  .superRefine(checkUtterance);

const word = z.strictObject({ hi: text.regex(DEVANAGARI), iast: text, ja: text, en: text });

const basic = z.strictObject({
  id: text,
  title_ja: text,
  body_ja: text,
  review_status: status,
  examples: z.array(z.strictObject({ hi: text, iast: text, kana: text, ja: text })).min(1),
});

export const schemas = {
  basics: z.array(basic),
  phrases: z.array(phrase),
  scenes: z.array(z.strictObject({ id: text, name_ja: text, role_ja: text, goal_ja: text })),
  sounds: z.array(
    z.strictObject({ id: text, type: z.enum(['aspiration', 'retroflex']), review_status: status, a: word, b: word }),
  ),
};

function nonNfc(value: unknown, path: string, out: string[]) {
  if (typeof value === 'string') {
    if (value !== value.normalize('NFC')) out.push(`${path}: Unicode NFC ではありません`);
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) nonNfc(v, `${path}.${k}`, out);
  }
}

/** 教材の問題点を文章で返す。空なら合格。 */
export function validateContent(data: {
  phrases: unknown;
  scenes: unknown;
  sounds: unknown;
  basics: unknown;
}): string[] {
  const errors: string[] = [];
  for (const name of ['phrases', 'scenes', 'sounds', 'basics'] as const) {
    nonNfc(data[name], name, errors);
    const result = schemas[name].safeParse(data[name]);
    if (!result.success) {
      errors.push(...result.error.issues.map((i) => `${name}.${i.path.join('.')}: ${i.message}`));
    }
  }
  if (errors.length) return errors;

  const phrases = schemas.phrases.parse(data.phrases);
  const scenes = schemas.scenes.parse(data.scenes);
  const sounds = schemas.sounds.parse(data.sounds);
  const basics = schemas.basics.parse(data.basics);
  for (const [name, list] of Object.entries({ phrases, scenes, sounds, basics })) {
    const seen = new Set<string>();
    for (const item of list) {
      if (seen.has(item.id)) errors.push(`${name}: IDが重複しています：${item.id}`);
      seen.add(item.id);
    }
  }
  const priorities = new Set(phrases.map((p) => p.priority));
  if (priorities.size !== phrases.length) errors.push('phrases: priority が重複しています');
  for (const p of phrases) {
    if (!scenes.some((s) => s.id === p.scene)) errors.push(`${p.id}: 場面 ${p.scene} がありません`);
  }
  return errors;
}
