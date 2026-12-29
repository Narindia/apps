import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import hooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'test-results', 'screenshots', 'review', '*.html'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    plugins: { 'react-hooks': hooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      // 会話練習の文には仕様どおり全角空白が入る。
      'no-irregular-whitespace': ['error', { skipTemplates: true }],
    },
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },
);
