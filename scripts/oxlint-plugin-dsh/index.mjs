/**
 * `dsh` —— 本仓专用的 oxlint 规则插件入口（V3.2 编号）。
 *
 * 一条规则一个文件，文件名是 `docs/standards/` 条款编号的小写形态；每条规则只做单文件语法级判定。
 * 规则模块统一默认导出规则对象、具名导出规则名；本入口把模块收进数组中再组装成规则表。
 * 插件的规则清单由本文件导入；共享助手按职责放在 `scripts/base/ast/`、`rules/`、`scans/` 与
 * `core/`。
 *
 * @module scripts/oxlint-plugin-dsh
 */

import * as rule2 from './r-code-workspace-import.mjs'
import * as rule3 from './r-code-layer-direction.mjs'
import * as rule4 from './r-code-platform-imports.mjs'
import * as rule5 from './r-code-named-export.mjs'
import * as rule9 from './r-code-naming-case.mjs'
import * as rule45 from './r-code-naming-underscore.mjs'
import * as rule46 from './r-code-naming-value.mjs'
import * as rule11 from './r-code-no-as-never.mjs'
import * as rule13 from './r-docs-text-current.mjs'
import * as ruleModuleJsdoc from './r-docs-module-jsdoc.mjs'
import * as rule15 from './r-docs-export-tsdoc.mjs'
import * as ruleCommentReferences from './r-docs-comment-references.mjs'
import * as rule17 from './r-docs-todo-owner.mjs'
import * as rule18 from './r-host-effect-disposer.mjs'
import * as rule19 from './r-host-error-envelope.mjs'
import * as rule20 from './r-host-io-helpers.mjs'
import * as rule21 from './r-host-handler-errors.mjs'
import * as rule24 from './r-host-current-value.mjs'
import * as rule25 from './r-host-on-auto-unbind.mjs'
import * as rule26 from './r-host-apply-reentrant.mjs'
import * as rule27 from './r-host-optional-service.mjs'
import * as rule28 from './r-host-routes-factory.mjs'
import * as rule29 from './r-host-path-shared.mjs'
import * as rule30 from './r-host-loopback-guard.mjs'
import * as rule31 from './r-test-name-spec-file.mjs'
import * as rule32 from './r-test-no-skip.mjs'
import * as rule33 from './r-test-title-behavior.mjs'
import * as rule34 from './r-test-isolation.mjs'
import * as rule35 from './r-client-feature-files.mjs'
import * as rule36 from './r-client-export-name.mjs'
import * as rule37 from './r-client-props-interface.mjs'
import * as rule38 from './r-client-injected-api.mjs'
import * as rule39 from './r-client-one-component.mjs'
import * as rule40 from './r-client-copy-t.mjs'
import * as rule41 from './r-client-styles-modules.mjs'
import * as rule42 from './r-client-styles-no-inline.mjs'
import * as rule43 from './r-client-slot-constants.mjs'
import * as rule44 from './r-client-register-pure.mjs'
import { scopeOf } from '../base/rules/rule-scope.mjs'
import { compileScope } from '../base/rules/scope.mjs'
import { toRepoPath } from '../base/rules/targets.mjs'

const RULE_MODULES = [
  rule2,
  rule3,
  rule4,
  rule5,
  rule9,
  rule45,
  rule46,
  rule11,
  rule13,
  ruleModuleJsdoc,
  rule15,
  ruleCommentReferences,
  rule17,
  rule18,
  rule19,
  rule20,
  rule21,
  rule24,
  rule25,
  rule26,
  rule27,
  rule28,
  rule29,
  rule30,
  rule31,
  rule32,
  rule33,
  rule34,
  rule35,
  rule36,
  rule37,
  rule38,
  rule39,
  rule40,
  rule41,
  rule42,
  rule43,
  rule44,
]

/** 用文档范围给规则套一层统一入口过滤；存在性 / 过程域不进入本插件。 */
function scopedRule(mod) {
  const rule = mod.default
  const scope = scopeOf(mod.name)
  if (scope === null) throw new Error(`oxlint 规则缺少文档范围：${mod.name}`)
  const matcher = compileScope(scope)
  const create = rule.create
  return {
    ...rule,
    create(context) {
      const rel = toRepoPath(context.filename ?? context.getFilename?.() ?? '')
      if (!matcher.matches(rel)) return {}
      return create(context)
    },
  }
}

const plugin = {
  meta: { name: 'dsh' },
  rules: Object.fromEntries(RULE_MODULES.map((mod) => [mod.name, scopedRule(mod)])),
}

export default plugin
