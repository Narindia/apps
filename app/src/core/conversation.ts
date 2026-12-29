import type { Gender, Phrase, Scene } from './types';

const TEMPLATE = `ヒンディー語の会話練習の相手をしてください。私は日本語話者の初心者です。
場面：{{scene}}　あなたの役：{{role}}　私の目標：{{goal}}
私が覚えたフレーズ：{{known_phrases}}

- आप を使い、1回に1文、6語以内で話す。
- 毎回、デーヴァナーガリー、ローマ字、日本語訳の順に書く。
- なるべく私が覚えたフレーズで答えられるように話しかける。
- 会話中は訂正しない。意味が通じないときだけ、役のまま聞き返す。
- 4往復で会話を終え、良かった点を1つ、直すと最も効く点を1つだけ日本語で教える。
- 私の動詞は{{speaker_gender}}形が正しい。

では、あなたから話しかけてください。`;

export function conversationPrompt(scene: Scene, known: Phrase[], gender: Gender): string {
  const values: Record<string, string> = {
    scene: scene.name_ja,
    role: scene.role_ja,
    goal: scene.goal_ja,
    known_phrases: known.map((p) => p.speaker_forms[gender].hi).join(' '),
    speaker_gender: gender === 'm' ? '男性' : '女性',
  };
  return TEMPLATE.replace(/\{\{(\w+)\}\}/g, (all, key: string) => values[key] ?? all);
}
