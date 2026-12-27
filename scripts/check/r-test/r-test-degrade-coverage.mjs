/**
 * 规则名称：R-TEST-DEGRADE-COVERAGE · 每条降级路径必须有 spec 覆盖
 *
 * 条款：
 * 每条降级路径遵守以下登记与覆盖规则：
 *
 * - 能力键以本仓某包短名为前缀且在登记表内唯一。
 * - 服务读取口 `ctx.get('<name>')` 已登记。
 * - 动态实参读取口须由登记行位置覆盖本文件。
 * - 降级点代码位置存在实际文件。
 * - 降级点代码位置仍有对应读取口。
 * - 降级点登记覆盖它的 spec。
 * - 降级点登记的 spec 路径存在。
 * - 降级点代码位置带 `// degrade: <key>` 标记。
 *
 *
 * 范围：`docs/standards/05-测试与能力降级.md`、`packages/* /src/** /*.{ts,tsx}`、`packages/* /tests/** /*.{ts,tsx}`
 *
 * @module scripts/check/r-test/r-test-degrade-coverage.mjs
 */

import { join } from 'node:path'
import { readDegradeRegistry } from '../../base/ast/standards.mjs'
import { fileExists, readText, REPO_ROOT, srcFiles, packages } from '../../base/core/repo.mjs'
import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-TEST-DEGRADE-COVERAGE'

// ---------------------------------------------------------------------------
// degrade：降级点登记表 ⇄ 服务读取口 ⇄ spec 标记（R-TEST-DEGRADE-COVERAGE）
//
// 登记表是「哪些降级点存在」的唯一登记面，落在 `docs/standards/05-测试与能力降级.md` 的
// 「降级点登记」节，四列：能力键 / 来源 / 代码 / spec（读取器见 `scripts/base/ast/standards.mjs` 的
// `readDegradeRegistry()`）。本段判四件事——读取口没有登记行（新增未登记）、登记行没有
// 带 `// degrade: <key>` 标记的 spec（缺覆盖）、`ctx-get` 行的代码位置已无读取口（登记
// 已失效）、登记表解析到零行（判定无法执行，不静默放行）。
// ---------------------------------------------------------------------------
/** 降级点登记表的承载文件。 */
const DEGRADE_REGISTRY = 'docs/standards/05-测试与能力降级.md'

/** ctx 的接收者别名：`const seam = ctx as unknown as ServiceSeam`。 */
const CTX_ALIAS = /^\s*(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*ctx\s+as\b/

/** 动态实参读取口（实参不是字符串字面量）在登记表里的 `spec` 占位：缺覆盖。 */
const DEGRADE_NO_SPEC = '—'

/**
 * 服务读取口的调用形态：`ctx.get('x')` / `ctx.get?.('x')` / `ctx?.get?.('x')`，
 * 以及经别名后的同形调用。实参不是字符串字面量时第三组捕获为空（动态读取口）。
 *
 * @param {string[]} receivers - 接收者名（`ctx` 加本文件的别名）。
 * @returns {RegExp} 带 `g` 标志的逐行匹配式。
 */
function serviceReadPattern(receivers) {
  return new RegExp(
    `(?<![\\w$])(?:${receivers.join('|')})\\s*(?:\\?\\.|\\.)\\s*get\\s*(?:\\?\\.|\\.)?\\s*\\(\\s*(?:'([^']+)'|"([^"]+)"|\`([^\`]+)\`)?`,
    'g',
  )
}

/** 服务名的 kebab 形态（`deepseekAccount` → `deepseek-account`）：能力键的后半段。 */
function capabilityOf(serviceName) {
  return serviceName.replaceAll(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
}

/** kebab 能力名反推服务名（`deepseek-account` → `deepseekAccount`）：登记行 → 代码位置。 */
function serviceNameOf(capability) {
  return capability.replaceAll(/-([a-z0-9])/g, (_, letter) => letter.toUpperCase())
}

/**
 * 扫 `packages/<包>/src/**` 的服务读取口。
 *
 * 只认「代码行」上的读取口：注释里引用 `ctx.get('x')` 是说明，不是降级点。别名只认
 * `const <名> = ctx as …`（仓内四包的生产读取口都走这一形态），不做跨函数的数据流。
 *
 * @returns {{ sites: Array<{ pkg: object, path: string, line: number, name: string | null }>,
 *   byPath: Map<string, { names: Set<string>, dynamic: boolean, text: string }> }} 读取口与按文件的索引。
 */
function serviceReadSites() {
  const sites = []
  const byPath = new Map()
  for (const pkg of packages) {
    for (const path of srcFiles(pkg)) {
      const text = readText(join(REPO_ROOT, path))
      const lines = text.split('\n')
      const receivers = ['ctx']
      for (const line of lines) {
        const match = CTX_ALIAS.exec(line)
        if (match !== null) receivers.push(match[1])
      }
      const pattern = serviceReadPattern(receivers)
      const record = { names: new Set(), dynamic: false, text }
      lines.forEach((line, index) => {
        const trimmed = line.trim()
        if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) return
        pattern.lastIndex = 0
        for (let match = pattern.exec(line); match !== null; match = pattern.exec(line)) {
          const name = match[1] ?? match[2] ?? match[3] ?? null
          sites.push({ pkg, path, line: index + 1, name })
          if (name === null) record.dynamic = true
          else record.names.add(name)
        }
      })
      if (record.names.size > 0 || record.dynamic) byPath.set(path, record)
    }
  }
  return { sites, byPath }
}

/**
 * 登记行「代码」列的路径：`packages/<包>/x.ts:194、…` 按 `、` 切分，
 * 去掉行号（行号只供人读，判定到文件级）与括注。
 *
 * @param {string} code - 登记行的代码位置单元格（已去反引号）。
 * @returns {string[]} 仓内相对路径，按单元格顺序。
 */
function registryCodePaths(code) {
  return code
    .split('、')
    .map((entry) =>
      entry
        .trim()
        .replace(/\s*（[^）]*）\s*$/u, '')
        .replace(/:\d+(?:-\d+)?$/u, ''),
    )
    .filter((entry) => entry !== '')
}

/** 能力键的属主包：包短名是键的前缀（取最长匹配，避免短名前缀吃掉长名）。 */
function ownerOfKey(key) {
  return [...packages].sort((a, b) => b.short.length - a.short.length).find((pkg) => key.startsWith(`${pkg.short}-`))
}

function run() {
  const rows = readDegradeRegistry()
  if (rows.length === 0) {
    addUnableToJudge(
      RULE_NAME,
      DEGRADE_REGISTRY,
      '降级点登记表解析到零行（登记节缺失或四列表头不符），degrade 段判定无法执行：补出四列登记表后复跑',
    )
    return
  }
  const { sites, byPath } = serviceReadSites()
  if (sites.length === 0) {
    addUnableToJudge(
      RULE_NAME,
      DEGRADE_REGISTRY,
      '未扫到任何服务读取口（ctx.get），degrade 段判定无法执行：读取口判定面失效',
    )
    return
  }

  // 登记表按能力键唯一：重复行会让「一行一个降级点」与「读取口数 = 登记行数」都失真。
  const registered = new Set()
  for (const row of rows) {
    if (registered.has(row.key)) {
      addViolation(RULE_NAME, DEGRADE_REGISTRY, `能力键 ${row.key} 重复登记（登记表按能力键唯一）`)
    }
    registered.add(row.key)
  }

  // 正向：每个读取口都要有登记行。
  for (const site of sites) {
    if (site.name !== null) {
      const key = `${site.pkg.short}-${capabilityOf(site.name)}`
      if (!registered.has(key)) {
        addViolation(RULE_NAME, site.path, `服务读取口 ctx.get('${site.name}') 未登记（能力键 ${key}）`, site.line)
      }
      continue
    }
    const covered = rows.some((row) => registryCodePaths(row.code).includes(site.path))
    if (!covered) {
      addViolation(
        RULE_NAME,
        site.path,
        '动态实参的服务读取口未登记：能力键无法由实参反推，须由登记行的代码位置覆盖本文件',
        site.line,
      )
    }
  }

  // 反向与覆盖：登记行的代码位置有效、且覆盖它的 spec 带标记。
  for (const row of rows) {
    const owner = ownerOfKey(row.key)
    if (owner === undefined) {
      addUnableToJudge(RULE_NAME, DEGRADE_REGISTRY, `能力键 ${row.key} 不以任何包短名为前缀（判定无法执行）`)
      continue
    }
    const serviceName = serviceNameOf(row.key.slice(owner.short.length + 1))
    const paths = registryCodePaths(row.code)
    const existing = paths.filter((path) => fileExists(join(REPO_ROOT, path)))
    if (existing.length === 0) {
      addViolation(RULE_NAME, DEGRADE_REGISTRY, `降级点 ${row.key} 的代码位置无实际文件（登记已失效）`)
    } else if (row.source === 'ctx-get') {
      const hit = existing.some((path) => {
        const record = byPath.get(path)
        if (record === undefined) return false
        if (record.names.has(serviceName)) return true
        // 动态读取口：服务名以字符串实参的形式出现在该文件（能力键仍是指名登记）。
        return record.dynamic && record.text.includes(`'${serviceName}'`)
      })
      if (!hit) {
        addViolation(RULE_NAME, DEGRADE_REGISTRY, `降级点 ${row.key} 的代码位置已无对应读取口（登记已失效）`)
      }
    }

    if (row.spec === '' || row.spec === DEGRADE_NO_SPEC) {
      addViolation(RULE_NAME, DEGRADE_REGISTRY, `降级点 ${row.key} 未登记覆盖它的 spec（降级路径缺覆盖）`)
      continue
    }
    if (!fileExists(join(REPO_ROOT, row.spec))) {
      addViolation(RULE_NAME, DEGRADE_REGISTRY, `降级点 ${row.key} 登记的 spec 路径不存在`)
      continue
    }
    if (!readText(join(REPO_ROOT, row.spec)).includes(`// degrade: ${row.key}`)) {
      addViolation(RULE_NAME, row.spec, `降级点 ${row.key} 缺少 \`// degrade: ${row.key}\` 标记（降级路径缺覆盖标记）`)
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
