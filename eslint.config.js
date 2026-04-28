import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';
import reactPlugin from 'eslint-plugin-react';
import reactHooksPlugin from 'eslint-plugin-react-hooks';
import tsParser from '@typescript-eslint/parser';

export default [
  {
    ignores: ['dist/**/*']
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaFeatures: { jsx: true },
        ecmaVersion: 'latest',
        sourceType: 'module',
      },
    },
    plugins: {
      // react: reactPlugin,
      // 'react-hooks': reactHooksPlugin,
    },
    rules: {
      // ...reactPlugin.configs.recommended.rules,
      // ...reactHooksPlugin.configs.recommended.rules,
      // 'react/react-in-jsx-scope': 'off',
    },
    settings: {
      react: {
        version: 'detect',
      },
    },
  },
  firebaseRulesPlugin.configs['flat/recommended']
];
