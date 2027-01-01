import { basics } from '../core/content';
import { partKana } from '../core/lesson';
import type { Utterance } from '../core/types';
import { speak } from '../audio/speech';
import { useStore } from './store';

/** 文がどの語でできているか。言う順に並べ、押すとその語の音が鳴る。 */
export function Blocks({ u, base }: { u: Utterance; base?: Utterance }) {
  const { settings } = useStore();
  const female = settings.gender === 'f';
  const known = new Set(base?.parts.map((p) => p.hi));
  return (
    <ol className="blocks" aria-label="この文を作っている語">
      {u.parts.map((p, i) => {
        const changed = base !== undefined && !known.has(p.hi);
        const hi = female ? (p.hi_f ?? p.hi) : p.hi;
        return (
          <li key={i} className={changed ? 'changed' : ''}>
            <button onClick={() => void speak(hi)}>
              <b>{partKana(p, settings.gender)}</b>
              <span className="meaning">{p.ja}</span>
              <span className="deva" lang="hi">
                {hi}
              </span>
              {changed && <small>ここが替わった</small>}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/** 「文のしくみ」の全体。 */
export function Grammar({ onClose }: { onClose: () => void }) {
  const { voice, settings } = useStore();
  return (
    <>
      <div className="body">
        <h1>文のしくみ</h1>
        <p className="muted">覚えなくて大丈夫です。分からなくなったら読みます。</p>
        <ol className="basics">
          {basics.map((b) => (
            <li key={b.id}>
              <h2>{b.title_ja}</h2>
              <p>{b.body_ja}</p>
              {b.examples.map((e) => (
                <div className="example" key={e.hi}>
                  <p className="kana-big">{e.kana}</p>
                  <p className="deva" lang="hi">
                    {e.hi}
                  </p>
                  {settings.romaji && <p lang="hi-Latn">{e.iast}</p>}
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
      </div>
      <div className="actions">
        <button className="primary" onClick={onClose}>
          戻る
        </button>
      </div>
    </>
  );
}
