/**
 * `app-labels` 契约：名册读面**不自持 id 名单**，
 * 顺序取自共用真源 `packages/dsh-open-in-editor/src/shared/editor-catalog.ts`（`EDITOR_ORDER`），
 * 本模块只派生 `app.<id>` 键名；名册外 id 返回 `null`，且不再重导出终端族。
 */
import { describe, expect, it } from 'vitest'
import * as appLabels from '../../../../src/client/components/menu/app-labels.ts'
import { APP_LABEL_KEY, appLabelKeyOf } from '../../../../src/client/components/menu/app-labels.ts'
import { EDITOR_ORDER } from '../../../../src/shared/editor-catalog.ts'
import { en, zh, type OpenInEditorKey } from '../../../../src/client/i18n/index.ts'

const OFFICIAL_IDS = [
  'finder',
  'explorer',
  'filemanager',
  'cursor',
  'vscode',
  'vscodeinsiders',
  'windsurf',
  'zed',
  'sublimetext',
  'xcode',
  'androidstudio',
  'intellij',
  'pycharm',
  'webstorm',
  'phpstorm',
  'goland',
  'rider',
  'rustrover',
  'fork',
  'sourcetree',
  'github',
  'tower',
  'gitkraken',
  'smartgit',
  'sublimemerge',
  'ghostty',
  'warp',
  'iterm',
  'kitty',
  'terminal',
  'windowsterminal',
  'gitbash',
  'gnometerminal',
  'konsole',
] as const

const QODER_ID = 'qoder'

/** 名册全量 35 项 = 官方 34 项原序（`cursor` 在 `vscode` 之前、含泛化 `terminal`）+ 末位 `qoder`。 */
const ROSTER_IDS = [...OFFICIAL_IDS, QODER_ID] as const

describe('01 · menu/app-labels', () => {
  it('名册前 34 项与官方顺序逐项相等，末位追加 qoder', () => {
    expect(OFFICIAL_IDS).toHaveLength(34)
    expect(EDITOR_ORDER).toHaveLength(35)
    expect(EDITOR_ORDER.slice(0, 34)).toEqual([...OFFICIAL_IDS])
    expect(EDITOR_ORDER[EDITOR_ORDER.length - 1]).toBe(QODER_ID)
  })

  it('cursor 位于 vscode 之前，且包含泛化 terminal', () => {
    expect(EDITOR_ORDER.indexOf('cursor')).toBeLessThan(EDITOR_ORDER.indexOf('vscode'))
    expect(EDITOR_ORDER).toContain('terminal')
  })

  it('名册共 35 项 = 官方 34 项 + 末位 qoder', () => {
    expect(OFFICIAL_IDS).toHaveLength(34)
    expect(ROSTER_IDS).toHaveLength(35)
    expect(Object.keys(APP_LABEL_KEY)).toEqual([...ROSTER_IDS])
    const keys = Object.keys(APP_LABEL_KEY)
    expect(keys[keys.length - 1]).toBe(QODER_ID)
  })

  it('名册顺序 ≡ 共用真源 EDITOR_ORDER（35 项，不再自持副本）', () => {
    expect(EDITOR_ORDER).toHaveLength(35)
    expect(Object.keys(APP_LABEL_KEY)).toEqual([...EDITOR_ORDER])
  })

  it('每项键名为 app.<id>', () => {
    for (const id of ROSTER_IDS) {
      expect(appLabelKeyOf(id)).toBe(`app.${id}`)
    }
  })

  it('appLabelKeyOf(qoder) = app.qoder（官方 34 项之外仍属「可命名」集）', () => {
    expect(appLabelKeyOf(QODER_ID)).toBe('app.qoder')
  })

  it('appLabelKeyOf(terminal) = app.terminal（恢复的官方泛化终端行属「可命名」集）', () => {
    expect(appLabelKeyOf('terminal')).toBe('app.terminal')
  })

  it('appLabelKeyOf 对名册外 id 返回 null（= 官方「可命名」过滤语义）', () => {
    expect(appLabelKeyOf('__unknown__')).toBeNull()
    expect(appLabelKeyOf('')).toBeNull()
    expect(appLabelKeyOf('Cursor')).toBeNull()
    expect(appLabelKeyOf('Qoder')).toBeNull()
  })

  it('appLabelKeyOf 对原型链上的名字同样返回 null（表体为 null-prototype，非 hasOwn 之外的真名册项）', () => {
    for (const inherited of ['constructor', 'toString', 'hasOwnProperty', '__proto__', 'valueOf']) {
      expect(appLabelKeyOf(inherited), `原型链名 ${inherited} 泄漏成有效键`).toBeNull()
    }
  })

  it('键名在本包字典中真实存在（zh/en 双侧；键位与 locales.ts 同源，禁止漂移）', () => {
    for (const id of ROSTER_IDS) {
      const key = appLabelKeyOf(id) as OpenInEditorKey
      expect(typeof zh[key], `zh 缺 key: ${key}`).toBe('string')
      expect(typeof en[key], `en 缺 key: ${key}`).toBe('string')
    }
  })

  it('模块仅导出名册读面，不重导出终端族', () => {
    expect(Object.keys(appLabels).sort()).toEqual(['APP_LABEL_KEY', 'appLabelKeyOf'])
  })
})
