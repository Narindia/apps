import type { ReactNode } from 'react';

/** いまの画面でやること。どの問題にも出す。 */
export function Todo({ children }: { children: ReactNode }) {
  return <p className="todo">{children}</p>;
}

export function Help({ onClose }: { onClose: () => void }) {
  return (
    <>
      <div className="body help">
        <h1>使い方</h1>
        <p>毎日アプリを開いて、上の緑の枠に書いてあるとおりに進むだけです。全部で約5分です。</p>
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
          <b>心の中で言う</b>：電車など、声を出せない場所で押します。
        </p>
        <p>
          <b>耳だけ</b>：画面を見ずに、音だけで練習します。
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
