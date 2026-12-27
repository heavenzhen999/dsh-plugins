/**
 * 规则负例：`R-PKG-SHARED-DEDUPE`。
 *
 * @module scripts/rule-cases/r-pkg-shared-dedupe
 */

export default [
  {
    files: {
      'packages/dsh-figma-mcp/src/shared/dedupe-fixture.ts':
        'export function fixtureDedupe(): number {\n  const first = 1\n  const second = 2\n  return first + second\n}\n',
      'packages/dsh-open-design-mcp/src/shared/dedupe-fixture.ts':
        'export function fixtureDedupe(): number {\n  const first = 1\n  const second = 2\n  return first + second\n}\n',
    },
  },
]
