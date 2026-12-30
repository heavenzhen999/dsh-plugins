/**
 * README 下载链接与发布常量一致：两份 README 中的 Figwright Release 链接须逐字等于 `BRIDGE_PLUGIN_RELEASE_URL`。
 *
 * @module dsh-figma-mcp/tests/readme-release-link
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BRIDGE_PLUGIN_RELEASE_URL } from '../src/shared/bridge.ts'

const RELEASE_LINK = /https:\/\/github\.com\/awdr74100\/figwright\/releases\/tag\/v[0-9A-Za-z._-]+/g

function releaseLinksOf(file: string): string[] {
  const text = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')
  return [...text.matchAll(RELEASE_LINK)].map((match) => match[0])
}

describe('README 与 BRIDGE_PLUGIN_RELEASE_URL', () => {
  it('中英 README 都含且仅含与常量一致的 Figwright Release 链接', () => {
    for (const file of ['README.md', 'README.en.md']) {
      const links = releaseLinksOf(file)
      expect(links.length, `${file} 未找到 Figwright Release 链接`).toBeGreaterThan(0)
      for (const link of links) expect(link, file).toBe(BRIDGE_PLUGIN_RELEASE_URL)
    }
  })
})
