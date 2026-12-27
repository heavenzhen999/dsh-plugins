/**
 * 规则负例：`R-PKG-MIRROR-REGISTER`。
 *
 * @module scripts/rule-cases/r-pkg-mirror-register
 */

export default [
  {
    files: {
      'packages/dsh-figma-mcp/src/shared/mirror-fixture.ts': 'export const mirrorFixture = 1\n',
      'packages/dsh-ui-plus/src/shared/mirror-fixture.ts': 'export const mirrorFixture = 1\n',
    },
  },
]
