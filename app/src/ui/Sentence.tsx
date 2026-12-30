import { basics } from '../core/content';
import type { Utterance } from '../core/types';
import { speak } from '../audio/speech';
import { useStore } from './store';

/**
 * 文の組み立て：語ごとの意味と役割を、言う順に並べる。
 * base を渡すと、元の文から入れ替わった語に印をつける。
 */
export function Parts({ u, base }: { u: Utterance; base?: Utterance }) {
  const { settings } = useStore();
  const female = settings.gender === 'f';
  const known = new Set(base?.parts.map((p) => p.hi));
  return (
    <table className="parts">
      <caption>組み立て（上から順に言います）</caption>
      <tbody>
        {u.parts.map((p, i) => {
          const changed = base !== undefined && base !== u && !known.has(p.hi);
          return (
            <tr key={i} className={changed ? 'changed' : ''}>
              <th scope="row">
                <span lang="hi-Latn">{female ? (p.iast_f ?? p.iast) : p.iast}</span>
                <span className="deva" lang="hi">
                  {female ? (p.hi_f ?? p.hi) : p.hi}
                </span>
              </th>
              <td>
                {p.ja}
                <small>
                  {p.role}
                  {changed ? '・入れ替えた語' : ''}
                </small>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function BasicList({ limit }: { limit?: number }) {
  const { voice } = useStore();
  return (
    <ol className="basics">
      {basics.slice(0, limit).map((b) => (
        <li key={b.id}>
          <h2>{b.title_ja}</h2>
          <p>{b.body_ja}</p>
          {b.examples.map((e) => (
            <div className="example" key={e.hi}>
              <p lang="hi-Latn">{e.iast}</p>
              <p className="deva" lang="hi">
                {e.hi}
              </p>
              <p className="muted">{e.ja}</p>
              {voice === 'ready' && (
                <button className="soft" onClick={() => void speak(e.hi)}>
                  ▶ 聞く
                </button>
              )}
            </div>
          ))}
        </li>
      ))}
    </ol>
  );
}

/** 「文のしくみ」の全体。 */
export function Grammar({ onClose }: { onClose: () => void }) {
  return (
    <>
      <div className="body">
        <h1>文のしくみ</h1>
        <p className="muted">覚えなくて大丈夫です。分からなくなったら戻って読みます。</p>
        <BasicList />
      </div>
      <div className="actions">
        <button className="primary" onClick={onClose}>
          戻る
        </button>
      </div>
    </>
  );
}

/** 初日の最初の単語を見る前に、3つだけ。 */
export function FirstBasics({ onDone }: { onDone: () => void }) {
  return (
    <>
      <div className="body">
        <h1>始める前に、3つだけ</h1>
        <p className="muted">これで最初の文が読めます。ほかは「文のしくみ」でいつでも読めます。</p>
        <BasicList limit={3} />
      </div>
      <div className="actions">
        <button className="primary" onClick={onDone}>
          最初の文へ
        </button>
      </div>
    </>
  );
}
