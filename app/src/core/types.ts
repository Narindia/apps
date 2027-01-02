export type Gender = 'm' | 'f';
export type ReviewStatus = 'draft' | 'ai_checked' | 'native_checked';
export type Grade = 'good' | 'hard' | 'again';

export interface Form {
  hi: string;
  iast: string;
  kana: string;
}

/** 文を組み立てている語（またはまとまり）。女性形が違うときだけ _f を持つ。 */
export interface Part {
  hi: string;
  iast: string;
  hi_f?: string;
  iast_f?: string;
  kana: string;
  kana_f?: string;
  ja: string;
  /** 品詞。 */
  pos: string;
  /** もとの形や使い方の短い説明。 */
  note?: string;
}

export interface Utterance {
  parts: Part[];
  hi: string;
  iast: string;
  ja: string;
  en: string;
  speaker_forms: Record<Gender, Form>;
}

export interface Phrase extends Utterance {
  id: string;
  scene: string;
  priority: number;
  swaps: Utterance[];
  pattern_note_ja: string | null;
  review_status: ReviewStatus;
}

export interface Scene {
  id: string;
  name_ja: string;
  role_ja: string;
  goal_ja: string;
}

export interface SoundWord {
  hi: string;
  iast: string;
  ja: string;
  en: string;
}

export interface SoundPair {
  id: string;
  type: 'aspiration' | 'retroflex';
  review_status: ReviewStatus;
  a: SoundWord;
  b: SoundWord;
}

export interface Basic {
  id: string;
  title_ja: string;
  body_ja: string;
  review_status: ReviewStatus;
  examples: { hi: string; iast: string; kana: string; ja: string }[];
}
