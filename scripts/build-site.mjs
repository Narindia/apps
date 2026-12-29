// GitHub Pagesで以前から公開しているページを、同じURLのまま残す。
import { copyFileSync } from 'node:fs';

for (const file of ['index.html', 'india-trip-prep.html']) copyFileSync(file, `dist/${file}`);
