import { basename } from 'node:path'
import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

const pageFileName = {
  meta: {
    type: 'problem',
    messages: { mismatch: '独立页面 {{name}} 应单独实现于 {{name}}.tsx。' },
  },
  create(context) {
    const file = basename(context.filename)
    function check(node) {
      const statement = node.type === 'VariableDeclarator' ? node.parent : node
      if (!['Program', 'ExportNamedDeclaration', 'ExportDefaultDeclaration'].includes(statement.parent.type)) return
      const name = node.id?.name
      if (name && /^[A-Z]\w*Page$/.test(name) && file !== name + '.tsx') {
        context.report({ node: node.id, messageId: 'mismatch', data: { name } })
      }
    }
    return {
      FunctionDeclaration: check,
      ClassDeclaration: check,
      VariableDeclarator: check,
    }
  },
}

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['src/prototypes/game-companion-client/pages/**/*.tsx'],
    plugins: { client: { rules: { 'page-file-name': pageFileName } } },
    rules: { 'client/page-file-name': 'error' },
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
])
