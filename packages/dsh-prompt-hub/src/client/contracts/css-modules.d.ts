/**
 * Module type shims for CSS Modules and plain CSS (host virtual modules).
 *
 * @module dsh-prompt-hub/client/contracts/css-modules
 */
declare module '*.module.css' {
  const classes: Record<string, string>
  export default classes
}

declare module '*.css'
