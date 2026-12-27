/**
 * `@heavenzhen999/dsh-plugin-shared/client` — 宿主字段类的运行期借用，借不到时返回空对象。
 *
 * @module dsh-plugin-shared/client/components/settings/host-field-classes
 */

/** 借到的宿主字段类；借不到（或该角色在宿主里改名）时为 `undefined`，调用方按角色回退。 */
export interface HostFieldClasses {
  field?: string
  label?: string
  hint?: string
  invalid?: string
  input?: string
}

/** 角色 → 宿主 CSS Modules 的 local 名（类名里独立的一段，位置随构建器而变）。 */
const ROLE_LOCAL = {
  field: 'field',
  label: 'label',
  labelGroup: 'labelGroup',
  input: 'input',
  hint: 'hint',
  invalid: 'invalid',
} as const

type Role = keyof typeof ROLE_LOCAL

type RoleGroup = Partial<Record<Role, string>>

/** 认出「这一组就是宿主字段模块」所需的全部角色。 */
const OWNER_ROLES: readonly Role[] = ['field', 'label', 'labelGroup', 'input', 'hint', 'invalid']

const SHEET_GROUPS = new WeakMap<CSSStyleSheet, Map<string, RoleGroup>>()

/** 借用宿主字段模块的类（页面上已注入的样式表里按 local 段 + 同模块键成组认表）。 */
export function borrowFieldClasses(doc: Document = document): HostFieldClasses {
  const groups = new Map<string, RoleGroup>()
  for (const sheet of doc.styleSheets) {
    const sheetGroups = sheetGroupsOf(sheet)
    if (sheetGroups === undefined) continue
    for (const [key, group] of sheetGroups) {
      const known = groups.get(key) ?? {}
      for (const role of OWNER_ROLES) {
        const token = group[role]
        if (token !== undefined && known[role] === undefined) known[role] = token
      }
      groups.set(key, known)
    }
  }
  for (const group of groups.values()) {
    if (OWNER_ROLES.some((role) => group[role] === undefined)) continue
    return {
      field: group.field,
      label: group.label,
      hint: group.hint,
      invalid: group.invalid,
      input: group.input,
    }
  }
  return {}
}

function sheetGroupsOf(sheet: CSSStyleSheet): Map<string, RoleGroup> | undefined {
  const cached = SHEET_GROUPS.get(sheet)
  if (cached !== undefined) return cached
  let rules: CSSRuleList
  try {
    rules = sheet.cssRules
  } catch {
    return undefined
  }
  if (rules === undefined || rules === null) return undefined
  const groups = new Map<string, RoleGroup>()
  collectRules(rules, groups)
  SHEET_GROUPS.set(sheet, groups)
  return groups
}

function collectRules(rules: CSSRuleList, into: Map<string, RoleGroup>): void {
  for (const rule of rules) {
    const selector = (rule as { selectorText?: unknown }).selectorText
    if (typeof selector === 'string') collectSelector(selector, into)
    const nested = nestedRulesOf(rule)
    if (nested !== undefined) collectRules(nested, into)
  }
}

function nestedRulesOf(rule: CSSRule): CSSRuleList | undefined {
  try {
    return (rule as { cssRules?: CSSRuleList }).cssRules
  } catch {
    return undefined
  }
}

function collectSelector(selector: string, into: Map<string, RoleGroup>): void {
  for (const match of selector.matchAll(/\.([A-Za-z0-9_-]+)/g)) {
    const token = match[1]
    if (token === undefined) continue
    const segments = token.split('_')
    for (const role of OWNER_ROLES) {
      const index = segments.lastIndexOf(ROLE_LOCAL[role])
      if (index === -1) continue
      const key = moduleKeyOf(segments, index)
      if (key === '') continue
      const group = into.get(key) ?? {}
      if (group[role] === undefined) group[role] = token
      into.set(key, group)
    }
  }
}

function moduleKeyOf(segments: readonly string[], localIndex: number): string {
  const rest = segments.filter((_, index) => index !== localIndex)
  while (rest.length > 0 && /^[0-9]+$/.test(rest[rest.length - 1] ?? '')) rest.pop()
  return rest.join('_')
}
