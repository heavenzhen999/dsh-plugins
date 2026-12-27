/**
 * 设计 token 镜像与深色映射：变量名清单、深色取值表与对比度下限全部**自持在本文件**（由解析出的插件文本去比对，期望不取自被测文本），插件变量必须全是 `--dcp-<token 名>`；字号 / 圆角交宿主六档，插件侧必须缺席。
 *
 * @module dsh-cost-panel/tests/client/components/settings/tokens
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const HERE = dirname(fileURLToPath(import.meta.url))
/** 插件侧镜像文件：设置卡的同名样式表（插件内唯一必然注入的一份）。 */
const CLIENT_DIR = resolve(HERE, '../../../../src/client')
const TOKEN_REL = 'components/settings/settings-card.module.css'
const PLUGIN_TOKENS = join(CLIENT_DIR, TOKEN_REL)

const PREFIX = '--dcp-'
const LIGHT_SELECTOR = ':root'
const DARK_SELECTOR = 'body[data-ds-dark-theme]'

const TOKEN_NAMES: readonly string[] = [
  'bg',
  'surface',
  'text',
  'muted',
  'line',
  'line-soft',
  'primary',
  'on-primary',
  'accent',
  'accent-soft',
  'ok',
  'warn',
  'danger',
  'idle',
  'shadow',
  'mask',
  'font',
  'mono',
  'sp-2',
  'sp-4',
  'sp-6',
  'sp-8',
  'sp-12',
  'sp-16',
  'sp-24',
  'sp-32',
  'rail-w',
  'card-w',
  'card-h',
]

/** 深色块的取值表（自持期望值，按插件键登记）：逐键等于本表，改任一深色取值都会转红。 */
const DARK_EXPECTED: Readonly<Record<string, string>> = {
  '--dcp-bg': '#131316',
  '--dcp-surface': '#1c1c21',
  '--dcp-text': '#ededf0',
  '--dcp-muted': '#a0a0ab',
  '--dcp-line': '#2e2e35',
  '--dcp-line-soft': '#26262c',
  '--dcp-primary': '#ededf0',
  '--dcp-on-primary': '#131316',
  '--dcp-accent': '#2563eb',
  '--dcp-accent-soft': '#2563eb14',
  '--dcp-ok': '#22c55e',
  '--dcp-warn': '#b45309',
  '--dcp-danger': '#dc2626',
  '--dcp-idle': '#3f3f46',
  '--dcp-shadow': '0 1px 2px rgba(0, 0, 0, 0.5)',
  '--dcp-mask': 'rgba(0, 0, 0, 0.24)',
}

/** 交宿主档位承载的族：字号与圆角由宿主六档供值，插件 token 载体**不自留刻度**，故对这两族正向断言缺席。 */
const HOST_TIER_FAMILY: readonly RegExp[] = [/^--fs-\d+$/, /^--radius(?:-[a-z]+)?$/]

function isHostTierKey(key: string): boolean {
  return HOST_TIER_FAMILY.some((pattern) => pattern.test(key))
}

function tokenNameOf(pluginKey: string): string {
  return pluginKey.startsWith(PREFIX) ? pluginKey.slice(PREFIX.length) : pluginKey
}

function readSource(path: string): string {
  if (!existsSync(path)) throw new Error(`找不到文件：${path}`)
  return readFileSync(path, 'utf8')
}

/**
 * 取某个选择器块里的自定义属性声明表：必须**按块**取（同名变量在浅色块与深色块各出现一次，全文 `matchAll` 会把两块混成一张表），注释先剥掉，且要求该选择器恰好出现一次。
 */
function declsOf(source: string, selector: string): Map<string, string> {
  const stripped = source.replace(/\/\*[\s\S]*?\*\//g, '')
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const blocks = [...stripped.matchAll(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`, 'g'))]
  if (blocks.length === 0) throw new Error(`源文本里找不到选择器块 ${selector}`)
  if (blocks.length > 1) throw new Error(`选择器块 ${selector} 在源文本里出现了 ${blocks.length} 次，应唯一`)
  const decls = new Map<string, string>()
  for (const decl of blocks[0][1].matchAll(/(--[A-Za-z0-9-]+)\s*:\s*([^;]+);/g)) {
    decls.set(decl[1], decl[2].trim())
  }
  return decls
}

/**
 * 值归一化：把同一 CSS 值的不同书写形态（大小写、短 hex、逗号后空格、前导零）收敛成一种——这些不改变取值，直接做字符串相等会把它们判成不一致；只做语义等价变换，不做模糊匹配。
 */
function normalizeValue(raw: string): string {
  return raw
    .replace(/,\s+/g, ',')
    .replace(/#([0-9a-fA-F]+)\b/g, (whole: string, body: string) => {
      const expanded = body.length === 3 || body.length === 4 ? [...body].map((ch) => ch + ch).join('') : body
      return '#' + expanded.toLowerCase()
    })
    .replace(/'/g, '"')
    .replace(/(^|[\s,/(])0\.(\d)/g, '$1.$2')
    .trim()
}

/** 取一个必须存在的 token 值（缺失即失败，不静默返回空串）。 */
function valueOf(decls: Map<string, string>, key: string, where: string): string {
  const value = decls.get(key)
  if (value === undefined) throw new Error(`${where} 缺少 token ${key}`)
  return value
}

/** 解析 `#rgb` / `#rrggbb`；非这两位形态一律抛（`rgba()` 之类不能直接算对比度）。 */
function parseHex(hex: string): [number, number, number] {
  const body = hex.trim().replace(/^#/, '')
  const expanded = body.length === 3 ? [...body].map((ch) => ch + ch).join('') : body
  if (!/^[0-9a-fA-F]{6}$/.test(expanded)) throw new Error(`不是可算对比度的十六进制色值：${hex}`)
  return [
    Number.parseInt(expanded.slice(0, 2), 16),
    Number.parseInt(expanded.slice(2, 4), 16),
    Number.parseInt(expanded.slice(4, 6), 16),
  ]
}

function toLinear(channel: number): number {
  const scaled = channel / 255
  return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex)
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
}

function contrastRatio(a: string, b: string): number {
  const first = relativeLuminance(a)
  const second = relativeLuminance(b)
  const hi = Math.max(first, second)
  const lo = Math.min(first, second)
  return (hi + 0.05) / (lo + 0.05)
}

const CONTRAST_FLOOR = 4.5

/** 逐对实测对比度并断言不低于下限：四对固定为「背景键 × 前景键」，失败消息带实测值，便于判断是映射取错还是公式写歪。 */
function expectContrastFloor(decls: Map<string, string>, prefix: string, where: string): void {
  const pairList: [string, string][] = [
    ['--bg', '--text'],
    ['--surface', '--text'],
    ['--bg', '--muted'],
    ['--surface', '--muted'],
  ]
  const measured = pairList.map(([bgKey, fgKey]) => {
    const bg = valueOf(decls, prefix + bgKey.slice(2), where)
    const fg = valueOf(decls, prefix + fgKey.slice(2), where)
    return { pair: `${fgKey} on ${bgKey}`, ratio: Math.round(contrastRatio(fg, bg) * 100) / 100 }
  })
  const failing = measured.filter((row) => row.ratio < CONTRAST_FLOOR).map((row) => `${row.pair} = ${row.ratio}:1`)
  expect(failing, `${where} 正文对比度低于 ${CONTRAST_FLOOR}:1`).toEqual([])
}

/** 递归列出 `src/client` 下会上色的源文件：`.ts` 必须在扫描范围内——色值不只在样式表里，只扫 `.css`/`.tsx` 会漏掉写在 TS 里的状态点 / 档位色。 */
function styleAndViewFiles(root: string, found: string[] = []): string[] {
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const abs = join(root, entry.name)
    if (entry.isDirectory()) styleAndViewFiles(abs, found)
    else if (entry.name.endsWith('.css') || entry.name.endsWith('.tsx') || entry.name.endsWith('.ts')) found.push(abs)
  }
  return found
}

/** 取一份样式里**非 token 声明**的剩余文本，并同时给出 token 块里的字面量：豁免面必须窄到「`:root` 与深色块内的声明」，否则往该文件的组件类里加一个字面量色值会静默通过。 */
function splitTokenBlocks(source: string): { rest: string; tokenLiterals: string[] } {
  const strip = (text: string, selector: string): { text: string; block: string } => {
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const pattern = new RegExp(`${escaped}\\s*\\{([^}]*)\\}`, 'g')
    let block = ''
    const text2 = text.replace(pattern, (_whole: string, body: string) => {
      block += body + '\n'
      return ''
    })
    return { text: text2, block }
  }
  const light = strip(source, LIGHT_SELECTOR)
  const dark = strip(light.text, DARK_SELECTOR)
  const tokenLiterals = (light.block + dark.block).match(COLOR_LITERAL) ?? []
  return { rest: dark.text, tokenLiterals }
}

const COLOR_LITERAL = /#[0-9a-fA-F]{3,8}\b|\brgba?\(/g

interface LiteralDebt {
  readonly reason: string
  readonly literals: readonly string[]
}

/**
 * 字面量欠账清单（如实登记，不改组件凑绿）：判据是按文件登记完整字面量集合，不是「整个文件豁免」——豁免到底会让「在该文件里再写一个新色值」静默通过；登记集与实测集不等即失败（新增值、改值、被改造清空都会转红）。
 */
const LITERAL_DEBT: ReadonlyMap<string, LiteralDebt> = new Map([])

describe('设计 token 镜像（任务 4.3）', () => {
  it('插件 token 载体存在，浅色块取到了完整变量集（非空转）', () => {
    const pluginLight = declsOf(readSource(PLUGIN_TOKENS), LIGHT_SELECTOR)
    // 清单本身不得空转：清单被清空后，「一条不缺、一条不多」会互相通过。
    expect(TOKEN_NAMES.length, '变量名清单至少应有 25 条').toBeGreaterThanOrEqual(25)
    expect(pluginLight.size, '插件浅色块的变量数应等于变量名清单的条数').toBe(TOKEN_NAMES.length)
  })

  it('浅色：变量名集合恰好是 `--dcp-<token 名>` 映射（一条不缺、一条不多）', () => {
    const pluginLight = declsOf(readSource(PLUGIN_TOKENS), LIGHT_SELECTOR)
    const declared = [...pluginLight.keys()]

    const notPrefixed = declared.filter((key) => !key.startsWith(PREFIX))
    expect(notPrefixed, '插件变量必须带 `--dcp-` 前缀').toEqual([])

    const invented = declared.filter((key) => !TOKEN_NAMES.includes(tokenNameOf(key)))
    expect(invented, '插件侧出现了清单之外的 token（凭空自造）').toEqual([])

    const missing = TOKEN_NAMES.filter((name) => !pluginLight.has(PREFIX + name))
    expect(missing, '清单里的 token 在插件侧缺少变量').toEqual([])

    // 字号 / 圆角交宿主六档：插件侧出现这两族（不论取值）都算回退。
    const privateScale = declared.filter((key) => isHostTierKey('--' + tokenNameOf(key)))
    expect(privateScale, '字号 / 圆角应取宿主档位，插件 token 载体不得再声明这两族').toEqual([])
  })

  it('深色：逐键等于自持期望表', () => {
    const pluginDark = declsOf(readSource(PLUGIN_TOKENS), DARK_SELECTOR)
    expect(Object.keys(DARK_EXPECTED).length, '深色期望表至少应有 10 个语义键').toBeGreaterThanOrEqual(10)
    expect([...pluginDark.keys()].sort(), '深色块的键集应与期望表一致').toEqual(Object.keys(DARK_EXPECTED).sort())

    const mismatched = Object.entries(DARK_EXPECTED)
      .map(([key, expected]) => ({ key, expected, actual: pluginDark.get(key) }))
      .filter((row) => row.actual === undefined || normalizeValue(row.actual) !== normalizeValue(row.expected))
      .map((row) => `${row.key}: 期望 ${row.expected} / 实际 ${row.actual ?? '(缺)'}`)
    expect(mismatched, '深色取值与自持期望表不一致').toEqual([])
  })

  it('深色块的键名同样落在 `--dcp-<token 名>` 映射内', () => {
    const pluginDark = declsOf(readSource(PLUGIN_TOKENS), DARK_SELECTOR)
    const outside = [...pluginDark.keys()].filter((key) => !TOKEN_NAMES.includes(tokenNameOf(key)))
    expect(outside, '深色块出现了浅色清单之外的 token 名').toEqual([])
  })

  it('深色块覆盖正文所需的语义键：bg / surface / text / muted / line', () => {
    const pluginDark = declsOf(readSource(PLUGIN_TOKENS), DARK_SELECTOR)
    for (const key of ['--bg', '--surface', '--text', '--muted', '--line']) {
      expect(pluginDark.has(PREFIX + key.slice(2)), `插件深色块缺少 ${PREFIX}${key.slice(2)}`).toBe(true)
    }
  })

  it('深色：accent / accent-soft / warn / danger 与浅色取值相同（保持不变）', () => {
    const pluginLight = declsOf(readSource(PLUGIN_TOKENS), LIGHT_SELECTOR)
    const pluginDark = declsOf(readSource(PLUGIN_TOKENS), DARK_SELECTOR)
    for (const key of ['--accent', '--accent-soft', '--warn', '--danger']) {
      const lightValue = valueOf(pluginLight, PREFIX + key.slice(2), '插件浅色块')
      expect(
        normalizeValue(valueOf(pluginDark, PREFIX + key.slice(2), '插件深色块')),
        `${key} 在深色下应保持不变`,
      ).toBe(normalizeValue(lightValue))
    }
  })

  it('归一化自检：书写差异判等、不同色值仍判不等（防归一化把差异抹平）', () => {
    expect(normalizeValue('#FAFAF9')).toBe(normalizeValue('#fafaf9'))
    expect(normalizeValue('#FFF')).toBe('#ffffff')
    expect(normalizeValue('rgba(24,24,27,.06)')).toBe(normalizeValue('rgba(24, 24, 27, 0.06)'))
    expect(normalizeValue('"SF Mono",Menlo')).toBe(normalizeValue("'SF Mono', Menlo"))
    expect(normalizeValue('#FAFAF9')).not.toBe(normalizeValue('#FAFAF8'))
    expect(normalizeValue('#2563EB')).not.toBe(normalizeValue('#2563EC'))
  })

  it('对比度计算自检：纯黑白 = 21:1、同色 = 1:1（防公式写歪导致断言恒真）', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1)
    expect(contrastRatio('#123456', '#123456')).toBeCloseTo(1, 5)
    expect(contrastRatio('#FFFFFF', '#000')).toBeCloseTo(21, 1)
  })

  it('浅色：bg/text、surface/text、bg/muted、surface/muted 实测对比度均 ≥ 4.5:1', () => {
    expectContrastFloor(declsOf(readSource(PLUGIN_TOKENS), LIGHT_SELECTOR), PREFIX, '插件浅色块')
  })

  it('深色：bg/text、surface/text、bg/muted、surface/muted 实测对比度均 ≥ 4.5:1', () => {
    expectContrastFloor(declsOf(readSource(PLUGIN_TOKENS), DARK_SELECTOR), PREFIX, '插件深色块')
  })

  it('组件样式与视图不写字面量色值：除 token 定义文件与登记欠账外零命中', () => {
    const files = styleAndViewFiles(CLIENT_DIR)
    expect(files.length, '应扫到若干 .css / .tsx / .ts（扫描器非空转）').toBeGreaterThanOrEqual(6)
    // 扫描范围必须同时含三类：只扫到样式表就说明 `.ts` 或 `.tsx` 又漏出去了。
    const suffixes = new Set(files.map((abs) => abs.slice(abs.lastIndexOf('.'))))
    expect([...suffixes].sort(), '扫描范围应覆盖 .css / .ts / .tsx 三类源文件').toEqual(['.css', '.ts', '.tsx'])

    const offenders: string[] = []
    const hitsByFile = new Map<string, string[]>()
    let tokenLiterals = 0
    for (const abs of files) {
      const rel = relative(CLIENT_DIR, abs).split('\\').join('/')
      const source = readSource(abs)
      const split = rel === TOKEN_REL ? splitTokenBlocks(source) : undefined
      if (split !== undefined) tokenLiterals += split.tokenLiterals.length
      const scanned = split?.rest ?? source
      const hits = (scanned.match(COLOR_LITERAL) ?? []).map((hit) => normalizeValue(hit))
      if (hits.length === 0) continue
      hitsByFile.set(rel, hits)

      const debt = LITERAL_DEBT.get(rel)
      if (debt === undefined) {
        offenders.push(`${rel}（未登记）: ${hits.join(', ')}`)
        continue
      }
      // 登记集与实测集必须逐项相等：该文件里新增/改值都会被这一条抓住。
      const registered = debt.literals.map(normalizeValue)
      if (hits.slice().sort().join('|') !== registered.sort().join('|')) {
        offenders.push(`${rel}（登记集不符）: 实测 ${hits.join(', ')} / 登记 ${debt.literals.join(', ')}`)
      }
    }

    expect(tokenLiterals, 'token 定义文件应含真实色值（扫描器非空转）').toBeGreaterThanOrEqual(20)
    expect(offenders, '组件样式与视图里出现了 token 之外的字面量色值，应改为引用 --dcp-* 变量').toEqual([])

    // 欠账清单不得挂空条：文件被改造清空（或路径写错）后，该条应删除而不是永久豁免。
    const stale = [...LITERAL_DEBT.keys()].filter((rel) => hitsByFile.get(rel) === undefined)
    expect(stale, '欠账清单里的文件已无字面量或路径不存在，应删掉该条').toEqual([])
  })
})
