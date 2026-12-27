/**
 * CSS Modules 与纯 CSS 的模块类型垫片（宿主虚拟模块）。
 *
 * @module dsh-session-notification/client/contracts/css-modules
 */
declare module '*.module.css' {
  const classes: Record<string, string>
  export default classes
}

declare module '*.css'
