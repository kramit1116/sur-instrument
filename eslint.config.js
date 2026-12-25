import js from '@eslint/js';
import ts from 'typescript-eslint';

export default ts.config(
  { ignores: ['dist', 'shots', 'node_modules', 'tools', 'prototype'] },
  js.configs.recommended,
  ...ts.configs.recommended,
);
