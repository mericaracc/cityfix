import js from '@eslint/js';
import globals from 'globals';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';

export default [
  { ignores: ['dist'] },
  js.configs.recommended,
  {
    files: ['**/*.{js,jsx}'],
    plugins: { react, 'react-hooks': reactHooks },
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    settings: { react: { version: 'detect' } },
    rules: {
      ...react.configs.recommended.rules,
      ...react.configs['jsx-runtime'].rules, // no "import React" needed
      // Only the two classic hooks rules. The newer React Compiler rules in plugin v7
      // (e.g. set-state-in-effect) are left out because this project does not use the compiler.
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      // Plain JS project without TypeScript or PropTypes, so prop types are not checked.
      'react/prop-types': 'off',
    },
  },
  {
    // Config files run in Node, not in the browser.
    files: ['*.config.js'],
    languageOptions: { globals: globals.node },
  },
];
