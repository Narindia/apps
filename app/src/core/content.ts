import basicsJson from '../../../content/basics.json';
import phrasesJson from '../../../content/phrases.json';
import scenesJson from '../../../content/scenes.json';
import soundsJson from '../../../content/sounds.json';
import type { Basic, Phrase, Scene, SoundPair } from './types';

// 形式は `npm run validate:content` が保証する。
export const phrases = (phrasesJson as Phrase[]).slice().sort((a, b) => a.priority - b.priority);
export const scenes = scenesJson as Scene[];
export const soundPairs = soundsJson as SoundPair[];
export const phraseById = new Map(phrases.map((p) => [p.id, p]));
export const sceneById = new Map(scenes.map((s) => [s.id, s]));
export const basics = basicsJson as Basic[];
