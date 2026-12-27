/**
 * 锁步契约：`cordis.patch.yml` 的 `id` / `name` 与 `ENTRY_ID` / `PACKAGE_NAME` 必须逐字相同（只读包根 YAML 与 `src/shared/` 常量，不引入半区）。
 *
 * @module dsh-figma-mcp/tests/bundle-entry-id
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ENTRY_ID } from '../src/shared/config.ts'
import { PACKAGE_NAME } from '../src/shared/identity.ts'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

function patchText(): string {
  return readFileSync(join(root, 'cordis.patch.yml'), 'utf8')
}

describe('bundle patch 契约', () => {
  it('cordis.patch.yml 的 id 与 ENTRY_ID 逐字相同', () => {
    expect(patchText()).toContain(`id: ${ENTRY_ID}`)
  })

  it('cordis.patch.yml 的 name 与 PACKAGE_NAME 逐字相同', () => {
    expect(patchText()).toContain(`name: '${PACKAGE_NAME}'`)
  })
})
