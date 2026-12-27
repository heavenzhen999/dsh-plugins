/**
 * 规则名称：R-PKG-SCREENSHOTS-FILE · 插件截图清单 `screenshots.json` 的形态与引用
 *
 * 条款：
 * `screenshots.json` 的截图清单：
 *
 * - `screenshots.json` 顶层必须为数组或 { screenshots: [...] }
 * - `screenshots.json` 条目数量必须为 1–8
 * - `screenshots.json` 第 … 条必须为非空字符串
 * - `screenshots.json` 第 … 条 URL 必须为 GitHub 托管的 https 地址（…）
 * - `screenshots.json` 第 … 条相对路径必须位于包内（…）
 * - `screenshots.json` 第 … 条指向的文件不存在（…）
 *
 * 范围：`packages/* /screenshots.json`、`!packages/dsh-plugin-shared/**`
 *
 * @module scripts/check/r-pkg/r-pkg-screenshots-file.mjs
 */

import { isAbsolute, join, relative, resolve } from 'node:path'
import { fileExists, packages, readText, REPO_ROOT } from '../../base/core/repo.mjs'
import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-PKG-SCREENSHOTS-FILE'
const PUBLISH_SCREENSHOT_MAX = 8
const PUBLISH_SCREENSHOT_MIN = 1

function resolvePublishAsset(pkgDir, value) {
  if (typeof value !== 'string' || value.trim() === '') return null
  if (isAbsolute(value) || value.startsWith('//') || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value)) return null
  const abs = resolve(pkgDir, value)
  const rel = relative(pkgDir, abs).split('\\').join('/')
  if (rel === '' || rel === '..' || rel.startsWith('../') || isAbsolute(rel)) return null
  return { abs, rel }
}

function isUrlLike(value) {
  return value.startsWith('//') || /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value)
}

function isGitHubHttpsUrl(value) {
  if (!value.startsWith('https://')) return false
  let url
  try {
    url = new URL(value)
  } catch {
    return false
  }
  const host = url.hostname.toLowerCase()
  return host === 'github.com' || host.endsWith('.githubusercontent.com') || host.endsWith('.github.io')
}

function run() {
  for (const pkg of packages) {
    if (pkg.isShared) continue
    const pkgDir = join(REPO_ROOT, 'packages', pkg.dir)
    const screenshotsFile = `packages/${pkg.dir}/screenshots.json`
    const screenshotsAbs = join(pkgDir, 'screenshots.json')
    if (!fileExists(screenshotsAbs)) {
      addUnableToJudge(RULE_NAME, screenshotsFile, '缺少 screenshots.json 文件，无法判定发布资产（判定无法执行）')
      continue
    }
    let parsed
    let parsedOk = true
    try {
      parsed = JSON.parse(readText(screenshotsAbs))
    } catch {
      parsedOk = false
    }
    if (!parsedOk) {
      addUnableToJudge(RULE_NAME, screenshotsFile, '`screenshots.json` 解析失败')
      continue
    }
    let entries = null
    if (Array.isArray(parsed)) entries = parsed
    else if (parsed !== null && typeof parsed === 'object' && Array.isArray(parsed.screenshots)) {
      entries = parsed.screenshots
    }
    if (entries === null) {
      addViolation(RULE_NAME, screenshotsFile, '`screenshots.json` 顶层必须为数组或 { screenshots: [...] }')
      continue
    }
    if (entries.length < PUBLISH_SCREENSHOT_MIN || entries.length > PUBLISH_SCREENSHOT_MAX) {
      addViolation(RULE_NAME, screenshotsFile, '`screenshots.json` 条目数量必须为 1–8')
    }
    for (const [index, entry] of entries.entries()) {
      if (typeof entry !== 'string' || entry.trim() === '') {
        addViolation(RULE_NAME, screenshotsFile, `\`screenshots.json\` 第 ${index + 1} 条必须为非空字符串`)
        continue
      }
      if (isUrlLike(entry)) {
        if (!isGitHubHttpsUrl(entry)) {
          addViolation(
            RULE_NAME,
            screenshotsFile,
            `\`screenshots.json\` 第 ${index + 1} 条 URL 必须为 GitHub 托管的 https 地址（${entry}）`,
          )
        }
        continue
      }
      const shot = resolvePublishAsset(pkgDir, entry)
      if (shot === null) {
        addViolation(
          RULE_NAME,
          screenshotsFile,
          `\`screenshots.json\` 第 ${index + 1} 条相对路径必须位于包内（${entry}）`,
        )
      } else if (!fileExists(shot.abs)) {
        addViolation(
          RULE_NAME,
          screenshotsFile,
          `\`screenshots.json\` 第 ${index + 1} 条指向的文件不存在（${shot.rel}）`,
        )
      }
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
