/**
 * 规则负例：`R-REPO-PATH-DEPTH`。
 *
 * @module scripts/rule-cases/r-repo-path-depth
 */

export default [
  {
    files: {
      'scripts/a/b/c/d/e/f/probe.mjs': 'export {}\n',
    },
  },
]
