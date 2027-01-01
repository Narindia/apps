import type { Gender, Part, Utterance } from './types';

/** 単語カードに出すことば。同じ語でも意味は文の中でのもの。 */
export const partKana = (p: Part, g: Gender | null) => (g === 'f' ? (p.kana_f ?? p.kana) : p.kana);

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** seed が同じなら同じ順になる並べ替え。 */
export function shuffle<T>(list: T[], seed: string): T[] {
  return list
    .map((value, i) => ({ value, order: hash(`${seed}:${i}`) }))
    .sort((a, b) => a.order - b.order)
    .map((x) => x.value);
}

/** まだ覚えた文に出てきていない語。 */
export function newWords(phrase: Utterance, known: Utterance[]): Part[] {
  const seen = new Set(known.flatMap((p) => p.parts.map((x) => x.hi)));
  return phrase.parts.filter((x) => {
    if (seen.has(x.hi)) return false;
    seen.add(x.hi);
    return true;
  });
}

/** 文法の働きをする語は、意味当てクイズにしない（意味が1つに決まらないため）。 */
export const isQuizzable = (p: Part) => !['助詞', 'です・ます', 'つなぎ・強め'].includes(p.role);

/** ほかの文の語から、カタカナも意味も重ならないものを選ぶ。 */
export function distractors(
  answer: Part[],
  pool: Utterance[],
  count: number,
  seed: string,
  g: Gender | null,
): Part[] {
  const kana = new Set(answer.map((p) => partKana(p, g)));
  const ja = new Set(answer.map((p) => p.ja));
  const out: Part[] = [];
  for (const p of shuffle(pool.flatMap((u) => u.parts), seed)) {
    if (out.length === count) break;
    if (!isQuizzable(p) || kana.has(partKana(p, g)) || ja.has(p.ja)) continue;
    kana.add(partKana(p, g));
    ja.add(p.ja);
    out.push(p);
  }
  return out;
}
