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
  globalIgnores([
    'dist',
    'node_modules',
    '.cursor/**',
    'public/vendor/**',
    'e2e/**',
    'playwright-report/**',
  ]),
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
      // Chặn lỗi TDZ: `const` dùng trước khi khai báo → runtime throw
      // `ReferenceError: Cannot access 'X' before initialization` → trang trắng.
      // Chỉ bật cho `variables` — `functions` được hoisting nên dùng trước
      // khai báo vẫn hợp lệ.
      'no-use-before-define': ['error', { functions: false, classes: false, variables: true }],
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

      // ─── `no-redundant-roles` + Tailwind preflight ────────────────────
      //
      // Rule này cho rằng `<ol>`/`<li>` ĐÃ có implicit role nên khai báo
      // `role="list"`/`role="listitem"` là thừa. Điều đó chỉ đúng khi browser
      // suy ra semantics từ tag — nhưng Tailwind v4 preflight đặt:
      //
      //   node_modules/tailwindcss/preflight.css:202-205
      //     ol, ul, menu { list-style: none; margin: 0; padding: 0; }
      //
      // Safari (WebKit) coi một `<ol>` bị `list-style: none` là **không còn
      // là list** → mất ngữ nghĩa "danh sách" trong accessibility tree, AT
      // và reader mode bỏ qua nó.
      //
      // Khuyến nghị chuẩn (WebKit/Safari accessibility): khai báo role tường
      // minh để khôi phục semantics. Option của rule key theo **tên element**.
      'jsx-a11y/no-redundant-roles': ['error', { ol: ['list'], li: ['listitem'], ul: ['list'] }],

      // ─── `no-noninteractive-tabindex` + vùng cuộn ─────────────────────
      //
      // Khung cuộn cố định (`max-h` + `overflow-y-auto`) phải có
      // `tabIndex={0}` để người dùng bàn phím (và screen reader) có thể
      // cuộn vào bên trong — nếu không, vùng này không thể tiếp cận bằng
      // bàn phím. Đây là khuyến nghị chuẩn của WAI-ARIA cho "scrollable
      // region" (https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/).
      //
      // Rule mặc định cấm `tabIndex` trên role không interactive (region,
      // group, …) → cho phép riêng `region` để dùng cho khung cuộn.
      'jsx-a11y/no-noninteractive-tabindex': ['error', { tags: [], roles: ['region'] }],
    },
  },
  {
    // ─── File chạy ở Node, không chạy ở browser ──────────────────────
    // `vite.config.js`, `vitest.config.js`, `playwright.config.js` và các
    // helper test dùng `process`, `Buffer`, `__dirname` — đều là global của
    // Node. Không khai báo `globals.node` thì ESLint báo `no-undef` (27 lỗi).
    //
    // Vì sao không bỏ qua file này: chúng là **config thật** của build/test,
    // lint sạch trên đó là điều kiện để CI đáng tin. Bỏ qua = che lỗi.
    files: ['*.config.js', 'tests/**/*.js', 'playwright.config.js'],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
    rules: {
      // Thư mục `tests/` KHÔNG phải code React. Nhưng plugin `react-hooks`
      // nhận diện `use` (callback của Playwright fixture) là React hook và
      // báo `rules-of-hooks` — 10 lỗi giả. Tắt rule cho scope này.
      'react-hooks/rules-of-hooks': 'off',
    },
  },
  // PHẢI đặt cuối cùng: tắt tất cả rule ESLint có thể conflict với Prettier format.
  prettier,
])
