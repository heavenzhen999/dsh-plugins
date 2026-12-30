/**
 * 文案面核对：分母 = 本包 `src/client/**` 的取词键与中文字面量，分子 = 能在包字典 `zh` 取到非空取值的条数。
 *
 * @module dsh-session-notification/tests/client/i18n/copy-audit
 */
import { readFileSync, readdirSync } from 'node:fs'
import { relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { KEY, en, zh } from '../../../src/client/i18n/index.ts'

const CLIENT_DIR = new URL('../../../src/client/', import.meta.url)

const PACKAGE_ROOT = fileURLToPath(new URL('../../../', import.meta.url))

const CJK = /[\u4e00-\u9fa5]/

const SENTENCE_GLUE = /[。；，：！？（）]/

type DeclaredKind = 'scope' | 'status'

interface DeclaredSentence {
  readonly text: string
  readonly kind: DeclaredKind
  readonly file: string
  readonly reason: string
}

/** 当前登记的两类自拟整句（本包为空）：新增须写明类别与落点，并让整句以「。」结尾。 */
const DECLARED_SENTENCES: readonly DeclaredSentence[] = []

interface CopySource {
  readonly path: string
  readonly text: string
  readonly scriptKind: ts.ScriptKind
}

interface Site {
  readonly file: string
  readonly line: number
}

interface KeySite extends Site {
  readonly name: string
}

/** 源码里出现的一条中文字面量（含插值模板的 head / middle / tail 字面段）。 */
interface TextSite extends Site {
  readonly text: string
}

type AssemblyRule = 'sentence-glue' | 'dict-text-plus-text' | 'dict-texts-adjacent' | 'literal-text-plus-value'

interface AssemblySite extends Site {
  readonly rule: AssemblyRule
  readonly snippet: string
}

/** 已登记在册的既有拼句：按「文件 + 判据」给期望出现次数，少了报「存量消失」、多了报「新增」。 */
interface KnownAssembly {
  readonly file: string
  readonly rule: AssemblyRule
  readonly expectedCount: number
  readonly reason: string
}

const KNOWN_ASSEMBLIES: readonly KnownAssembly[] = []

interface ScanResult {
  readonly keySites: readonly KeySite[]
  readonly textSites: readonly TextSite[]
  readonly assemblySites: readonly AssemblySite[]
}

interface DictionaryView {
  readonly keyObject: Readonly<Record<string, string>>
  readonly zhText: Readonly<Record<string, string>>
}

/** 翻译函数的可能名字（本仓组件一律用 `t`）。 */
const TRANSLATE_NAMES = new Set(['t', 'translate', 'tr'])

type Segment =
  | { readonly kind: 'expression'; readonly node: ts.Expression }
  | { readonly kind: 'glue'; readonly text: string }

function collectSources(): CopySource[] {
  const sources: CopySource[] = []
  const walk = (dir: URL): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const url = new URL(entry.name, dir)
      if (entry.isDirectory()) {
        walk(new URL(`${entry.name}/`, dir))
        continue
      }
      if (!/\.(ts|tsx)$/.test(entry.name) || entry.name.endsWith('.d.ts')) continue
      const path = relative(PACKAGE_ROOT, fileURLToPath(url))
      if (path.startsWith('src/client/i18n/')) continue
      sources.push({
        path,
        text: readFileSync(url, 'utf8'),
        scriptKind: entry.name.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
      })
    }
  }
  walk(CLIENT_DIR)
  return sources
}

function keyNameOf(node: ts.Node): string | undefined {
  if (!ts.isPropertyAccessExpression(node) && !ts.isElementAccessExpression(node)) return undefined
  if (!ts.isIdentifier(node.expression) || node.expression.text !== 'KEY') return undefined
  if (ts.isPropertyAccessExpression(node)) return node.name.text
  return ts.isStringLiteralLike(node.argumentExpression) ? node.argumentExpression.text : undefined
}

function isTranslateCall(node: ts.Node): node is ts.CallExpression {
  if (!ts.isCallExpression(node)) return false
  const callee = node.expression
  if (ts.isIdentifier(callee)) return TRANSLATE_NAMES.has(callee.text)
  if (ts.isPropertyAccessExpression(callee)) return TRANSLATE_NAMES.has(callee.name.text)
  return false
}

function hasDictionaryText(node: ts.Node): boolean {
  if (isTranslateCall(node)) return true
  let found = false
  const visit = (child: ts.Node): void => {
    if (found) return
    if (isTranslateCall(child)) {
      found = true
      return
    }
    ts.forEachChild(child, visit)
  }
  visit(node)
  return found
}

/** 把取词表达式解析成字典里的中文取值：认 `t(KEY.x)` / `t('平台键')` 及外层 `.replace('{占位}', …)`。 */
function dictionaryTextOf(node: ts.Expression, dict: DictionaryView): string | undefined {
  if (ts.isParenthesizedExpression(node)) return dictionaryTextOf(node.expression, dict)
  if (ts.isCallExpression(node) && isTranslateCall(node)) {
    const argument = node.arguments[0]
    if (argument === undefined) return undefined
    const name = keyNameOf(argument)
    if (name !== undefined) {
      const localeKey = dict.keyObject[name]
      return localeKey === undefined ? undefined : dict.zhText[localeKey]
    }
    if (ts.isStringLiteralLike(argument)) return dict.zhText[argument.text]
    return undefined
  }
  if (
    ts.isCallExpression(node) &&
    ts.isPropertyAccessExpression(node.expression) &&
    node.expression.name.text === 'replace'
  ) {
    return dictionaryTextOf(node.expression.expression, dict)
  }
  return undefined
}

function templateSegments(node: ts.TemplateExpression): Segment[] {
  const segments: Segment[] = [{ kind: 'glue', text: node.head.text }]
  for (const span of node.templateSpans) {
    segments.push({ kind: 'expression', node: span.expression })
    segments.push({ kind: 'glue', text: span.literal.text })
  }
  return segments
}

function plusSegments(node: ts.BinaryExpression): Segment[] {
  const segments: Segment[] = []
  const flatten = (current: ts.Expression): void => {
    if (ts.isBinaryExpression(current) && current.operatorToken.kind === ts.SyntaxKind.PlusToken) {
      flatten(current.left)
      flatten(current.right)
      return
    }
    if (ts.isStringLiteralLike(current)) {
      segments.push({ kind: 'glue', text: current.text })
      return
    }
    segments.push({ kind: 'expression', node: current })
  }
  flatten(node)
  return segments
}

/** 判「拼句」：`sentence-glue` / `dict-text-plus-text` / `dict-texts-adjacent` / `literal-text-plus-value` 四条判据；读数式拼接（连接符只有空白 / `·` / `≥`）与占位符插值都不命中。 */
function assemblyRules(segments: readonly Segment[], dict: DictionaryView): AssemblyRule[] {
  const expressionIndexes = segments
    .map((segment, index) => (segment.kind === 'expression' ? index : -1))
    .filter((index) => index >= 0)
  const dictionaryIndexes = expressionIndexes.filter((index) => {
    const segment = segments[index]!
    return segment.kind === 'expression' && hasDictionaryText(segment.node)
  })
  const hasCjkGlue = segments.some((segment) => segment.kind === 'glue' && CJK.test(segment.text))
  if (dictionaryIndexes.length === 0 && !hasCjkGlue) return []

  const rules: AssemblyRule[] = []
  const glue = segments
    .filter((segment) => segment.kind === 'glue')
    .map((segment) => segment.text)
    .join('')
  if (dictionaryIndexes.length > 0 && SENTENCE_GLUE.test(glue)) rules.push('sentence-glue')

  const hasLeadInText = dictionaryIndexes.some((index) => {
    const segment = segments[index]!
    if (segment.kind !== 'expression') return false
    const text = (dictionaryTextOf(segment.node, dict) ?? '').trim()
    return text !== '' && /[。！？；：]$/.test(text)
  })
  if (expressionIndexes.length >= 2 && hasLeadInText) rules.push('dict-text-plus-text')

  for (let i = 1; i < dictionaryIndexes.length; i += 1) {
    const between = segments
      .slice(dictionaryIndexes[i - 1]! + 1, dictionaryIndexes[i]!)
      .filter((segment) => segment.kind === 'glue')
      .map((segment) => segment.text)
      .join('')
    if (between === '') rules.push('dict-texts-adjacent')
  }

  if (hasCjkGlue && expressionIndexes.length >= 1) rules.push('literal-text-plus-value')
  return [...new Set(rules)]
}

interface AssemblyGroup {
  readonly file: string
  readonly rule: AssemblyRule
  readonly expectedCount: number
  readonly actualCount: number
  readonly sites: readonly AssemblySite[]
}

interface AssemblyVerdict {
  readonly total: number
  readonly expected: number
  readonly extra: readonly AssemblyGroup[]
  readonly short: readonly AssemblyGroup[]
  readonly extraSites: readonly AssemblySite[]
}

/** 判存量 / 新增：按「文件 + 判据」分组计数，实际条数 ≠ 期望即红。 */
function judgeAssemblies(sites: readonly AssemblySite[], knowns: readonly KnownAssembly[]): AssemblyVerdict {
  const keyOf = (file: string, rule: AssemblyRule): string => `${file}\u0000${rule}`
  const groups = new Map<string, { file: string; rule: AssemblyRule; sites: AssemblySite[] }>()
  for (const site of sites) {
    const key = keyOf(site.file, site.rule)
    const group = groups.get(key) ?? { file: site.file, rule: site.rule, sites: [] }
    group.sites.push(site)
    groups.set(key, group)
  }

  const expected = new Map<string, { file: string; rule: AssemblyRule; count: number }>()
  for (const known of knowns) {
    const key = keyOf(known.file, known.rule)
    const entry = expected.get(key) ?? { file: known.file, rule: known.rule, count: 0 }
    entry.count += known.expectedCount
    expected.set(key, entry)
  }

  const extra: AssemblyGroup[] = []
  for (const [key, group] of groups) {
    const want = expected.get(key)?.count ?? 0
    if (group.sites.length <= want) continue
    extra.push({
      file: group.file,
      rule: group.rule,
      expectedCount: want,
      actualCount: group.sites.length,
      sites: group.sites,
    })
  }

  const short: AssemblyGroup[] = []
  for (const [key, entry] of expected) {
    const group = groups.get(key)
    const actual = group?.sites.length ?? 0
    if (actual >= entry.count) continue
    short.push({
      file: entry.file,
      rule: entry.rule,
      expectedCount: entry.count,
      actualCount: actual,
      sites: group?.sites ?? [],
    })
  }

  return {
    total: sites.length,
    expected: [...expected.values()].reduce((sum, entry) => sum + entry.count, 0),
    extra,
    short,
    extraSites: extra.flatMap((group) => group.sites),
  }
}

function scanSources(sources: readonly CopySource[], dict: DictionaryView): ScanResult {
  const keySites: KeySite[] = []
  const textSites: TextSite[] = []
  const assemblySites: AssemblySite[] = []

  for (const source of sources) {
    const file = ts.createSourceFile(source.path, source.text, ts.ScriptTarget.Latest, true, source.scriptKind)
    const lineOf = (node: ts.Node): number => file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1
    const snippetOf = (node: ts.Node): string => node.getText(file).replace(/\s+/g, ' ')

    const recordAssembly = (node: ts.Node, segments: readonly Segment[]): void => {
      for (const rule of assemblyRules(segments, dict)) {
        assemblySites.push({ file: source.path, line: lineOf(node), rule, snippet: snippetOf(node) })
      }
    }
    const recordText = (node: ts.Node, text: string): void => {
      if (!CJK.test(text)) return
      textSites.push({ file: source.path, line: lineOf(node), text: text.trim() })
    }

    const visit = (node: ts.Node): void => {
      const name = keyNameOf(node)
      if (name !== undefined) keySites.push({ file: source.path, line: lineOf(node), name })

      if (ts.isStringLiteralLike(node)) recordText(node, node.text)
      if (ts.isJsxText(node)) recordText(node, node.text)

      if (ts.isTemplateExpression(node)) {
        recordAssembly(node, templateSegments(node))
        // 带插值模板的字面段也是可见文案（`共 ${n} 条` 这类写法）；TaggedTemplateExpression 的模板同为 TemplateExpression，由本支覆盖。
        recordText(node.head, node.head.text)
        for (const span of node.templateSpans) recordText(span.literal, span.literal.text)
      }
      if (
        ts.isBinaryExpression(node) &&
        node.operatorToken.kind === ts.SyntaxKind.PlusToken &&
        !(ts.isBinaryExpression(node.parent) && node.parent.operatorToken.kind === ts.SyntaxKind.PlusToken)
      ) {
        recordAssembly(node, plusSegments(node))
      }

      ts.forEachChild(node, visit)
    }
    visit(file)
  }

  return { keySites, textSites, assemblySites }
}

interface HitReading {
  readonly denominator: number
  readonly numerator: number
  readonly keyCount: number
  readonly textCount: number
  readonly missingZh: readonly string[]
  readonly missingEn: readonly string[]
  readonly cjkEn: readonly string[]
}

function measureHits(
  scan: ScanResult,
  dict: DictionaryView,
  enText: Readonly<Record<string, string>>,
  declared: readonly DeclaredSentence[],
): HitReading {
  const keyNames = [...new Set(scan.keySites.map((site) => site.name))]
  const textTexts = [...new Set(scan.textSites.map((site) => site.text))]
  const declaredTexts = new Set(declared.map((sentence) => sentence.text.trim()))

  const missingZh: string[] = []
  const missingEn: string[] = []
  const cjkEn: string[] = []
  let keyHits = 0
  for (const name of keyNames) {
    const localeKey = dict.keyObject[name]
    const zhValue = localeKey === undefined ? undefined : dict.zhText[localeKey]
    const enValue = localeKey === undefined ? undefined : enText[localeKey]
    if (localeKey === undefined || zhValue === undefined || zhValue.trim() === '') {
      missingZh.push(name)
    } else {
      keyHits += 1
    }
    if (enValue === undefined || enValue.trim() === '') missingEn.push(name)
    else if (CJK.test(enValue)) cjkEn.push(name)
  }

  const textHits = textTexts.filter((text) => declaredTexts.has(text)).length
  return {
    denominator: keyNames.length + textTexts.length,
    numerator: keyHits + textHits,
    keyCount: keyNames.length,
    textCount: textTexts.length,
    missingZh,
    missingEn,
    cjkEn,
  }
}

interface LiteralVerdict {
  readonly hardcodedDictionaryText: readonly TextSite[]
  readonly unregistered: readonly TextSite[]
  readonly declarationsWithoutPeriod: readonly DeclaredSentence[]
  readonly staleDeclarations: readonly DeclaredSentence[]
}

/** 判字面量口径：字典未覆盖的字面量只允许两类整句且以「。」结尾；与字典取值逐字相同的单列违规。 */
function judgeLiterals(
  textSites: readonly TextSite[],
  dict: Readonly<Record<string, string>>,
  declared: readonly DeclaredSentence[],
): LiteralVerdict {
  const dictionaryValues = new Set(Object.values(dict).map((value) => value.trim()))
  const declaredTexts = new Set(declared.map((sentence) => sentence.text.trim()))

  const hardcodedDictionaryText = textSites.filter((site) => dictionaryValues.has(site.text))
  const unregistered = textSites.filter((site) => !dictionaryValues.has(site.text) && !declaredTexts.has(site.text))
  const declarationsWithoutPeriod = declared.filter((sentence) => !sentence.text.trim().endsWith('。'))
  const present = new Set(textSites.map((site) => site.text))
  const staleDeclarations = declared.filter((sentence) => !present.has(sentence.text.trim()))
  return { hardcodedDictionaryText, unregistered, declarationsWithoutPeriod, staleDeclarations }
}

const SOURCES = collectSources()
const DICTIONARY: DictionaryView = {
  keyObject: KEY as unknown as Record<string, string>,
  zhText: zh as unknown as Record<string, string>,
}
const SCAN = scanSources(SOURCES, DICTIONARY)
const EN_TEXT = en as unknown as Record<string, string>
const READING = measureHits(SCAN, DICTIONARY, EN_TEXT, DECLARED_SENTENCES)
const VERDICT = judgeLiterals(SCAN.textSites, DICTIONARY.zhText, DECLARED_SENTENCES)
const ASSEMBLY = judgeAssemblies(SCAN.assemblySites, KNOWN_ASSEMBLIES)

describe('文案字典命中率（需求 11.1）', () => {
  it('分母口径：取词键（去重）+ 中文字面量（去重），读数为 30 条', () => {
    // 新增文案键会让分母变大：同步改这里的期望值，并把新读数写进回执。
    expect(READING.keyCount).toBeGreaterThan(0)
    expect(READING.textCount).toBe(0)
    expect(READING.denominator).toBe(30)
  })

  it('分子 = 分母：30 / 30 条能在包字典 zh 逐条查到，en 侧同样齐备', () => {
    expect(READING.missingZh).toEqual([])
    expect(READING.missingEn).toEqual([])
    expect(READING.cjkEn).toEqual([])
    expect(READING.numerator).toBe(READING.denominator)
    console.log(
      `[copy-audit] dsh-session-notification 字典命中率 ${READING.numerator}/${READING.denominator}（键 ${READING.keyCount} / 字面量 ${READING.textCount}）`,
    )
  })
})

describe('两类自拟整句（需求 11.2）', () => {
  it('扫描面口径：只读 src/client/**，src/shared/** 的数据面字符串不在判面', () => {
    expect(SOURCES.length).toBeGreaterThan(0)
    for (const source of SOURCES) {
      expect(source.path.startsWith('src/client/'), `${source.path} 不在 src/client/** 内`).toBe(true)
    }
    expect(SOURCES.some((source) => source.path.startsWith('src/shared/'))).toBe(false)
  })

  it('本包 client 源码自持文案全部来自字典：中文字面量 0 条、无写死的字典文案', () => {
    expect(SCAN.textSites).toEqual([])
    expect(VERDICT.hardcodedDictionaryText).toEqual([])
    expect(VERDICT.unregistered).toEqual([])
  })

  it('清单口径可执行：只收 scope / status 两类且以「。」结尾，当前登记 0 条', () => {
    expect(DECLARED_SENTENCES).toEqual([])
    for (const sentence of DECLARED_SENTENCES) {
      expect(['scope', 'status']).toContain(sentence.kind)
      expect(sentence.text.trim().endsWith('。'), `${sentence.text} 未以「。」结尾`).toBe(true)
      expect(sentence.file, `${sentence.text} 缺落点`).not.toBe('')
    }
    expect(VERDICT.declarationsWithoutPeriod).toEqual([])
    expect(VERDICT.staleDeclarations).toEqual([])
  })
})

describe('无拼句（需求 11.3）', () => {
  it('模板 / 拼接表达式里没有新增拼句，存量条数与登记次数逐组相等', () => {
    expect(ASSEMBLY.extra, `新增拼句（实际条数 > 登记次数）：${JSON.stringify(ASSEMBLY.extra)}`).toEqual([])
    expect(ASSEMBLY.short, `存量拼句已消失（台账漂移）：${JSON.stringify(ASSEMBLY.short)}`).toEqual([])
    console.log(
      `[copy-audit] dsh-session-notification 拼句命中 ${ASSEMBLY.total} 条（存量期望 ${ASSEMBLY.expected} / 新增 ${ASSEMBLY.extraSites.length}）`,
    )
  })
})

describe('判据自证：注入坏形态必红（不依赖真实源码）', () => {
  const FIXTURE_DICT: DictionaryView = {
    keyObject: { label: 'fixture.label', failed: 'fixture.failed', prefix: 'fixture.prefix' },
    zhText: { 'fixture.label': '标签', 'fixture.failed': '连接失败。', 'fixture.prefix': '错误：' },
  }
  const fixtureScan = (text: string): ScanResult =>
    scanSources([{ path: 'fixture.tsx', text, scriptKind: ts.ScriptKind.TSX }], FIXTURE_DICT)

  it('新增自拟整句但漏「。」→ 11.2 红', () => {
    const result = fixtureScan(`export const note = '这句没写句号'`)
    const verdict = judgeLiterals(result.textSites, FIXTURE_DICT.zhText, [])
    expect(verdict.unregistered).toHaveLength(1)
    expect(verdict.unregistered[0]!.text).toBe('这句没写句号')
  })

  it('登记了自拟整句但漏「。」→ 11.2 红', () => {
    const result = fixtureScan(`export const note = '这句没写句号'`)
    const verdict = judgeLiterals(result.textSites, FIXTURE_DICT.zhText, [
      { text: '这句没写句号', kind: 'scope', file: 'fixture.tsx', reason: '自证' },
    ])
    expect(verdict.declarationsWithoutPeriod).toHaveLength(1)
  })

  it('把字典文案写死在组件里 → 11.2 / 11.1 红', () => {
    const result = fixtureScan(`export const label = '标签'`)
    const verdict = judgeLiterals(result.textSites, FIXTURE_DICT.zhText, [])
    expect(verdict.hardcodedDictionaryText).toHaveLength(1)
    expect(verdict.unregistered).toHaveLength(0)
  })

  it('两段字典文案用逗号串成一句 → 11.3 红（sentence-glue）', () => {
    const result = fixtureScan('export const line = `${t(KEY.label)}，${t(KEY.failed)}`')
    expect(result.assemblySites.map((site) => site.rule)).toContain('sentence-glue')
  })

  it('两段字典文案直连 → 11.3 红（dict-texts-adjacent）', () => {
    const result = fixtureScan('export const line = `${t(KEY.label)}${t(KEY.failed)}`')
    expect(result.assemblySites.map((site) => site.rule)).toContain('dict-texts-adjacent')
  })

  it('字典整句 + 运行时文本拼一句 → 11.3 红（dict-text-plus-text）', () => {
    const result = fixtureScan('export const line = `${t(KEY.failed)} ${reason}`')
    expect(result.assemblySites.map((site) => site.rule)).toContain('dict-text-plus-text')
  })

  it('字典前缀（以「：」收尾）+ 运行时原文 → 11.3 红（dict-text-plus-text）', () => {
    // 门禁条款点名的「最常见的一支」：`t(KEY.errorPrefix) + 错误原文`。
    const result = fixtureScan('export const line = `${t(KEY.prefix)}${message}`')
    expect(result.assemblySites.map((site) => site.rule)).toContain('dict-text-plus-text')
  })

  it('口径外：标签 + 取值的读数式拼接不判（连接符只有空白 / · / ≥）', () => {
    const result = fixtureScan('export const line = `${t(KEY.label)} ≥ ${percent}`')
    expect(result.assemblySites).toEqual([])
  })

  it('口径外：字典自带的占位符插值不判（.replace / fmt）', () => {
    const result = fixtureScan(
      "export const line = `${t(KEY.failed).replace('{code}', code)}`\nexport const other = fmt(t(KEY.failed), { code })",
    )
    expect(result.assemblySites).toEqual([])
  })

  it('带插值的中文模板段漏登记 → 11.2 红（`共 ${n} 条` 的字面段各算一条）', () => {
    const result = fixtureScan('export const note = `共 ${count} 条`')
    const verdict = judgeLiterals(result.textSites, FIXTURE_DICT.zhText, [])
    expect(verdict.unregistered.map((site) => site.text)).toEqual(['共', '条'])
  })

  it('带插值的中文模板段与取值拼成一句 → 11.3 红（literal-text-plus-value）', () => {
    const result = fixtureScan('export const note = `共 ${count} 条`')
    expect(result.assemblySites.map((site) => site.rule)).toContain('literal-text-plus-value')
  })

  it('TaggedTemplateExpression 的字面段同样进扫描面 → 11.2 红', () => {
    const result = fixtureScan('export const note = tag`共 ${count} 条`')
    expect(result.textSites.map((site) => site.text)).toEqual(['共', '条'])
  })

  it('存量按计数核对：同文件多一条 → 11.3 红（新增）', () => {
    const known: KnownAssembly[] = [
      { file: 'fixture.tsx', rule: 'dict-text-plus-text', expectedCount: 1, reason: '自证' },
    ]
    const one = fixtureScan('export const line = `${t(KEY.prefix)}${message}`')
    expect(judgeAssemblies(one.assemblySites, known).extra).toEqual([])
    const two = fixtureScan(
      'export const line = `${t(KEY.prefix)}${message}`\nexport const other = `${t(KEY.prefix)}${detail}`',
    )
    const verdict = judgeAssemblies(two.assemblySites, known)
    expect(verdict.extra.map((group) => [group.actualCount, group.expectedCount])).toEqual([[2, 1]])
    expect(verdict.extraSites).toHaveLength(2)
  })

  it('存量按计数核对：别处出现同类拼句 → 11.3 红（新增）', () => {
    const known: KnownAssembly[] = [
      { file: 'fixture.tsx', rule: 'dict-text-plus-text', expectedCount: 1, reason: '自证' },
    ]
    const elsewhere = scanSources(
      [{ path: 'other.tsx', text: 'export const line = `${t(KEY.prefix)}${message}`', scriptKind: ts.ScriptKind.TSX }],
      FIXTURE_DICT,
    )
    expect(judgeAssemblies(elsewhere.assemblySites, known).extra.map((group) => group.file)).toEqual(['other.tsx'])
  })

  it('存量按计数核对：登记项在源码里消失 → 11.3 红（存量消失）', () => {
    const known: KnownAssembly[] = [
      { file: 'fixture.tsx', rule: 'dict-text-plus-text', expectedCount: 1, reason: '自证' },
    ]
    const none = fixtureScan("export const label = '标签'")
    expect(judgeAssemblies(none.assemblySites, known).short.map((group) => group.actualCount)).toEqual([0])
  })
})
