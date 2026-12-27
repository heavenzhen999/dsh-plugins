/**
 * 规则负例：`R-REPO-PATH-NO-REPEAT`。
 *
 * @module scripts/rule-cases/r-repo-path-no-repeat
 */

export default [
  {
    files: {
      'packages/dsh-ui-plus/src/shared/shared/probe.mjs': 'export {}\n',
    },
  },
]
