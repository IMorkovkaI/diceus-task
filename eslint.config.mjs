import js from '@eslint/js';
import ts from 'typescript-eslint';
import angular from 'angular-eslint';

export default ts.config(
  { ignores: ['dist/**', '.angular/**', 'coverage/**', 'test-results/**', 'tmp/**'] },
  {
    files: ['**/*.ts'],
    extends: [js.configs.recommended, ...ts.configs.recommended, ...angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
    rules: { '@typescript-eslint/no-explicit-any': 'error' },
  },
  {
    files: ['**/*.html'],
    ignores: ['src/index.html'],
    extends: [...angular.configs.templateRecommended, ...angular.configs.templateAccessibility],
  },
);
