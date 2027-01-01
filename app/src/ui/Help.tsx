export function Help({ onClose }: { onClose: () => void }) {
  return (
    <>
      <div className="body help">
        <h1>使い方</h1>
        <p>毎日アプリを開いて、下の緑のボタンを押すだけです。1日約3〜5分です。</p>
        <h2>レッスンの中身</h2>
        <ol>
          <li>前に覚えた文を作る（2日目から）</li>
          <li>新しいことばを覚える</li>
          <li>ことばを並べて、文を作る</li>
          <li>見ないで声に出す</li>
          <li>ことばを1つ替えて、別の文を作る</li>
        </ol>
        <p>新しい文を1つ声に出すか、復習を1つ終えれば、その日は記録がつきます。</p>
        <h2>声を出せないとき</h2>
        <p>「記録・設定」の「声を出せない場所」で「心の中で言う」を選びます。</p>
        <h2>耳だけで聞く</h2>
        <p>画面を見ずに、音だけで練習します。最初の画面の下にあります。</p>
      </div>
      <div className="actions">
        <button className="primary" onClick={onClose}>
          戻る
        </button>
      </div>
    </>
  );
}
