import { RATE_NORMAL, RATE_SLOW, speak } from '../audio/speech';
import type { Phrase, ReviewStatus, Utterance } from '../core/types';
import { useStore } from './store';

export const formOf = (u: Utterance, gender: 'm' | 'f' | null) => u.speaker_forms[gender ?? 'm'];

/** 耳だけモードの表示：カタカナを大きく。 */
export function Hindi({ u }: { u: Utterance }) {
  const { settings } = useStore();
  const form = formOf(u, settings.gender);
  return (
    <div className="hindi">
      <p className="kana-big">{form.kana}</p>
      {settings.romaji && <p lang="hi-Latn">{form.iast}</p>}
      <p className="deva" lang="hi">
        {form.hi}
      </p>
    </div>
  );
}

export function PlayButtons({ text }: { text: string }) {
  const { voice } = useStore();
  if (voice === 'none') return <VoiceHelp />;
  return (
    <div className="row">
      <button className="soft" onClick={() => void speak(text, 'hi', RATE_NORMAL)}>
        ▶ 聞く
      </button>
      <button className="soft" onClick={() => void speak(text, 'hi', RATE_SLOW)}>
        ▶ ゆっくり
      </button>
    </div>
  );
}

export function VoiceHelp() {
  return (
    <details className="notice">
      <summary>ヒンディー語の声がありません。カタカナを読んで進めます（声の追加手順）</summary>
      <p>声がなくても、カタカナを読んで先に進めます。追加するには次の手順です。</p>
      <p>
        <b>iPhone</b>：設定 → アクセシビリティ → 読み上げコンテンツ → 声 → ヒンディー語 → 声をダウンロード
      </p>
      <p>
        <b>Android</b>：設定 → 「テキスト読み上げ」を検索 → Googleの音声サービス →
        音声データをインストール → ヒンディー語（インド）
      </p>
      <p>追加したら、アプリを一度閉じて開き直してください。</p>
    </details>
  );
}

/** 人の確認が済んでいない教材の印と報告ボタン。 */
export function ReviewMark({ item }: { item: { id: string; review_status: ReviewStatus } }) {
  const { events, add } = useStore();
  if (item.review_status === 'native_checked') return null;
  // flag の phraseId には聞き分けの組のIDも入る。
  const flagged = events.some((e) => e.type === 'flag' && e.phraseId === item.id);
  return (
    <div className="mark">
      <span>{item.review_status === 'draft' ? '◇ 未確認' : '◇ AI確認のみ'}</span>
      <button className="link" disabled={flagged} onClick={() => add({ type: 'flag', phraseId: item.id })}>
        {flagged ? '記録しました' : '変だと思う'}
      </button>
    </div>
  );
}

/** この文の形のポイント（2行）。 */
export function PatternNote({ phrase }: { phrase: Phrase }) {
  if (!phrase.pattern_note_ja) return null;
  return <p className="pattern">{phrase.pattern_note_ja}</p>;
}
