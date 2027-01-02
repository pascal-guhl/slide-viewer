import js from '@eslint/js';
import angular from 'angular-eslint';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Named constants instead of fixed values, see CLAUDE.md. no-magic-numbers checks the numbers.
const ALLOWED_NUMBERS = { ignore: [-1, 0, 1, 2] };
const COMPARED_STRING = {
  selector:
    ':matches(BinaryExpression[operator=/^[!=]==?$/]:not(:has(> UnaryExpression[operator="typeof"])), SwitchCase) > Literal[raw=/^[\'"]/]',
  message: 'Compare with a named constant from an `as const` object.',
};
// Not the texts that a call gets: most of them are error messages or names from Node.
const FIXED_TEXT = {
  selector:
    ':matches(Property > Literal.value, :matches(LogicalExpression, AssignmentPattern, ConditionalExpression, MemberExpression, ReturnStatement, ArrowFunctionExpression, AssignmentExpression, VariableDeclarator) > Literal)[raw=/^[\'"].*[a-z]/i]',
  message: 'Give the text a name in a .constants.ts file.',
};

// A short arrow function inside another function is fine.
const FUNCTION = {
  selector:
    ':matches(Program, ExportNamedDeclaration) > VariableDeclaration > VariableDeclarator > :matches(ArrowFunctionExpression, FunctionExpression).init',
  message: 'Declare it with function.',
};
// The files that CLAUDE.md asks for. A type that typeof derives from a value stays with the value.
const FILE_PER_KIND = [
  {
    selector:
      ':matches(Program, ExportNamedDeclaration) > TSTypeAliasDeclaration:not(:has(TSTypeQuery))',
    message: 'Put the type into a .types.ts file beside the code.',
  },
  {
    selector:
      ':matches(Program, ExportNamedDeclaration) > VariableDeclaration > VariableDeclarator > :matches(Literal, UnaryExpression, ArrayExpression, ObjectExpression, TSAsExpression, TSSatisfiesExpression).init',
    message: 'Put the fixed value into a .constants.ts file, for tests into .test-data.ts.',
  },
];
const LOOP = {
  selector:
    ':matches(ForStatement, ForInStatement, ForOfStatement, WhileStatement, DoWhileStatement)',
  message: 'Describe the result with map, filter, flatMap or find. Otherwise give the reason.',
};
const IN_TESTS = [FUNCTION, ...FILE_PER_KIND, LOOP];
const IN_CODE = [...IN_TESTS, COMPARED_STRING];

const FASTIFY = {
  group: ['fastify', '@fastify/*'],
  message: 'Only app.ts and the .routes.ts files know Fastify.',
};
const AWS_SDK = { group: ['@aws-sdk/*'], message: 'Only s3-client.ts knows the AWS SDK.' };
const TAKE_AS_PARAMETER = 'Take it as a parameter. buildApp puts the parts together.';
// The table in apps/api/CLAUDE.md: of the other topics, only the types of storage are open.
const OTHER_TOPICS = [
  { group: ['**/app/**', '**/site/**', '**/slides/**'], message: TAKE_AS_PARAMETER },
  { group: ['**/storage/**'], allowTypeImports: true, message: TAKE_AS_PARAMETER },
];

// The last block that fits a file replaces the earlier ones, so each names everything.
function withoutImports(...patterns) {
  return { 'no-restricted-imports': ['error', { patterns }] };
}

export default defineConfig(
  globalIgnores(['**/dist/', '**/.angular/', '**/playwright-report/', '**/test-results/']),
  {
    files: ['**/*.mjs'],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node },
    rules: {
      'no-magic-numbers': ['error', ALLOWED_NUMBERS],
      'no-restricted-syntax': ['error', COMPARED_STRING],
    },
  },
  {
    files: ['tools/**/*.mjs'],
    rules: { 'no-restricted-syntax': ['error', COMPARED_STRING, FUNCTION] },
  },
  {
    files: ['**/*.ts'],
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
    languageOptions: {
      // By name, because in an editor one ESLint process can serve several copies of the project.
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
      // Allows () => store.dispatch(...) as a one-line handler.
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
      // An Angular component without members is still a component.
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/no-magic-numbers': [
        'error',
        { ...ALLOWED_NUMBERS, ignoreReadonlyClassProperties: true },
      ],
      'no-restricted-syntax': ['error', ...IN_CODE],
    },
  },
  {
    files: ['apps/web/**/*.ts'],
    extends: [angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
    rules: {
      'no-restricted-syntax': [
        'error',
        ...IN_CODE,
        {
          selector:
            'ClassDeclaration:has(> Decorator[expression.callee.name="Component"]) CallExpression[callee.property.name="subscribe"]',
          message: 'Components read with selectSignal or toSignal.',
        },
      ],
    },
  },
  {
    // Components in a ui folder are dumb. They may know the types of the state, not the store.
    files: ['apps/web/src/app/**/ui/**/*.ts'],
    rules: withoutImports({
      group: ['@ngrx/*', '**/state/**', '**/loader/**', '**/renderer/**'],
      allowTypeImports: true,
      message: 'Take the value as an input and report with an output.',
    }),
  },
  {
    // Not the web app: Angular, NgRx and WebGPU take many texts, and nearly all are their own names.
    files: ['{apps/api,packages,e2e}/**/*.ts'],
    rules: { 'no-restricted-syntax': ['error', ...IN_CODE, FIXED_TEXT] },
  },
  { files: ['apps/api/**/*.ts'], rules: withoutImports(FASTIFY, AWS_SDK) },
  { files: ['apps/api/src/app/app.ts'], rules: withoutImports(AWS_SDK) },
  {
    files: ['apps/api/src/{site,slides,storage}/**/*.ts'],
    ignores: ['**/*.{test,test-helpers}.ts'],
    rules: withoutImports(...OTHER_TOPICS, FASTIFY, AWS_SDK),
  },
  { files: ['apps/api/src/**/*.routes.ts'], rules: withoutImports(...OTHER_TOPICS, AWS_SDK) },
  { files: ['apps/api/src/**/s3-client.ts'], rules: withoutImports(...OTHER_TOPICS, FASTIFY) },
  {
    // Tests state their expected values directly.
    files: ['**/*.{test,spec,test-data,test-helpers}.ts'],
    rules: {
      '@typescript-eslint/no-magic-numbers': 'off',
      'no-restricted-syntax': ['error', ...IN_TESTS],
    },
  },
  {
    // Here types and fixed values belong. A configuration is itself the place for its values.
    files: ['**/*.{types,constants,test-data,config}.ts', '**/app.routes.ts'],
    rules: { 'no-restricted-syntax': ['error', FUNCTION] },
  },
  {
    files: ['apps/web/**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
  },
);
