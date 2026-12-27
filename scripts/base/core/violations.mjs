/**
 * 规则组检查器的单一违规记录：统一保存违规项列表并提供追加函数。
 *
 * @module scripts/base/core/violations
 */

/** @typedef {{ clause?: string | null, file?: string, line?: number, message: string }} Violation */

/** @type {Violation[]} */
export const violations = []

/**
 * 追加一条违规记录。
 *
 * @param {string | null | undefined} clause - 条款编号。
 * @param {string} file - 文件或位置。
 * @param {string} message - 违规消息。
 * @param {number} [line] - 行号。
 */
export const addViolation = (clause, file, message, line) => violations.push({ clause, file, message, line })

/**
 * 追加一条「判定无法执行」的失败记录；它不计入条款细则数量，只表示本次检查没有跑成。
 *
 * @param {string | null | undefined} clause - 条款编号。
 * @param {string} file - 文件或位置。
 * @param {string} message - 失败原因（须给出可解析的改法）。
 * @param {number} [line] - 行号。
 */
export const addUnableToJudge = (clause, file, message, line) => violations.push({ clause, file, message, line })
