/**
 * 门禁输出形态（`docs/门禁规范.md` §2 的唯一实现）。
 *
 * 一条断言一条违规记录 `{ file, line, clause, message }`；一行一处违规：
 * `<文件>[:<行>]: <条款编号>: <消息>`。条款编号与消息分列，消息内不再重复编号与文件名。
 *
 * @module scripts/base/core/report
 */

/**
 * 把一条违规记录渲染成标准行。
 *
 * @param {{ file?: string, line?: number, clause?: string | null, message: string }} violation - 违规记录。
 * @returns {string} 标准行。
 */
export function formatViolation(violation) {
  const file = violation.file ?? '-'
  const location = typeof violation.line === 'number' ? `${file}:${violation.line}` : file
  const clause = violation.clause ?? '-'
  return `${location}: ${clause}: ${violation.message}`
}

/**
 * 输出一批违规记录并把退出码置 1。
 *
 * @param {string} gateName - 门禁名（如 `check:repo`）。
 * @param {Array<{ file?: string, line?: number, clause?: string | null, message: string }>} violations - 违规记录。
 * @returns {number} 退出码。
 */
export function fail(gateName, violations) {
  for (const violation of violations) console.log(formatViolation(violation))
  console.log(`${gateName}失败（${violations.length} 处）`)
  process.exitCode = 1
  return 1
}

/**
 * 输出通过摘要。
 *
 * @param {string} gateName - 门禁名。
 * @param {string} [detail] - 可选附注（如扫描面）。
 */
export function ok(gateName, detail) {
  console.log(detail === undefined ? `${gateName}通过` : `${gateName}通过（${detail}）`)
}

/**
 * 统一出口：有违规记录则失败，无违规记录则通过。
 *
 * @param {string} gateName - 门禁名。
 * @param {Array<{ file?: string, line?: number, clause?: string | null, message: string }>} violations - 违规记录。
 * @param {string} [detail] - 通过时的附注。
 * @returns {number} 退出码。
 */
export function report(gateName, violations, detail) {
  if (violations.length > 0) return fail(gateName, violations)
  ok(gateName, detail)
  return 0
}
