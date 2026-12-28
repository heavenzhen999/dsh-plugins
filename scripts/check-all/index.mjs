/**
 * `pnpm check:all` 本地门禁入口：按序执行 `gates.mjs` 的全部 `STEPS`。
 *
 * 不接受参数；钩子与 `pnpm check:all` 都直接调用本文件。
 *
 * @module scripts/check-all
 */

import { STEPS } from './gates.mjs'
import { fail, runSteps } from './run.mjs'

const args = process.argv.slice(2)
if (args.length > 0) fail(`本入口不接受参数：${args.join(' ')}`)
runSteps(STEPS)
