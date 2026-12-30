import type { ReactNode } from 'react';
import { useStore } from './store';

/** いまの画面でやること。どの問題にも出す。 */
export function Todo({ children, speaking }: { children: ReactNode; speaking?: boolean }) {
  const { settings, setSettings } = useStore();
  return (
    <div className="todo">
      <p>{children}</p>
      {speaking && (
        <button className="chip" aria-pressed={settings.silent} onClick={() => setSettings({ silent: !settings.silent })}>
          {settings.silent ? '✓ ' : ''}声なし
        </button>
      )}
    </div>
  );
}

export function Help({ onClose }: { onClose: () => void }) {
  return (
    <>
      <div className="body help">
        <h1>使い方</h1>
        <p>毎日アプリを開いて下の緑のボタンを押し、あとは緑の枠のとおりに進みます。全部で約5分です。</p>
        <h2>毎日の順番</h2>
        <ol>
          <li>復習：前に覚えた言葉を言う（初日はありません）</li>
          <li>新しい：1つだけ覚える</li>
          <li>入れ替え：一部を変えて3回言う</li>
          <li>聞き分け：似た音を5問</li>
        </ol>
        <p>途中でやめても大丈夫です。最初の1つが終われば、その日は達成です。</p>
        <h2>ボタン</h2>
        <p>
          <b>言えない・迷った・言えた</b>：自分で判定します。これで次に出る日が決まります。正直に選んでください。
        </p>
        <p>
          <b>声なし</b>：電車など声を出せない場所で押すと、心の中で言う練習になります。
        </p>
        <p>
          <b>耳だけで聞く</b>：画面を見ずに、音だけで練習します。開始と終了の画面にあります。
        </p>
        <p>
          <b>録音（任意）</b>：自分の声を聞き比べたいときだけ使います。
        </p>
      </div>
      <div className="actions">
        <button className="primary" onClick={onClose}>
          練習に戻る
        </button>
      </div>
    </>
  );
}
