import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

// Mark components and namespaces rendered in JSX so no-unused-vars can flag unused components and icons
const jsxUsagePlugin = {
  rules: {
    'jsx-uses-vars': {
      create(context) {
        return {
          JSXOpeningElement(node) {
            let nameNode = node.name
            while (nameNode && nameNode.type === 'JSXMemberExpression') {
              nameNode = nameNode.object
            }
            if (nameNode && nameNode.type === 'JSXIdentifier' && /^[A-Z_$]/.test(nameNode.name)) {
              context.sourceCode.markVariableAsUsed(nameNode.name, nameNode)
            }
            context.sourceCode.markVariableAsUsed('React', node)
          },
          JSXFragment(node) {
            context.sourceCode.markVariableAsUsed('React', node)
          },
        }
      },
    },
  },
}

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    plugins: {
      'local-jsx': jsxUsagePlugin,
    },
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      'local-jsx/jsx-uses-vars': 'error',
      'no-unused-vars': ['error', { varsIgnorePattern: '^_', argsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['src/context/**/*.{js,jsx}'],
    rules: {
      'react-refresh/only-export-components': ['error', { allowExportNames: ['useAuth', 'useAdminTheme', 'useDashboardMockData'] }],
    },
  },
])
