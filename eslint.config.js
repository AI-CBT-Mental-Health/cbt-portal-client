import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import prettier from 'eslint-config-prettier'
import importX from 'eslint-plugin-import-x'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import react from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import globals from 'globals'

export default defineConfig([
  globalIgnores(['dist', 'node_modules', 'public/assets/**', 'e2e/**', 'playwright-report/**']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
      jsxA11y.flatConfigs.recommended,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { 'import-x': importX, react },
    settings: {
      'import-x/resolver': {
        node: true,
      },
      react: { version: 'detect' },
    },
    rules: {
      // QUAN TRỌNG: rule core `no-unused-vars` chạy trên scope analysis của
      // ESLint và KHÔNG hiểu cú pháp JSX — nên `<Star />` không được coi là
      // "đã dùng" và import/component đang dùng thật bị báo sai hàng loạt.
      // `react/jsx-uses-vars` đánh dấu các biến dùng trong JSX là đã dùng
      // để `no-unused-vars` không báo nhầm. Phải bật TRƯỚC no-unused-vars.
      'react/jsx-uses-vars': 'error',
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'import-x/order': [
        'warn',
        {
          groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
          'newlines-between': 'always',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],
      // jsx-a11y có vài rule strict quá với shadcn (vd: role-has-required-aria-props
      // trên Radix primitives). Hạ cấp thành warn thay vì error.
      'jsx-a11y/role-has-required-aria-props': 'warn',
      'jsx-a11y/no-interactive-element-to-noninteractive-role': 'warn',
    },
  },
  // PHẢI đặt cuối cùng: tắt tất cả rule ESLint có thể conflict với Prettier format.
  prettier,
])
