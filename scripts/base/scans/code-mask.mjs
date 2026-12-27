/**
 * 源码结构掩码：跳过字符串 / 模板 / 注释 / 正则正文的启发式词法层。
 *
 * `maskNonCode()` 产出与原文等长同下标的掩码；`braceSpans()` 给出全局配平与 `{` 配对表。
 *
 * @module scripts/base/scans/code-mask
 */

/**
 * 关键字/保留字：其后的 `/` 是正则起头而不是除号。
 *
 * 只收「末尾是字母且其后允许出现正则字面量」的那些。`this` / `super` / `true` /
 * `false` / `null` / 标识符**不在**其中——它们求值出具体值，其后是除号。
 * 未收录的词按「标识符 → 除号」处理，即与只按前一个字符判定的旧口径同向，
 * 故漏收的后果是「可能漏判正则」而非「把除法误当正则」；漏判的正则仍由
 * `braceSpans()` 的配平校验与 `enclosingBlock()` 交叉校验兜底。
 */
const REGEX_HEAD_KEYWORDS = new Set([
  'return',
  'typeof',
  'void',
  'throw',
  'case',
  'new',
  'delete',
  'await',
  'yield',
  'in',
  'of',
  'instanceof',
  'else',
  'do',
  'default',
  'extends',
  'const',
  'let',
  'var',
  'if',
  'while',
  'for',
  'switch',
  'catch',
  'finally',
  'try',
])

/**
 * `/` 之前是否已经是一个**值**（即该 `/` 只能是除号）。
 *
 * 三种情形才叫「值是完整表达式」：前字符是闭括号或引号；前词是关键字（关键字
 * 后面接的必然是表达式起头）；或前词是普通标识符/数字（`a / b`）。
 *
 * @param {string} prev - 前一个非空白字符（无则空串）。
 * @param {string} prevWord - 紧邻 `prev` 之前同词元的标识符文本（无则空串）。
 * @returns {boolean} 为真表示该 `/` 应判为除号。
 */
function endsValue(prev, prevWord) {
  if (prev === '') return false
  if (/[)\]"'`]/.test(prev)) return true
  if (!/[\w$]/.test(prev)) return false
  // 标识符尾：关键字之后的 `/` 起头正则，其余标识符尾的 `/` 是除号。
  return !REGEX_HEAD_KEYWORDS.has(prevWord)
}

/**
 * 把「代码正文」之外的字符原地抹成空格，产出与原文**等长同下标**的掩码。
 *：把字符串、模板字面量、注释、正则字面量的内容逐字符替换为空格。
 *
 * 花括号配平必须在「只含真实代码」的文本上做——正文里出现的 `}` / `{`（注释里的
 * `// 每段以 } 收尾`、正则里的 `/}/g`、模板里的 `}`）会把配平带偏，使包络求不出来。
 * 掩码只替换**内容**，保留定界符与 `\n`（行号因此不变），也保留引号本身。
 *
 * 掩码本身是启发式的（`/` 是除法还是正则起头在 JS 里需要解析器上下文）。故配套
 * `braceSpans()` 的**全局配平校验**：掩码正确时全文花括号必然配平到 0，配不平即说明
 * 掩码在某处判错，此时调用方一律降级为保守命中，不把不可信结论当成「无命中」。
 *
 * @param {string} text - 文件全文。
 * @returns {{ masked: string, terminated: boolean }} `masked` 与入参**等长同下标**；
 *   `terminated` 为「所有字符串 / 模板 / 块注释都已闭合」——为假时掩码已把其后正文抹掉。
 */
export function maskNonCode(text) {
  // 按 UTF-16 码元拆分：掩码必须与原文**等长同下标**。用 `[...text]` 会按码点合并代理对
  // （emoji 等增补平面字符），使掩码比原文短，`matchAll` 给出的下标落到掩码上即错位。
  const out = text.split('')
  /** @param {number} from @param {number} to 把 `[from, to)` 内非换行字符抹成空格。 */
  const blank = (from, to) => {
    for (let index = from; index < to; index += 1) if (out[index] !== '\n') out[index] = ' '
  }
  // 未闭合的字符串 / 模板 / 块注释会把其后正文整段抹掉，掩码「抹平了」不代表「判对了」。
  let terminated = true
  // 正则起头判定看**前一个词法单元**，不只看前一个字符：`return /re/` 与
  // `a / b` 的前一个字符都是字母，区别在于前者前词是关键字。只按字符判定时
  // `return` / `typeof` / `throw` / `void` / `case` / `await` / `yield` / `new` /
  // `delete` / `in` / `of` 之后的 `/` 会被误判成除号，正则正文里的 `{` `}` 漏进掩码。
  // 漏出的花括号会参与全局配平：净抵消时 `braceSpans()` 仍报 `reliable === true`，
  // 由此绕过 `unreliable` 保守命中并让 `enclosingBlock()` 给出错误的包络。
  let prev = ''
  // 紧邻 `prev` 之前同词元的标识符文本（`prev` 非标识符字符时为空串）。
  let prevWord = ''
  let at = 0
  while (at < text.length) {
    const char = text[at]
    const next = text[at + 1]
    if (char === '/' && next === '/') {
      const stop = text.indexOf('\n', at)
      const end = stop === -1 ? text.length : stop
      blank(at, end)
      at = end
      continue
    }
    if (char === '/' && next === '*') {
      const stop = text.indexOf('*/', at + 2)
      if (stop === -1) terminated = false
      const end = stop === -1 ? text.length : stop + 2
      blank(at, end)
      at = end
      continue
    }
    if (char === "'" || char === '"' || char === '`') {
      let end = at + 1
      let closed = false
      while (end < text.length) {
        if (text[end] === '\\') {
          end += 2
          continue
        }
        if (text[end] === char) {
          end += 1
          closed = true
          break
        }
        // 单双引号字符串不跨行；止于行尾即未闭合（JSX 文本里的裸撇号也走这里），记不可信。
        if (char !== '`' && text[end] === '\n') break
        end += 1
      }
      if (!closed) terminated = false
      blank(at + 1, Math.min(end, text.length))
      prev = char
      prevWord = ''
      at = Math.max(end, at + 1)
      continue
    }
    if (char === '/' && !endsValue(prev, prevWord)) {
      let end = at + 1
      let inClass = false
      let closed = false
      while (end < text.length) {
        const inner = text[end]
        if (inner === '\\') {
          end += 2
          continue
        }
        if (inner === '\n') break
        if (inner === '[') inClass = true
        else if (inner === ']') inClass = false
        else if (inner === '/' && !inClass) {
          closed = true
          end += 1
          break
        }
        end += 1
      }
      if (closed) {
        blank(at + 1, end)
        prev = '/'
        prevWord = ''
        at = end
        continue
      }
    }
    if (!/\s/.test(char)) {
      prev = char
      prevWord = /[\w$]/.test(char) ? prevWord + char : ''
    }
    at += 1
  }
  return { masked: out.join(''), terminated }
}

/**
 * 在掩码文本上求全文花括号配对，产出逐个 `{` 的配对下标与「全局是否配平」。
 *
 * @param {string} masked - `maskNonCode()` 的产物。
 * @returns {{ readonly reliable: boolean, readonly matchOf: Int32Array }} `reliable` 为
 *   「全局配平到 0」；`matchOf[i]` 是下标 `i` 处 `{` 的配对 `}` 下标（非 `{` 处为 -1）。
 */
export function braceSpans(masked) {
  const matchOf = new Int32Array(masked.length).fill(-1)
  /** @type {number[]} */
  const stack = []
  let depth = 0
  for (let at = 0; at < masked.length; at += 1) {
    const char = masked[at]
    if (char === '{') {
      stack.push(at)
      depth += 1
      continue
    }
    if (char !== '}') continue
    depth -= 1
    const open = stack.pop()
    if (open !== undefined) matchOf[open] = at
  }
  return { reliable: depth === 0, matchOf }
}
