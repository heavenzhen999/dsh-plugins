/**
 * 额度条测试的真实渲染环境：读两份真实样式源、按 CSS Module 实测映射换成哈希类名、编译后注入 `<style>`，让 `getComputedStyle` 能级联。
 *
 * jsdom 的 `getComputedStyle` 只做同特异性后置覆盖（不比较特异性、不识别 `!important`）、没有布局引擎；空串一律交回调用点比较，只有环境性问题（类名映射失配、token 块缺失、样式未注入）才抛错。
 *
 * @module dsh-cost-panel/tests/stubs/strip-env
 */
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { within } from '@testing-library/react'
import { transform } from 'lightningcss'
import css from '../../src/client/components/panels/instance-strip-card.module.css'

const HERE = dirname(fileURLToPath(import.meta.url))
const STRIP_CSS_FILE = resolve(HERE, '../../src/client/components/panels/instance-strip-card.module.css')
const TOKEN_CSS_FILE = resolve(HERE, '../../src/client/components/settings/settings-card.module.css')

const CLASS_MAP = css as unknown as Record<string, string | undefined>

const STYLE_MARK = 'data-strip-style'

function compile(code: string): string {
  return transform({ filename: 'strip-css-env.css', code: Buffer.from(code), minify: false }).code.toString()
}

function scoped(source: string): string {
  const names = [...new Set([...source.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)].map((match) => match[1]))].sort(
    (left, right) => right.length - left.length,
  )
  let out = source
  for (const name of names) {
    const hashed = CLASS_MAP[name]
    if (hashed === undefined) throw new Error(`样式源里的类名 .${name} 没有 CSS Module 映射（样式与组件失配）`)
    out = out.replaceAll(new RegExp(`\\.${name}(?![\\w-])`, 'g'), `.${hashed}`)
  }
  return out
}

function blockOf(source: string, opener: string): string {
  const at = source.indexOf(`${opener} {`)
  if (at < 0) throw new Error(`token 载体缺少块：${opener}`)
  return source.slice(at, source.indexOf('}', at) + 1)
}

/** 把额度条与 token 的样式装进当前 jsdom 文档；只注入 token 的 `:root` 与深色块，设置卡的其余规则与本判据无关、注入只会把无关类名带进级联面。 */
export function installStripStyles(): HTMLStyleElement {
  const tokens = readFileSync(TOKEN_CSS_FILE, 'utf8')
  const tokenBlocks = blockOf(tokens, ':root') + blockOf(tokens, 'body[data-ds-dark-theme]')
  const style = document.createElement('style')
  style.setAttribute(STYLE_MARK, '')
  style.textContent = compile(scoped(readFileSync(STRIP_CSS_FILE, 'utf8'))) + compile(tokenBlocks)
  document.head.append(style)
  return style
}

/** 移除本模块注入的样式（`afterEach` 用；不依赖调用方持有元素）。 */
export function clearStripStyles(): void {
  for (const node of document.querySelectorAll(`style[${STYLE_MARK}]`)) node.remove()
}

/** 注入的样式表是否已在文档里（环境自检用）。 */
export function stripStylesInstalled(): boolean {
  return document.querySelector(`style[${STYLE_MARK}]`) !== null
}

/** 读 token 变量在根元素上的取值（判据的取值真源，与组件渲染无关）。 */
export function tokenOf(name: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  if (value === '') throw new Error(`:root 上没有变量 ${name}（token 块未注入）`)
  return value
}

/** 读一个元素某属性在计算样式里的值，**无声明时返回空串**；调用点一律写 `toBe(<期望值>)`，于是「规则被删 / 值被换」落在断言失败上，而不是 helper 的防护性抛错。 */
export function declaredOrEmpty(element: Element, property: string): string {
  const raw = getComputedStyle(element).getPropertyValue(property).trim()
  const wrapper = /^var\((--[\w-]+)\)$/.exec(raw)
  if (wrapper === null) return raw
  return getComputedStyle(document.documentElement).getPropertyValue(wrapper[1]).trim()
}

/** 读一个元素**自己**在可访问名里的实际贡献：作用域取父节点（`within` 查不到 container 自身），`computeAccessibleName` 会剔掉 `aria-hidden` / `display:none` 的子树。 */
export function accessibleNameOf(element: HTMLElement): string {
  const scope = element.parentElement ?? element.ownerDocument.body
  const names: string[] = []
  within(scope).getByRole('button', {
    name: (name, node) => {
      if (node === element) names.push(name)
      return true
    },
  })
  if (names.length !== 1) throw new Error(`目标按钮没有参与可访问名计算（命中 ${names.length} 次）`)
  return names[0]
}

/** 解析一个元素某属性在计算样式里的**颜色**值（`var()` 已求值），无声明则返回 `''`；调用点只有遍历统计，故「没有声明」是正常结果而不是环境故障。 */
export function resolvedColorOf(element: Element, property = 'color'): string {
  const raw = getComputedStyle(element).getPropertyValue(property).trim()
  const wrapper = /^var\((--[\w-]+)\)$/.exec(raw)
  if (wrapper === null) return raw
  return getComputedStyle(document.documentElement).getPropertyValue(wrapper[1]).trim()
}

/** 统计子树里「取到某个 token 色」的元素（含根节点自身）：比较的是**色值字符串等值**而非颜色语义等值，故调用点拿「集合等于哪个节点」做正向比较。 */
export function tintedBy(root: Element, tokenName: string): HTMLElement[] {
  const target = tokenOf(tokenName)
  const all = [root, ...root.querySelectorAll('*')].filter((node): node is HTMLElement => node instanceof HTMLElement)
  return all.filter((node) => resolvedColorOf(node) === target)
}
