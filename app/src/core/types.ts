export type Gender = 'm' | 'f';
export type ReviewStatus = 'draft' | 'ai_checked' | 'native_checked';
export type Grade = 'good' | 'hard' | 'again';

export interface Form {
  hi: string;
  iast: string;
  kana: string;
}

export interface Utterance {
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
