import { readFileSync } from 'node:fs';
import { validateContent } from './content-schema';

const read = (name: string) => JSON.parse(readFileSync(`content/${name}.json`, 'utf8')) as unknown;
const data = { phrases: read('phrases'), scenes: read('scenes'), sounds: read('sounds'), basics: read('basics') };
const errors = validateContent(data);
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`教材OK：フレーズ${(data.phrases as unknown[]).length}、聞き分け${(data.sounds as unknown[]).length}組`);
