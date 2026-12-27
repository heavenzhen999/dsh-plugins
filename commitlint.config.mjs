/**
 * R-GOV-COMMIT-HEADER 提交首行的 commitlint 判定配置。
 *
 * 只保留 R-GOV-COMMIT-HEADER 的约束：首行形态、type 允许集、scope 形态、subject 非空、首行长度与合并提交豁免；
 * 关闭 config-conventional 中正文、脚注、大小写与句末标点等不属于 R-GOV-COMMIT-HEADER 的规则。
 *
 * @module commitlint.config
 */

const TYPES = ['feat', 'fix', 'docs', 'refactor', 'test', 'chore', 'build', 'ci', 'perf']

export default {
  extends: ['@commitlint/config-conventional'],
  parserPreset: {
    name: 'conventional-changelog-conventionalcommits',
    parserOpts: {
      headerPattern: /^([a-z]+)\(([a-z0-9-]+)\): (\S.*)$/,
      headerCorrespondence: ['type', 'scope', 'subject'],
    },
  },
  defaultIgnores: false,
  ignores: [(message) => message.startsWith('Merge ')],
  rules: {
    'header-max-length': [2, 'always', 72],
    'type-empty': [2, 'never'],
    'type-enum': [2, 'always', TYPES],
    'scope-empty': [2, 'never'],
    'subject-empty': [2, 'never'],
    'body-leading-blank': [0],
    'body-max-line-length': [0],
    'footer-leading-blank': [0],
    'footer-max-line-length': [0],
    'header-breaking-change': [0],
    'header-trim': [0],
    'subject-case': [0],
    'subject-full-stop': [0],
    'type-case': [0],
  },
}
