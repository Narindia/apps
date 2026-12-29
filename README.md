# apps

- `index.html`：Life Goal Tracker
- `india-trip-prep.html`：インド出張準備チェックリスト
- `app/`：日本語で学ぶヒンディー語スピーキングアプリ（仕様は `docs/SPEC.md`）

`main` に入ると GitHub Actions が GitHub Pages に公開します（ヒンディー語アプリは `/apps/hindi/`）。

```sh
npm ci
npm run check   # 型検査、lint、単体テスト、教材検証
npm run e2e     # 要 CHROME_PATH
npm run export:review
```
