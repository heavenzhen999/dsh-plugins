/**
 * 插件包 tsdown 配置的共享工厂。
 *
 * 九个产出包的双半区预设逐字相同（平台模块表、CSS Modules 编译参数、纯度门、
 * 闭包加载器三行），差异只有包名；把预设收在一处，包内配置就只剩包名，
 * 预设变更只发生在这个文件里。两半区共用 `lib/` 产物目录，所以 `clean` 必须保持关闭，
 * 否则后跑的半区会清掉先跑的半区的产物。
 *
 * 单入口包（无浏览器半区的插件）传 `client: false`：工厂只返回 node 半区配置，不产出
 * `lib/client.js`。该开关缺省为 true，不传时两份配置的内容与顺序与引入开关之前逐字一致。
 *
 * 包名是唯一入参，bundle 标识、样式标签标识、CSS Modules 作用域与纯度门名称全由它派生：
 * 这些取值必须与宿主 module table 登记的包名一致，散落在包内的多份字面量一旦漂移，
 * 构建期标识与运行期标识就会对不上，而且漂移本身不报错。
 *
 * @module dsh-plugin-shared/tsdown-base
 */
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { basename, dirname, resolve as resolvePath, sep } from 'node:path'
import type { UserConfig } from 'tsdown'
import { transform } from 'lightningcss'

/** 浏览器 bundle 的 NODE_ENV 语义（dev build 保留 dev 分支；产物默认 production）。 */
const MODE = process.env.NODE_ENV ?? 'production'

/**
 * 平台模块表：宿主 module table 在 shell 启动时提供这些 specifier，客户端 bundle 一律外部 require。
 * 对齐 `@deepseek-ai/dsh-client-web@0.4.0-rc.1` 导出的 `PLATFORM_MODULES`：`@deepseek-ai/cordis`、`zod`
 * 与 client-store 由 shell 种子提供；React、React DOM 与 TanStack Virtual 由 immediately 行
 * `@deepseek-ai/dsh-client-ui-react` 的 bundle 提供；ui-slots、ui-primitives 与 ui-dockkit 是带
 * `immediately: true` 的动态客户端包，经各自 Client 行注册。
 */
const PLATFORM_MODULES = [
  'react',
  'react/jsx-runtime',
  'react-dom',
  'react-dom/client',
  '@deepseek-ai/cordis',
  'zod',
  '@tanstack/react-virtual',
  '@deepseek-ai/dsh-client-store',
  '@deepseek-ai/dsh-client-ui-slots',
  '@deepseek-ai/dsh-client-ui-primitives',
  '@deepseek-ai/dsh-client-ui-dockkit',
] as const

/** 客户端 bundle 的冻结外部表：平台模块一律不内联，模块表答不了的包才内联。 */
const CLIENT_EXTERNALS: readonly string[] = PLATFORM_MODULES

/**
 * CSS Modules 虚 id 插件：把 `x.module.css` 编为类名映射 + 注入 style 标签。
 * 虚 id 内保留解析后的绝对路径（load 侧据此读源文件）；后缀 .mjs 不以 .css
 * 结尾（避开 tsdown 的 css guard）。
 */
const CSS_VIRTUAL_PREFIX = '\0dsh-css:'
const CSS_VIRTUAL_SUFFIX = '.mjs'

function resolveCssSource(source: string, importer: string): string {
  const emitted = resolvePath(dirname(importer), source)
  if (existsSync(emitted)) return emitted
  // src 与 lib/types 双面：tsc 产物引用同名 css 时回到 src 目录找。
  const marker = `${sep}lib${sep}types${sep}`
  const boundary = emitted.indexOf(marker)
  if (boundary < 0) return emitted
  return resolvePath(emitted.slice(0, boundary), 'src', emitted.slice(boundary + marker.length))
}

function cssModulesPlugin(
  packageName: string,
  scope: string,
): {
  name: string
  resolveId: (source: string, importer: string | undefined) => string | null
  load: (this: { addWatchFile: (file: string) => void }, virtualId: string) => Promise<string | null>
} {
  return {
    name: `${scope}:css-modules`,
    resolveId(source: string, importer: string | undefined) {
      if (!source.endsWith('.module.css')) return null
      const abs = importer !== undefined ? resolveCssSource(source, importer) : source
      return CSS_VIRTUAL_PREFIX + abs + CSS_VIRTUAL_SUFFIX
    },
    async load(this: { addWatchFile: (file: string) => void }, virtualId: string) {
      if (!virtualId.startsWith(CSS_VIRTUAL_PREFIX)) return null
      const fileId = virtualId.slice(CSS_VIRTUAL_PREFIX.length, -CSS_VIRTUAL_SUFFIX.length)
      this.addWatchFile(fileId)
      const source = await readFile(fileId)
      const { code, exports: cssExports } = transform({
        filename: basename(fileId),
        code: source,
        cssModules: { pattern: '[hash]_[local]' },
        minify: true,
      })
      const classMap: Record<string, string> = {}
      // 确定性排序：lightningcss 的 cssExports 迭代顺序与进程 hash 种子相关。
      for (const [local, exp] of Object.entries(cssExports ?? {}).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
        classMap[local] = exp.name
      }
      const tagId = `${packageName}/${basename(fileId)}`
      return [
        `const css = ${JSON.stringify(code.toString())};`,
        `const tagId = ${JSON.stringify(tagId)};`,
        `if (typeof document !== 'undefined' && document.querySelector('style[data-plugin-css="' + tagId + '"]') === null) {`,
        `  const tag = document.createElement('style');`,
        `  tag.dataset.plugin = ${JSON.stringify(packageName)};`,
        '  tag.dataset.pluginCss = tagId;',
        '  tag.textContent = css;',
        '  document.head.appendChild(tag);',
        '}',
        'export default ' + JSON.stringify(classMap) + ';',
      ].join('\n')
    },
  }
}

/**
 * 浏览器 bundle 纯度门（构建时镜像）：
 * @deepseek-ai/ 开头且不在 CLIENT_EXTERNALS 的值 import 直接 throw——
 * 跨插件值 import 要么内联出重复运行时实例，要么 require 冻结表给不了的 specifier。
 */
function purityPlugin(scope: string): { name: string; resolveId: (source: string) => null | undefined | never } {
  return {
    name: `${scope}:client-bundle-purity`,
    resolveId(source: string) {
      if (!source.startsWith('@deepseek-ai/')) return null
      if (CLIENT_EXTERNALS.includes(source)) return null
      throw new Error(
        `client bundle purity: "${source}" is not a platform module (CLIENT_EXTERNALS) — ` +
          'cross-plugin value imports are forbidden; collaborate through cordis services ' +
          '(type-only imports are erased and never reach this gate)',
      )
    },
  }
}

/** 工厂入参：包名是唯一差异，其余一律由它派生。 */
export interface PluginTsdownOptions {
  /** 包名（含 scope），与 package.json 的 name 逐字一致。 */
  readonly packageName: string
  /** 是否产出 browser 半区；缺省 true。false 时只返回 node 半区配置。 */
  readonly client?: boolean
}

/**
 * 产出 tsdown 配置：索引 0 恒为 node ESM 半区；`client` 不为 false 时索引 1 追加
 * browser CJS 闭包半区。`client: false` 的包只返回长度 1 的数组。
 */
export function createPluginTsdownConfig(options: PluginTsdownOptions): UserConfig[] {
  const { packageName, client = true } = options
  const scopeBoundary = packageName.lastIndexOf('/')
  if (scopeBoundary < 0) {
    throw new Error(`packageName 必须含 scope（形如 @scope/name），收到 "${packageName}"`)
  }
  // 宿主 module table 与 style 标签用短名，bundle 标识用全名：两者都只能来自这一个入参。
  const shortName = packageName.slice(scopeBoundary + 1)

  /** node 半区：cordis 框架运行时从 dsh profile 树解析，import 保持 external。 */
  const libConfig: UserConfig = {
    name: packageName,
    entry: { index: 'src/index.ts' },
    outDir: 'lib',
    format: ['esm'],
    platform: 'node',
    target: 'es2024',
    fixedExtension: false,
    dts: false,
    clean: false,
    deps: { neverBundle: ['@deepseek-ai/cordis'] },
    plugins: [cssModulesPlugin(packageName, shortName)],
  }

  /** browser 半区：闭包加载器契约（banner/intro/footer 一字不差，宿主按此解包）。 */
  const clientConfig: UserConfig = {
    name: `${packageName}/client`,
    entry: { client: 'src/client/index.ts' },
    // 与 node 半区同一 lib/ 产物目录；entryFileNames 钉死为 lib/client.js。
    // clean 必须关闭——默认 clean 会清掉 node 半区的产物。
    outDir: 'lib',
    format: 'cjs',
    platform: 'browser',
    // 类型走 lib/types（tsc 产出）；此处 dts 会 wrap banner/footer 成 .d.cts 破坏解析。
    dts: false,
    // 插件代码在 Vite 模块图之外加载，自带 bundle 需携带 ts/tsx 映射供浏览器侧工具链。
    sourcemap: true,
    clean: false,
    deps: {
      neverBundle: [...CLIENT_EXTERNALS],
      // 冻结表外的包一律内联（loader 表答不了的 require 必炸）。
      alwaysBundle: (id: string) => (CLIENT_EXTERNALS.includes(id) ? undefined : true),
    },
    // CJS 是宿主闭包加载器（banner/footer）的契约，不能换成 ESM；关闭 tsdown 的迁移提示。
    checks: { legacyCjs: false },
    // 浏览器 bundle 会内联读 process.env.NODE_ENV / import.meta.env.MODE 的依赖
    // （zustand/immer 等）；cjs 产物无法携带 import.meta，必须在此替换否则工厂启动即抛。
    define: {
      'process.env.NODE_ENV': JSON.stringify(MODE),
      'import.meta.env.MODE': JSON.stringify(MODE),
      'import.meta.env': JSON.stringify({ MODE }),
    },
    outputOptions: {
      entryFileNames: 'client.js',
      banner: `window.__ModuleLoader__.load({ id: ${JSON.stringify(packageName)}, factory: (require) => {`,
      footer: 'return module.exports; } });',
      intro: 'var module = { exports: {} }; var exports = module.exports;',
    },
    plugins: [purityPlugin(shortName), cssModulesPlugin(packageName, shortName)],
  }

  return client ? [libConfig, clientConfig] : [libConfig]
}
