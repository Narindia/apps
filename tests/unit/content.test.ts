import { describe, expect, it } from 'vitest';
import basics from '../../content/basics.json';
import phrases from '../../content/phrases.json';
import scenes from '../../content/scenes.json';
import sounds from '../../content/sounds.json';
import { validateContent } from '../../scripts/content-schema';

const copy = () => structuredClone({ phrases, scenes, sounds, basics });

describe('教材の検証', () => {
  it('同梱の教材は合格し、30フレーズある', () => {
    expect(validateContent(copy())).toEqual([]);
    expect(phrases).toHaveLength(30);
    expect(phrases.some((p) => p.review_status === 'native_checked')).toBe(false);
  });
  it('IDの重複を見つける', () => {
    const d = copy();
    d.phrases[1]!.id = d.phrases[0]!.id;
    expect(validateContent(d).join()).toContain('重複');
  });
  it('NFCでない文字を見つける', () => {
    const d = copy();
    d.phrases[0]!.ja = 'が'.normalize('NFD');
    expect(validateContent(d).join()).toContain('NFC');
  });
  it('女性形の欠けを見つける', () => {
    const d = copy();
    delete (d.phrases[0]!.speaker_forms as { f?: unknown }).f;
    expect(validateContent(d)).not.toEqual([]);
  });
  it('語数の超過を見つける', () => {
    const d = copy();
    const long = 'क ख ग घ च छ ज';
    d.phrases[0]!.hi = long;
    d.phrases[0]!.speaker_forms.m.hi = long;
    expect(validateContent(d).join()).toContain('語数');
  });
});

describe('組み立て', () => {
  it('語を並べて全文にならなければ失敗する', () => {
    const d = copy();
    d.phrases[0]!.parts.reverse();
    expect(validateContent(d).join()).toContain('parts');
  });
});
