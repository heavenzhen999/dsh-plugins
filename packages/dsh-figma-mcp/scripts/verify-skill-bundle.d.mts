/** 构建守卫脚本的类型声明：测试直接 import 它的纯函数。 */

/** 检查入参。 */
export interface BundleCheckOptions {
  /** 包根绝对路径。 */
  packageRoot: string
  /** 该包的 `package.json` 清单。 */
  manifest: { files?: readonly string[] } | undefined
  /** 文件存在性探测，默认 `node:fs` 的 `existsSync`。 */
  exists?: (path: string) => boolean
  /** 产物入口绝对路径，默认 `<包根>/lib/index.js`。 */
  entryPath?: string
}

/**
 * 收集随包技能的构建问题。
 *
 * @param options - 包根、清单、产物入口与存在性探测。
 * @returns 问题描述列表；空数组表示通过。
 */
export function collectBundleProblems(options: BundleCheckOptions): string[]
