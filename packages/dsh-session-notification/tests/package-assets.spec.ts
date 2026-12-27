/** 资产随包发布：`files` 含 assets，且 assets/voice/{zh,en}/{3 kind}.mp3 存在且非空。 */
import { readdir, readFile, stat } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'

const PKG_ROOT = new URL('../', import.meta.url)
const pkg = JSON.parse(await readFile(new URL('package.json', PKG_ROOT), 'utf8')) as {
  name: string
  version: string
  files: string[]
}

const LANGS = ['zh', 'en'] as const
const KINDS = ['completed', 'question', 'approval'] as const
const ASSETS = LANGS.flatMap((lang) => KINDS.map((kind) => `assets/voice/${lang}/${kind}.mp3`))

describe('资产随包发布契约（npm files + 每语言 3 项 / 合计 6 个语音资产）', () => {
  it('files 含 "assets"（发布文件集合含资产目录，否则语音资产不进发布物）', () => {
    expect(pkg.files).toContain('assets')
  })

  it('assets/voice/{zh,en}/{3 kind}.mp3 每语言三项、合计六项且都存在', async () => {
    expect(KINDS, '三类语音类别').toHaveLength(3)
    expect(ASSETS, '每语言 3 项 × 2 语言').toHaveLength(6)

    // 目录层面也收窄：每语言只剩三类 mp3。
    for (const lang of LANGS) {
      const files = (await readdir(new URL(`assets/voice/${lang}/`, PKG_ROOT))).filter((n) => n.endsWith('.mp3'))
      expect(files.sort(), `${lang} 目录 mp3 集合`).toEqual(['approval.mp3', 'completed.mp3', 'question.mp3'])
    }

    for (const rel of ASSETS) {
      const info = await stat(new URL(rel, PKG_ROOT))
      expect(info.isFile(), rel).toBe(true)
    }
  })

  it('6 个资产均非空', async () => {
    for (const rel of ASSETS) {
      const data = await readFile(new URL(rel, PKG_ROOT))
      expect(data.length, rel).toBeGreaterThan(0)
    }
  })
})
