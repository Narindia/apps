// ヒンディー語話者に渡す確認表（説明は英語）を review/review.csv に出力する。
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { Basic, Phrase, SoundPair, Utterance } from '../app/src/core/types';

const phrases = JSON.parse(readFileSync('content/phrases.json', 'utf8')) as Phrase[];
const sounds = JSON.parse(readFileSync('content/sounds.json', 'utf8')) as SoundPair[];

const header = [
  'ID',
  'Intended meaning (English)',
  'Japanese shown to learner',
  'Hindi (male speaker)',
  'Romanization (male)',
  'Hindi (female speaker)',
  'Romanization (female)',
  'Word-by-word gloss shown to learner (Japanese)',
  'Current status',
  'Natural and correct? (yes/no)',
  'Suggested correction',
  'Comment',
];

const row = (id: string, u: Utterance, status: string) => [
  id, u.en, u.ja,
  u.speaker_forms.m.hi, u.speaker_forms.m.iast,
  u.speaker_forms.f.hi, u.speaker_forms.f.iast,
  u.parts.map((x) => `${x.hi} = ${x.ja} [${x.pos}${x.note ? `: ${x.note}` : ''}]`).join(' | '),
  status, '', '', '',
];

const rows = [
  [
    'Please check spoken, everyday urban Hindi (polite "aap"). English loanwords are fine. ' +
      'Male/female columns are the form the SPEAKER uses. Fill in the last three columns.',
  ],
  header,
  ...(JSON.parse(readFileSync('content/basics.json', 'utf8')) as Basic[]).map((b) => [
    `grammar/${b.id}`, 'Grammar explanation (Japanese)', `${b.title_ja}：${b.body_ja}`,
    b.examples.map((e) => e.hi).join(' | '), b.examples.map((e) => e.iast).join(' | '), '', '',
    b.examples.map((e) => e.ja).join(' | '), b.review_status, '', '', '',
  ]),
  ...phrases.flatMap((p) => [
    row(p.id, p, p.review_status),
    ...p.swaps.map((s, i) => row(`${p.id}/swap${i + 1}`, s, p.review_status)),
  ]),
  ...sounds.flatMap((pair) =>
    (['a', 'b'] as const).map((k) => [
      `${pair.id}/${k} (listening pair: ${pair.type})`, pair[k].en, pair[k].ja,
      pair[k].hi, pair[k].iast, pair[k].hi, pair[k].iast, '',
      pair.review_status, '', '', '',
    ]),
  ),
];

const csv = rows.map((r) => r.map((c) => `"${c.replaceAll('"', '""')}"`).join(',')).join('\r\n');
mkdirSync('review', { recursive: true });
// BOMがないとExcelでデーヴァナーガリーが崩れる。
writeFileSync('review/review.csv', `\uFEFF${csv}\r\n`);
console.log(`review/review.csv を出力しました（${rows.length - 2}行）`);
