/**
 * 插件规则共用的路径 / 命名 / 文案判定面与命中常量。
 *
 * 只做文件名与路径形态判定，不读环境变量、不落盘；消息由规则层拼装。
 * AST 节点形态助手在 `scripts/base/ast/node-shape.mjs`。
 *
 * @module scripts/base/rules/targets
 */

/** 仓库根路径（规则在 oxlint 进程内执行，用 cwd 判定相对路径）。 */
export const REPO_ROOT = process.cwd()

/** 把绝对/相对文件名统一成自仓库根起的 POSIX 相对路径。 */
export function toRepoPath(filename) {
  const normalized = filename.replaceAll('\\', '/')
  const prefix = `${REPO_ROOT.replaceAll('\\', '/')}/`
  return normalized.startsWith(prefix) ? normalized.slice(prefix.length) : normalized
}

/** 类型声明名的形态（`R-CODE-NAMING-CASE`）：PascalCase。 */
export const PASCAL = /^[A-Z][A-Za-z0-9]*$/

/** 模块级字面量常量名的形态（`R-CODE-NAMING-CASE`）：SCREAMING_SNAKE。 */
export const SCREAMING_SNAKE = /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*$/

/** 取路径最后一段并去掉扩展名链（`x.module.css` → `x`）。 */
export function basenameStem(path) {
  const base = path.split('/').pop() ?? ''
  return base
    .replace(/\.d\.ts$/, '')
    .replace(/\.spec\.(tsx?)$/, '')
    .replace(/\.module\.css$/, '')
    .replace(/\.(tsx?|mjs|css|js)$/, '')
}

/** 汉字（含扩展 A 与兼容区）：中文文案的最小可判信号。 */
export const HAN_TEXT = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/

/** 字母（任意文字）：JSX 文本节点里出现即视为文案，中英文同判。 */
export const ANY_LETTER = /\p{L}/u

/** 可见属性闭集：这些属性的值就是面向用户的文案（标题 / 占位值 / 可访问名）。 */
export const VISIBLE_TEXT_ATTRS = new Set([
  'title',
  'placeholder',
  'alt',
  'aria-label',
  'aria-description',
  'aria-valuetext',
  'label',
])

/** 文件名 stem → 对外组件名：kebab 各段首字母大写后拼接（`settings-card` → `SettingsCard`）。 */
export function componentNameOf(stem) {
  return stem
    .split('-')
    .filter((part) => part !== '')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
}
