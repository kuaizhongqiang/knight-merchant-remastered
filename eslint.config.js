import js from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import { layerBoundariesPlugin } from './tools/eslint-rules/layer-boundaries.mjs';

const root = import.meta.dirname.replace(/\\/g, '/').replace(/\/$/, '');

export default tseslint.config(
  {
    ignores: [
      'coverage/**',
      'dist/**',
      '.reference/**',
      'node_modules/**',
      'playwright-report/**',
      'test-results/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{js,mjs,cjs}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.node },
    },
  },
  {
    files: ['mockups/**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'script',
      globals: { ...globals.browser },
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.node },
    },
    plugins: {
      'react-hooks': reactHooks,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
    },
  },
  {
    files: ['src/**/*.{ts,tsx}', 'tools/**/*.{mjs,ts}'],
    plugins: {
      kmr: layerBoundariesPlugin,
    },
    rules: {
      'kmr/layer-boundaries': ['error', { root }],
    },
  },
  {
    files: ['src/core/**/*.ts', 'src/contracts/**/*.ts'],
    languageOptions: {
      globals: {
        window: 'off',
        document: 'off',
        localStorage: 'off',
        sessionStorage: 'off',
        fetch: 'off',
        setTimeout: 'off',
        setInterval: 'off',
      },
    },
    rules: {
      'no-restricted-globals': [
        'error',
        'window',
        'document',
        'localStorage',
        'sessionStorage',
        'fetch',
        'setTimeout',
        'setInterval',
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Date', property: 'now', message: 'core 禁止读取系统时钟' },
        { object: 'performance', property: 'now', message: 'core 禁止读取系统时钟' },
        { object: 'Math', property: 'random', message: 'core 禁止未播种随机数' },
      ],
    },
  },
  eslintConfigPrettier,
);
