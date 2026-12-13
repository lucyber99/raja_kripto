import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// core harus bisa diuji di Node tanpa browser (spesifikasi 4.1 poin 2).
const BROWSER_ONLY = [
  'window',
  'document',
  'navigator',
  'self',
  'globalThis',
  'crypto',
  'performance',
  'fetch',
  'localStorage',
  'sessionStorage',
  'ImageData',
  'ImageBitmap',
  'createImageBitmap',
  'HTMLCanvasElement',
  'OffscreenCanvas',
  'CanvasRenderingContext2D',
  'Blob',
  'File',
  'FileReader',
  'URL',
];

const layerRule = (layers, message) => [
  'error',
  { patterns: [{ regex: `(^|/)(${layers.join('|')})(/|$)`, message }] },
];

export default defineConfig([
  globalIgnores(['dist/', 'node_modules/']),
  js.configs.recommended,
  tseslint.configs.recommended,
  { languageOptions: { globals: globals.browser } },
  {
    files: ['src/core/**/*.ts'],
    rules: {
      'no-restricted-imports': layerRule(
        ['services', 'ui', 'state'],
        'core tidak boleh bergantung pada lapisan atas.',
      ),
      'no-restricted-globals': [
        'error',
        ...BROWSER_ONLY.map((name) => ({ name, message: 'core harus bebas API browser.' })),
      ],
    },
  },
  {
    files: ['src/services/**/*.ts'],
    rules: {
      'no-restricted-imports': layerRule(
        ['ui', 'state'],
        'services tidak boleh bergantung pada ui atau state.',
      ),
    },
  },
  {
    files: ['src/state/**/*.ts'],
    rules: {
      'no-restricted-imports': layerRule(['ui'], 'state tidak boleh bergantung pada ui.'),
    },
  },
  {
    files: ['tests/**/*.ts', 'xcheck/**/*.ts', '*.config.*'],
    languageOptions: { globals: globals.node },
  },
  prettier,
]);
