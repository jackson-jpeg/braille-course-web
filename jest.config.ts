import type { Config } from 'jest';
import nextJest from 'next/jest.js';

const createJestConfig = nextJest({ dir: './' });

const config: Config = {
  testEnvironment: 'jsdom',
  setupFiles: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
  },
  testPathIgnorePatterns: [
    '<rootDir>/.next/',
    '<rootDir>/node_modules/',
    '<rootDir>/__tests__/helpers/',
    '<rootDir>/__tests__/.*/fixtures/',
    '<rootDir>/__tests__/fixtures/',
  ],
};

// domutils 4 (forced by the npm audit override in package.json, for the mailparser chain) and its own dependencies
// ship as ES modules only. Node 22 loads them from htmlparser2's CommonJS build, but Jest's module loader cannot, so
// Jest transforms them too: they join the packages next/jest already transforms (next.config transpilePackages).
// next/jest only lets a config append ignore patterns, not change its own, so they are rewritten once it is built.
const ESM_ONLY = ['domutils', 'dom-serializer', 'domelementtype', 'domhandler', 'entities'];

export default async function jestConfig() {
  const built = await createJestConfig(config)();
  const patterns = (built.transformIgnorePatterns ?? []).map((p) =>
    p.startsWith('/node_modules/') ? p.replace('(?!(', `(?!(${ESM_ONLY.join('|')}|`) : p,
  );
  if (!patterns.some((p) => p.includes('domutils'))) throw new Error('jest.config: next/jest ignore patterns changed');
  return { ...built, transformIgnorePatterns: patterns };
}
