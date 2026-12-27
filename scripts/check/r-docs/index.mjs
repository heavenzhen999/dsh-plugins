/**
 * `pnpm check:docs` —— `R-DOCS` 组文档与注释规则入口。
 *
 * 规则文件由本入口直接静态导入，按条款编号顺序执行；可传规则编号过滤。
 *
 * @module scripts/check/r-docs
 */

import { violations } from '../../base/core/violations.mjs'
import { report } from '../../base/core/report.mjs'
import { check as rDocsBilingual } from './r-docs-bilingual.mjs'
import { check as rDocsCommandCwd } from './r-docs-command-cwd.mjs'
import { check as rDocsCommentReferencesStyle } from './r-docs-comment-references-style.mjs'
import { check as rDocsLinkReference } from './r-docs-link-reference.mjs'
import { check as rDocsLinkTarget } from './r-docs-link-target.mjs'
import { check as rDocsReadmeLanguages } from './r-docs-readme-languages.mjs'
import { check as rDocsReadmePluginFile } from './r-docs-readme-plugin-file.mjs'
import { check as rDocsReadmeRootFile } from './r-docs-readme-root-file.mjs'
import { check as rDocsReadmeSharedFile } from './r-docs-readme-shared-file.mjs'
import { check as rDocsTextCurrentDocs } from './r-docs-text-current-docs.mjs'
import { check as rDocsTodoFile } from './r-docs-todo-file.mjs'
import { check as rDocsTodoFileName } from './r-docs-todo-file-name.mjs'

const CHECKS = [
  rDocsBilingual,
  rDocsCommandCwd,
  rDocsCommentReferencesStyle,
  rDocsLinkReference,
  rDocsLinkTarget,
  rDocsReadmeLanguages,
  rDocsReadmePluginFile,
  rDocsReadmeRootFile,
  rDocsReadmeSharedFile,
  rDocsTextCurrentDocs,
  rDocsTodoFile,
  rDocsTodoFileName,
]
const requested = process.argv.slice(2)
const names = requested.length > 0 ? requested : CHECKS.map((check) => check.name)

for (const name of names) {
  const check = CHECKS.find((item) => item.name === name)
  if (check === undefined) {
    console.log('check:docs 失败（1 处）')
    console.log(`-: -: 未知检查项「${name}」`)
    process.exit(1)
  }
  check.run()
}
process.exit(report('check:docs', violations, `扫描 ${names.length} 项`))
