/**
 * 动作面源码扫描。
 *
 * 动作面（tools / commands / routes）计数与 manifest 对照供 动作面清单规则（R-HOST-TOOLS-INDEX-FILE / R-HOST-COMMANDS-INDEX-FILE / R-HOST-ROUTES-INDEX-FILE）判动作类条款。
 * 只读文本形态判定，不产出条目、不拼消息、不读环境变量。
 *
 * @module scripts/base/scans/source-faces
 */

import { join, posix } from 'node:path'
import { REPO_ROOT, TS_FILE, readText, rel, trackableFiles } from '../core/repo.mjs'
import { maskNonCode } from './code-mask.mjs'
import { parameterPathObjectStarts } from '../ast/action-face.mjs'

/**
 * 单个动作文件里的动作定义个数（需求 8.1）。
 *
 * 三个面各用一套计数形态，不混用：`tools` 数动作定义对象自身的顶层 `name` 键、
 * `commands` 数 `commands.register(`、`routes` 数三种路由形态并按路径值去重——清单数组
 * 元素对象的顶层 `path`、带 `path` 与 `handler` 的对象字面量、实参里带路径字面量的调用。
 *
 * 「自身顶层」由 `directKeys()` 判定：嵌套对象里的同名键（`parameters: { name: … }`）与
 * 回调里的同名键（`map((def) => ({ path: def.path }))`）都不计入，否则一个动作会被重复
 * 计数、迁移后造成全量误报。注释里的同名形态仍会被计入，属设计文档 lib 扫描层明确接受
 * 的可复核多报。
 *
 * @param {'tools' | 'commands' | 'routes'} face - 面目录名。
 * @param {string} text - 文件全文。
 * @returns {number} 动作定义个数；未知面返回 0。
 */
export function countActionDefinitions(face, text) {
  if (face === 'tools') {
    // 动作定义对象 = 定义器调用的实参对象（`defineTool({ … })`，仓内唯一的动作定义形态）。
    // 只认定义器调用，避免把普通调用的实参对象（`manager.create({ name: args.name })`）
    // 当成动作定义；对象内部只数直接层 `name` 键，`parameters: { name: … }` 不计。
    // 泛型实参（`defineTool<T>({ … })`）允许出现在名字与实参之间；`{` 一律取锚点本身，
    // 不用 `indexOf` 前推，否则泛型里的对象字面量会被当成实参对象。
    let count = 0
    for (const match of text.matchAll(/\bdefine[A-Za-z]+\s*(?:<[^<>]*>)?\s*\(\s*(?=\{)/g)) {
      const openIndex = (match.index ?? 0) + match[0].length
      if (text[openIndex] !== '{') continue
      if (directKeys(text, openIndex).has('name')) count += 1
    }
    return count
  }
  if (face === 'routes') {
    const paramPathObjects = parameterPathObjectStarts(text)
    // 路由定义三种写法，按**路径值**去重（同一路由在多种形态出现时只计一次，需求 3.2）：
    // ① 清单数组字面量（`export const ROUTE_DEFS: …[] = [ … ]`），其直接元素对象各带
    //    一个顶层 `path` 键。类型注解里的 `[]` 与下标访问经 `directElements()` 得空集，
    //    回调里的 `({ kind: def.kind, path: def.path })` 不是数组元素，故均不计。
    // ② 工厂式单条路由——对象字面量的直接层同时有 `path` 与 `handler` 两个键
    //    （`return { kind: 'exact', path: X, handler }`）。仓内多动作路由文件正是这一形态
    //    （一个文件里几条工厂各返回一条路由）。
    // ③ 位置参数式工厂调用——调用实参里出现路径字面量（`route('/probe', handler)`）。
    //    不认这一形态时位置参数写法整体绕过「一动作一文件」判据（需求 3.1）。
    // 三支共用一把钥匙：取得到路径值时按路径值，取不到时退回对象的 `#下标`（同一对象不
    // 重复计）；调用实参里的路径字面量同样按路径值计入（需求 3.3：不在路由目录内、或实参
    // 里没有路径字面量的调用不进判定面——本分支只被 `routes` 面文件调用）。
    const counted = new Set()
    const addDefinition = (openIndex) => {
      counted.add(directPathValue(text, openIndex) ?? `#${openIndex}`)
    }
    for (const match of text.matchAll(/\[/g)) {
      const openIndex = match.index ?? 0
      for (const at of directElements(text, openIndex)) {
        if (directKeys(text, at).has('path')) addDefinition(at)
      }
    }
    for (const match of text.matchAll(/\{/g)) {
      const openIndex = match.index ?? 0
      if (paramPathObjects.has(openIndex)) continue
      const keys = directKeys(text, openIndex)
      if (keys.has('path') && keys.has('handler')) addDefinition(openIndex)
    }
    for (const value of callPathLiterals(text)) counted.add(value)
    return counted.size
  }
  if (face === 'commands') return countMatches(text, /\bcommands\s*\.\s*register\s*\(/g)
  return 0
}

/**
 * 面 `index.ts` 的相对导入去重后指向的动作文件集合（需求 8.2）。
 *
 * 在整份文本上扫 `from '<spec>'`，跨行书写天然命中（不按行折窗）。返回**相对面目录**的
 * 归一化 POSIX 路径（去掉前导 `./`），与 `actionFiles()` 的仓库根相对路径可用
 * `posix.normalize(posix.join(faceDirRel, item))` 对齐比较。
 *
 * @param {string} manifestText - 面 `index.ts` 全文。
 * @returns {readonly string[]} 去重升序的相对路径集合。
 */
export function manifestActionFiles(manifestText) {
  const out = new Set()
  for (const match of manifestText.matchAll(/\bfrom\s*['"]([^'"]+)['"]/g)) {
    const specifier = match[1]
    if (!specifier.startsWith('.')) continue
    out.add(posix.normalize(specifier))
  }
  return [...out].sort()
}

/**
 * 该面目录下的动作文件（排除 `index.ts`、面下 `shared/` 子目录与无动作定义的共用助手，需求 8.3–8.4）。
 *
 * 判定面经 `trackableFiles()` 派生，与 `barrel` / `imports` / `tests` 等段的可入库路径面
 * 同源：`walk()` 跳过点开头的目录与文件，会让 `host/tools/.t/a.ts` 这类可入库的动作文件
 * 逃出判定——清单里指着它时被反报成「清单指向不存在的动作文件」，没进清单时则完全不报，
 * 两个方向都错；纯文件系统遍历又会把 `dist/`、`.DS_Store` 这类被 ignore 的噪声拉进来。
 *
 * 动作文件按该面的动作定义计数判定：面内定义数为 0 的共用助手不是动作文件，不要求进入
 * 面 `index.ts` 清单。返回口径不变：仓库根相对的 POSIX 路径。调用方拿它与面 `index.ts`
 * 清单归一出的路径（同样是仓库根相对）直接对齐比较，故相对化只用于判 `index.ts` 与
 * `shared/` 排除项。
 *
 * @param {string} faceDirAbs - 面目录绝对路径（如 `<根>/packages/dsh-x/src/host/tools`）。
 * @param {'tools' | 'commands' | 'routes'} face - 动作面名，决定动作定义计数形态。
 * @returns {readonly string[]} 仓库根相对路径，升序；目录不存在或无可入库动作文件时为空。
 */
export function actionFiles(faceDirAbs, face) {
  const faceRel = rel(faceDirAbs)
  return trackableFiles(faceDirAbs, (path) => TS_FILE.test(path)).filter((path) => {
    const local = path.startsWith(`${faceRel}/`) ? path.slice(faceRel.length + 1) : path
    const segments = local.split('/')
    const base = segments[segments.length - 1]
    if (base === 'index.ts') return false
    if (segments[0] === 'shared') return false
    return countActionDefinitions(face, readText(join(REPO_ROOT, path))) > 0
  })
}

/** 跳过仅由 `[ \t\r\n]` 组成的空白（不吞注释）。 */
function skipSpacesOnly(text, at) {
  while (at < text.length) {
    const char = text[at]
    if (char === ' ' || char === '\t' || char === '\r' || char === '\n') {
      at += 1
      continue
    }
    break
  }
  return at
}

/** 跳过空白与块注释（键名与冒号之间、或简写键与定界符之间允许夹入）。 */
function skipIgnorable(text, at) {
  while (at < text.length) {
    if (/\s/.test(text[at])) {
      at += 1
      continue
    }
    if (text[at] === '/' && text[at + 1] === '*') {
      const close = text.indexOf('*/', at + 2)
      if (close === -1) break
      at = close + 2
      continue
    }
    break
  }
  return at
}

/**
 * 读取对象字面量的直接层键。
 *
 * 显式键接受引号字符串或标识符，且键后允许空白 / 块注释再跟冒号；简写键只接受标识符，
 * 键后允许空白 / 块注释并保留 `,` / `}` 等定界符不消费。线性扫描，避免嵌套量词回溯。
 *
 * @param {string} text - 文件全文。
 * @param {number} at - 起始下标。
 * @param {boolean} shorthand - 是否只读简写属性键。
 * @returns {{ name: string, end: number } | null} 匹配到的键名与结束下标。
 */
function readKey(text, at, shorthand) {
  let cursor = skipSpacesOnly(text, at)
  let name
  const quote = text[cursor]
  if (!shorthand && (quote === "'" || quote === '"')) {
    cursor += 1
    const start = cursor
    while (cursor < text.length && text[cursor] !== "'" && text[cursor] !== '"') cursor += 1
    if (text[cursor] !== quote) return null
    name = text.slice(start, cursor)
    cursor += 1
  } else {
    const first = text[cursor]
    if (
      first === undefined ||
      !((first >= 'A' && first <= 'Z') || (first >= 'a' && first <= 'z') || first === '_' || first === '$')
    ) {
      return null
    }
    const start = cursor
    cursor += 1
    while (cursor < text.length) {
      const char = text[cursor]
      if (
        (char >= 'A' && char <= 'Z') ||
        (char >= 'a' && char <= 'z') ||
        (char >= '0' && char <= '9') ||
        char === '_' ||
        char === '$'
      ) {
        cursor += 1
        continue
      }
      break
    }
    name = text.slice(start, cursor)
  }
  cursor = skipIgnorable(text, cursor)
  if (shorthand) {
    return text[cursor] === ',' || text[cursor] === '}' ? { name, end: cursor } : null
  }
  return text[cursor] === ':' ? { name, end: cursor + 1 } : null
}

/**
 * 求某个 `{` 块的**直接层**键名集合（该块内深度为 1 的位置出现的 `key:` 与简写属性两形态）。
 *
 * 两种键形态都收：显式键 `key:`（键与冒号之间允许块注释夹入）与 ES6 简写属性
 * （`{ name, … }` 的裸标识符后直接接 `,` 或 `}`）。简写形态排除 `...spread`（以 `.` 起头）
 * 与方法简写 `x(…)` / `async x(…)`（标识符后接 `(` 或另一标识符），故不各计一次。
 *
 * 只收块自身的顶层键：嵌套对象里的同名键（`parameters: { name: … }` 的 `name`）与嵌套
 * 调用里的同名键（`map((def) => ({ path: … }))` 的 `path`）都不进集合。`(` 与 `[` 一并
 * 计入深度，使回调参数与数组下标里的键同样被排除。与模块其余扫描一致，不做注释与字符串
 * 剥离（多报可复核，不静默漏判）。
 *
 * @param {string} text - 文件全文。
 * @param {number} openIndex - 该块 `{` 的下标。
 * @returns {Set<string>} 直接层键名集合。
 */
function directKeys(text, openIndex) {
  const keys = new Set()
  let depth = 0
  let at = openIndex
  let expectKey = true
  while (at < text.length) {
    const char = text[at]
    if (char === '{' || char === '(' || char === '[') {
      depth += 1
      at += 1
      continue
    }
    if (char === '}' || char === ')' || char === ']') {
      depth -= 1
      if (depth === 0) break
      at += 1
      continue
    }
    if (depth === 1 && expectKey) {
      const keyMatch = readKey(text, at, false)
      if (keyMatch !== null) {
        keys.add(keyMatch.name)
        expectKey = false
        at = keyMatch.end
        continue
      }
      const shorthandMatch = readKey(text, at, true)
      if (shorthandMatch !== null) {
        keys.add(shorthandMatch.name)
        expectKey = false
        at = shorthandMatch.end
        continue
      }
      expectKey = false
      at += 1
      continue
    }
    if (depth === 1 && char === ',') {
      expectKey = true
      at += 1
      continue
    }
    at += 1
  }
  return keys
}

/**
 * 求某个 `[` 数组字面量的**直接元素**对象起点下标。
 *
 * 只收深度 1（相对该 `[`）的 `{`；元素内部的嵌套对象与对象里的回调实参都不算元素。
 *
 * @param {string} text - 文件全文。
 * @param {number} openIndex - 该数组 `[` 的下标。
 * @returns {number[]} 直接元素对象 `{` 的下标，按出现顺序。
 */
function directElements(text, openIndex) {
  const starts = []
  let depth = 0
  for (let at = openIndex; at < text.length; at += 1) {
    const char = text[at]
    if (char === '{' || char === '(' || char === '[') {
      if (char === '{' && depth === 1) starts.push(at)
      depth += 1
      continue
    }
    if (char === '}' || char === ')' || char === ']') {
      depth -= 1
      if (depth === 0) break
    }
  }
  return starts
}

/**
 * 对象块直接层 `path` 键的字符串字面量取值（`routes` 面的去重钥匙）。
 *
 * 只认块自身的直接层（嵌套对象里的 `path` 不算），且值须是单引号或双引号字面量。值为
 * 标识符、成员访问、模板串或 `null` 时返回 `undefined`：路径值取不到就不按路径值去重，
 * 调用方退回按对象下标计，不因此少计一条定义（需求 3.4 的「计数只增不减」）。
 *
 * @param {string} text - 文件全文。
 * @param {number} openIndex - 该对象 `{` 的下标。
 * @returns {string | undefined} 路径字面量内容；取不到时为 `undefined`。
 */
function directPathValue(text, openIndex) {
  const valuePattern = /[ \t\r\n]*(['"])([^'"\n]*)\1/y
  let depth = 0
  let at = openIndex
  let expectKey = true
  while (at < text.length) {
    const char = text[at]
    if (char === '{' || char === '(' || char === '[') {
      depth += 1
      at += 1
      continue
    }
    if (char === '}' || char === ')' || char === ']') {
      depth -= 1
      if (depth === 0) break
      at += 1
      continue
    }
    if (depth === 1 && expectKey) {
      const keyMatch = readKey(text, at, false)
      if (keyMatch !== null) {
        if (keyMatch.name === 'path') {
          valuePattern.lastIndex = keyMatch.end
          const valueMatch = valuePattern.exec(text)
          return valueMatch === null ? undefined : valueMatch[2]
        }
        expectKey = false
        at = keyMatch.end
        continue
      }
      expectKey = false
      at += 1
      continue
    }
    if (depth === 1 && char === ',') {
      expectKey = true
      at += 1
      continue
    }
    at += 1
  }
  return undefined
}

/**
 * 位置参数式工厂调用的路径字面量：以 `/` 起首、且其后至少一个非空白字符的字符串字面量。
 *
 * 单独一个 `/` 是路径分隔符（`url.split('/')`）而不是路由路径，故要求 `/` 后还有内容；
 * 含空白或模板插值的值取不到确定的路径值，按「取不到」跳过（需求 3.1 / 3.3）。
 */
const PATH_LITERAL_IN_CALL = /(['"`])(\/[^\s'"`][^'"`\n]*)\1/g

/** 后接 `(` 但不是调用头的关键字：控制流与声明关键字，其括号内不是调用实参。 */
const NON_CALL_HEAD_WORDS = new Set([
  'if',
  'for',
  'while',
  'switch',
  'catch',
  'return',
  'typeof',
  'void',
  'delete',
  'await',
  'function',
  'with',
  'do',
  'else',
  'in',
  'of',
])

/**
 * `(` 是否是调用实参的开头：前一个非空白字符是标识符 / 闭括号 / 泛型收尾，且前一个词不是
 * 控制流关键字（`new Foo(` 的前词是 `Foo`，照常按调用计）。
 *
 * @param {string} structure - 结构判定文本（掩码文本或原文）。
 * @param {number} open - 该 `(` 的下标。
 * @returns {boolean} 为真表示该括号内是调用实参。
 */
function isCallHead(structure, open) {
  const head = structure.slice(Math.max(0, open - 60), open).trimEnd()
  if (head === '') return false
  if (!/[)\]\w$>]/.test(head[head.length - 1])) return false
  const word = /([A-Za-z_$][\w$]*)$/.exec(head)
  return word === null || !NON_CALL_HEAD_WORDS.has(word[1])
}

/**
 * 调用实参里出现的路径字面量内容（`routes` 面的第三种计数形态）。
 *
 * 判定面限定为「调用」：字面量必须落在某个实参区间内，不在任何实参里（普通赋值、类型
 * 声明、比较操作数）不计；调用头不按名字白名单认（不枚举 `route` 一类工厂名），只看括号
 * 前是标识符 / 成员链 / 闭括号 / 泛型收尾且不是控制流关键字。括号配对在 `maskNonCode()`
 * 的掩码文本上做，字符串与注释里的括号不参与配对；掩码不可信时退到原文配对，宁可多报。
 *
 * @param {string} text - 文件全文。
 * @returns {string[]} 路径字面量内容，按出现顺序（可能有重复，去重由调用方按路径值做）。
 */
function callPathLiterals(text) {
  const { masked, terminated } = maskNonCode(text)
  const structure = terminated ? masked : text
  /** @type {Map<number, number>} `(` 下标 → 配对 `)` 下标。 */
  const closeOf = new Map()
  /** @type {number[]} */
  const stack = []
  for (let at = 0; at < structure.length; at += 1) {
    if (structure[at] === '(') {
      stack.push(at)
      continue
    }
    if (structure[at] !== ')') continue
    const open = stack.pop()
    if (open !== undefined) closeOf.set(open, at)
  }
  const values = []
  for (const match of text.matchAll(PATH_LITERAL_IN_CALL)) {
    const at = match.index ?? 0
    // 字面量落在注释里时掩码在该处是空格：引号字符本身不一致即跳过。
    if (terminated && masked[at] !== text[at]) continue
    const value = match[2]
    if (/\s|\$\{/u.test(value)) continue
    let open
    for (const [candidate, close] of closeOf) {
      if (candidate >= at || close <= at) continue
      if (open === undefined || candidate > open) open = candidate
    }
    if (open === undefined) continue
    if (!isCallHead(structure, open)) continue
    values.push(value)
  }
  return values
}

/**
 * 统计正则命中次数。
 *
 * @param {string} text - 文件全文。
 * @param {RegExp} re - 带 `g` 标志的正则。
 * @returns {number} 命中次数。
 */
function countMatches(text, re) {
  let count = 0
  let match
  while ((match = re.exec(text)) !== null) {
    count += 1
    if (match[0] === '') re.lastIndex += 1
  }
  return count
}
