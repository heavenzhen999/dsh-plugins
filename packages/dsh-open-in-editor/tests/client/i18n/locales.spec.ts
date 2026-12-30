/**
 * locale 字典与 fmt 工具（node 环境）：zh/en key 集完全一致（双向）；en 镜像值非空；既有表全量键；
 * 键集终态 == 既有表 + 设置卡键 + 复制目录开关键 + 已安装软件表格键 + 新增 4 类（`menu.toggle` / `open.title` / `open.error` + 35 项 `app.<id>`）；
 * `KEY` 每个取值在 zh/en 两侧都有非空词条（界面不出现未命中字典的新文案）；父项文案为「在应用中打开 / Open in」；
 * fmt 插值/缺参保留；error.* 静态串；app.* 官方 34 项**逐字镜像官方** zh/en 文案（含泛化「终端」行 `app.terminal`），
 * 本包追加 `app.qoder` 单列（品牌名不翻译）；名册键锁 35 项、语言切换后 Qoder 行文案即时更新、失败/SSH 提示复用既有错误键。
 */
import { describe, expect, it } from 'vitest'
import { en, fmt, KEY, NS, zh, type OpenInEditorKey } from '../../../src/client/i18n/index.ts'
import { APP_LABEL_KEY, appLabelKeyOf } from '../../../src/client/components/menu/app-labels.ts'

const TABLE_KEYS = [
  'settings.title',
  'settings.showMenuItems.label',
  'settings.showMenuItems.description',
  'copyPath.failed',
  'menu.item.copyPath',
  'error.loopback-denied',
  'error.body-invalid',
  'error.missing-fields',
  'error.dir-missing',
  'error.entry-not-found',
  'error.command-not-found',
  'error.spawn-failed',
  'error.launch-failed',
  'error.unknown',
] as const satisfies readonly OpenInEditorKey[]

const CARD_KEYS = [
  'settings.description',
  'settings.showWorkspaceMenu.label',
  'settings.showWorkspaceMenu.description',
  'settingsResetDefault',
  'settingsInvalidValue',
] as const satisfies readonly OpenInEditorKey[]

const MENU_KEYS = [
  'menu.toggle',
  'open.title',
  'open.error',
  'open.workspaceDefault',
  'open.workspaceIn',
  'open.workspaceError',
] as const satisfies readonly OpenInEditorKey[]

/** 第三个开关（复制目录行）的文案键。 */
const COPY_DIRECTORY_KEYS = [
  'settings.showCopyDirectory.label',
  'settings.showCopyDirectory.description',
] as const satisfies readonly OpenInEditorKey[]

/** 已安装软件表格的文案键（块标题/说明、列头、行操作、加载/空/错误/只读态）。 */
const EDITOR_PREFERENCES_KEYS = [
  'settings.editorPreferences.label',
  'settings.editorPreferences.description',
  'settings.editorPreferences.columnApp',
  'settings.editorPreferences.columnVisible',
  'settings.editorPreferences.columnOrder',
  'settings.editorPreferences.showApp',
  'settings.editorPreferences.moveUp',
  'settings.editorPreferences.moveDown',
  'settings.editorPreferences.loading',
  'settings.editorPreferences.empty',
  'settings.editorPreferences.error',
  'settings.editorPreferences.readOnly',
] as const satisfies readonly OpenInEditorKey[]

const WORKSPACE_MENU_KEYS = [
  'settings.showWorkspaceMenu.label',
  'settings.showWorkspaceMenu.description',
  'open.workspaceIn',
  'open.workspaceError',
] as const satisfies readonly OpenInEditorKey[]

const OFFICIAL_PRODUCT_NAMES: Readonly<Record<string, string>> = {
  'app.cursor': 'Cursor',
  'app.vscode': 'VS Code',
  'app.vscodeinsiders': 'VS Code Insiders',
  'app.windsurf': 'Windsurf',
  'app.zed': 'Zed',
  'app.sublimetext': 'Sublime Text',
  'app.xcode': 'Xcode',
  'app.androidstudio': 'Android Studio',
  'app.intellij': 'IntelliJ IDEA',
  'app.pycharm': 'PyCharm',
  'app.webstorm': 'WebStorm',
  'app.phpstorm': 'PhpStorm',
  'app.goland': 'GoLand',
  'app.rider': 'Rider',
  'app.rustrover': 'RustRover',
  'app.fork': 'Fork',
  'app.sourcetree': 'Sourcetree',
  'app.github': 'GitHub Desktop',
  'app.tower': 'Tower',
  'app.gitkraken': 'GitKraken',
  'app.smartgit': 'SmartGit',
  'app.sublimemerge': 'Sublime Merge',
  'app.ghostty': 'Ghostty',
  'app.warp': 'Warp',
  'app.iterm': 'iTerm2',
  'app.kitty': 'kitty',
  'app.windowsterminal': 'Windows Terminal',
  'app.gitbash': 'Git Bash',
  'app.gnometerminal': 'GNOME Terminal',
  'app.konsole': 'Konsole',
}

const OFFICIAL_APP_ZH: Readonly<Record<string, string>> = {
  ...OFFICIAL_PRODUCT_NAMES,
  'app.finder': '访达',
  'app.explorer': '文件资源管理器',
  'app.filemanager': '文件管理器',
  'app.terminal': '终端',
}

const OFFICIAL_APP_EN: Readonly<Record<string, string>> = {
  ...OFFICIAL_PRODUCT_NAMES,
  'app.finder': 'Finder',
  'app.explorer': 'File Explorer',
  'app.filemanager': 'Files',
  'app.terminal': 'Terminal',
}

const LOCAL_APP_NAMES: Readonly<Record<string, string>> = {
  'app.qoder': 'Qoder',
}

describe('· locales 字典（L1-L4）', () => {
  it('NS 固定为 profile 条目 id；zh/en key 集完全一致（双向往返断言）', () => {
    expect(NS).toBe('heavenzhen999-dsh-open-in-editor')
    const zhKeys = Object.keys(zh)
    const enKeys = Object.keys(en)
    expect(enKeys).toHaveLength(zhKeys.length)
    for (const key of zhKeys) {
      expect(Object.prototype.hasOwnProperty.call(en, key), `en 缺 key: ${key}`).toBe(true)
    }
    for (const key of enKeys) {
      expect(Object.prototype.hasOwnProperty.call(zh, key), `zh 缺 key: ${key}`).toBe(true)
    }
  })

  it('L1b: en 镜像每条都是非空字符串（typed Record 之外再加运行时兜底）', () => {
    for (const key of Object.keys(zh) as OpenInEditorKey[]) {
      expect(typeof en[key]).toBe('string')
      expect(en[key].length).toBeGreaterThan(0)
    }
  })

  it('L1c: 既有表全量键在 zh 与 en 中均存在且值非空（无重复）', () => {
    expect(new Set(TABLE_KEYS).size).toBe(TABLE_KEYS.length)
    for (const key of TABLE_KEYS) {
      expect(typeof zh[key], `zh 缺 key: ${key}`).toBe('string')
      expect(zh[key].length, `zh 空值: ${key}`).toBeGreaterThan(0)
      expect(typeof en[key], `en 缺 key: ${key}`).toBe('string')
      expect(en[key].length, `en 空值: ${key}`).toBeGreaterThan(0)
    }
  })

  it('L1d: 键集终态 == 既有表 + 设置卡键 + 复制目录开关键 + 表格键 + 新增（3 键 + 35 项 app.*），无旧键残留', () => {
    const expected = [
      ...TABLE_KEYS,
      ...CARD_KEYS,
      ...COPY_DIRECTORY_KEYS,
      ...EDITOR_PREFERENCES_KEYS,
      ...MENU_KEYS,
      ...Object.keys(OFFICIAL_APP_ZH),
      ...Object.keys(LOCAL_APP_NAMES),
    ]
      .slice()
      .sort()
    expect(Object.keys(zh).slice().sort()).toEqual(expected)
    expect(Object.keys(en).slice().sort()).toEqual(expected)
  })

  it('L1d-2: 第三配置项文案键整体移除，zh/en 键集对称且无旧编辑器行口径残留', () => {
    const removedKeys = [
      'settings.showWorkspaceEditorRows.label',
      'settings.showWorkspaceEditorRows.description',
      'settings.showWorkspaceEditorRows.disabledReason',
    ]
    for (const key of removedKeys) {
      expect(Object.values(KEY), `KEY 仍含 ${key}`).not.toContain(key)
      expect(Object.hasOwn(zh, key), `zh 仍含 ${key}`).toBe(false)
      expect(Object.hasOwn(en, key), `en 仍含 ${key}`).toBe(false)
    }
    for (const [table, forbidden] of [
      [zh, /注入编辑器行/],
      [en, /Inject editor rows/],
    ] as const) {
      for (const [key, value] of Object.entries(table)) {
        expect(key, `残留第三项键：${key}`).not.toMatch(/showWorkspaceEditorRows/)
        expect(value, `${key} 仍含旧编辑器行文案`).not.toMatch(forbidden)
      }
    }
    expect(Object.keys(zh).slice().sort()).toEqual(Object.keys(en).slice().sort())
  })

  it('L1i: 三个开关说明与卡片描述只陈述各自职责（复制目录为独立顶层行，父项名为「在应用中打开」）', () => {
    expect(zh['settings.description']).not.toContain('编辑器行')
    expect(en['settings.description']).not.toMatch(/editor rows/i)
    for (const [key, value] of [
      ['settings.description', zh['settings.description']],
      ['settings.description', en['settings.description']],
      ['settings.showMenuItems.description', zh['settings.showMenuItems.description']],
      ['settings.showMenuItems.description', en['settings.showMenuItems.description']],
      ['settings.showWorkspaceMenu.description', zh['settings.showWorkspaceMenu.description']],
      ['settings.showWorkspaceMenu.description', en['settings.showWorkspaceMenu.description']],
    ] as const) {
      expect(value, `${key} 未按父项新名「在应用中打开 / Open in」表述`).toMatch(/在应用中打开|Open in/)
    }
    for (const [key, value] of [...Object.entries(zh), ...Object.entries(en)]) {
      expect(value, `${key} 仍把复制目录写成子菜单内的一行`).not.toMatch(
        /已装编辑器与「复制目录」|installed editors and Copy directory/i,
      )
    }
    for (const key of ['settings.showMenuItems.description', 'settings.showWorkspaceMenu.description'] as const) {
      expect(zh[key], `zh ${key} 未说明复制目录由自身开关控制`).toContain('复制目录')
      expect(en[key], `en ${key} 未说明复制目录由自身开关控制`).toContain('Copy directory')
    }
  })

  it('L1j: 三个开关的显示名与说明逐字为新文案，且无旧「覆盖」/Override 口径', () => {
    expect(zh['settings.showMenuItems.label']).toBe('会话菜单打开入口')
    expect(en['settings.showMenuItems.label']).toBe('Session menu open entry')
    expect(zh['settings.showMenuItems.description']).toBe(
      '在会话头「更多」菜单与会话行菜单提供本包的「在应用中打开」子菜单（只列已装编辑器）；关闭后这两个菜单不显示该入口。「复制目录」是独立顶层行，由它自己的开关控制，本开关不影响它或工作区菜单。',
    )
    expect(en['settings.showMenuItems.description']).toBe(
      "Show this plugin's Open in submenu (installed editors only) in the session header More menu and the session row menu; when off, neither menu shows this entry. Copy directory is a separate top-level row with its own switch: changing this switch never affects it or the workspace menu.",
    )
    expect(zh['settings.showWorkspaceMenu.label']).toBe('工作区菜单打开入口')
    expect(en['settings.showWorkspaceMenu.label']).toBe('Workspace menu open entry')
    expect(zh['settings.showCopyDirectory.label']).toBe('复制目录行')
    expect(en['settings.showCopyDirectory.label']).toBe('Copy directory row')
    expect(zh['settings.description']).toBe(
      '控制会话「更多」菜单、会话行菜单与工作区「…」菜单的「在应用中打开」入口与「复制目录」行，并在下方表格中调整已安装软件的显示与顺序。',
    )
    expect(en['settings.description']).toBe(
      'Control the Open in entry and the Copy directory row in the session More menu, session row menu, and workspace "…" menu, and adjust installed-app visibility and order in the table below.',
    )
    for (const [key, value] of Object.entries(zh)) {
      expect(value, `zh ${key} 仍含旧覆盖口径`).not.toContain('覆盖')
    }
    for (const [key, value] of Object.entries(en)) {
      expect(value, `en ${key} 仍含 Override 口径`).not.toMatch(/override/i)
    }
  })

  it('L1e: app-labels 的 35 项键位全部在本包字典内（键位真源同源，不漂移）', () => {
    const keys = Object.values(APP_LABEL_KEY).slice().sort()
    expect(keys).toHaveLength(35)
    for (const key of keys) {
      expect(Object.prototype.hasOwnProperty.call(zh, key), `zh 缺 key: ${key}`).toBe(true)
    }
  })

  it('fmt 插值 {name} → 参数值；缺参/undefined 原样保留占位符', () => {
    expect(fmt('已在 {editor} 中打开', { editor: 'Qoder' })).toBe('已在 Qoder 中打开')
    expect(fmt('目录不存在: {cwd}', {})).toBe('目录不存在: {cwd}')
    expect(fmt('目录不存在: {cwd}', { cwd: undefined })).toBe('目录不存在: {cwd}')
    expect(fmt('退出码 {exitCode}', { exitCode: 1 })).toBe('退出码 1')
    expect(fmt('{a}-{b}', { a: 'x' })).toBe('x-{b}')
    expect(fmt('纯静态串', { a: 'b' })).toBe('纯静态串')
  })

  it('error.* 键（8 码 + unknown）均为静态串——无 {param} 占位符（zh/en 同构）', () => {
    const newErrorKeys = TABLE_KEYS.filter((key) => key.startsWith('error.'))
    expect(newErrorKeys).toHaveLength(9)
    for (const key of newErrorKeys) {
      expect(zh[key], `zh ${key} 含占位符`).not.toMatch(/\{\w+\}/)
      expect(en[key], `en ${key} 含占位符`).not.toMatch(/\{\w+\}/)
    }
  })

  it('官方 34 项 app.* 文案逐字镜像官方 zh/en（F6 自持；禁把 git-worktree 的 openInApp.* 值当官方文案）', () => {
    for (const [key, value] of Object.entries(OFFICIAL_APP_ZH)) {
      expect(zh[key as OpenInEditorKey], `zh ${key}`).toBe(value)
    }
    for (const [key, value] of Object.entries(OFFICIAL_APP_EN)) {
      expect(en[key as OpenInEditorKey], `en ${key}`).toBe(value)
    }
  })

  it('复制目录文案：zh 为「复制目录」，en 为等义表述（需求 6.1 / 6.2）', () => {
    expect(zh['menu.item.copyPath']).toBe('复制目录')
    expect(en['menu.item.copyPath']).toBe('Copy directory')
  })

  it('menu.toggle 为父项新文案「在应用中打开 / Open in」，open.title 与 open.error 不变', () => {
    expect(zh['menu.toggle']).toBe('在应用中打开')
    expect(en['menu.toggle']).toBe('Open in')
    for (const [lang, value] of [
      ['zh', zh['menu.toggle']],
      ['en', en['menu.toggle']],
    ] as const) {
      expect(value, `${lang} 父项文案仍为旧「打开方式 / Open with」`).not.toMatch(/打开方式|Open with/i)
    }
    expect(zh['open.title']).toBe('用 {app} 打开')
    expect(en['open.title']).toBe('Open with {app}')
    expect(zh['open.error']).toBe('打开失败')
    expect(en['open.error']).toBe('Failed to open')
  })

  it('KEY 每个取值都在 zh / en 两侧有非空词条（界面不出现未命中字典的新文案）', () => {
    const zhText = zh as Readonly<Record<string, string>>
    const enText = en as Readonly<Record<string, string>>
    const values = Object.values(KEY)
    expect(new Set(values).size, 'KEY 取值重复').toBe(values.length)
    for (const key of values) {
      expect(Object.hasOwn(zh, key), `zh 缺 key: ${key}`).toBe(true)
      expect(Object.hasOwn(en, key), `en 缺 key: ${key}`).toBe(true)
      expect(zhText[key].trim().length, `zh 空值: ${key}`).toBeGreaterThan(0)
      expect(enText[key].trim().length, `en 空值: ${key}`).toBeGreaterThan(0)
      expect(zhText[key], `zh 回显键名: ${key}`).not.toBe(key)
      expect(enText[key], `en 回显键名: ${key}`).not.toBe(key)
    }
  })

  it('已安装软件表格键齐备：列头、行操作与加载/空/错误/只读四态，块级恢复默认复用共享复位文案', () => {
    const zhText = zh as Readonly<Record<string, string>>
    const enText = en as Readonly<Record<string, string>>
    for (const key of [...COPY_DIRECTORY_KEYS, ...EDITOR_PREFERENCES_KEYS]) {
      expect(zhText[key].trim().length, `zh 空值: ${key}`).toBeGreaterThan(0)
      expect(enText[key].trim().length, `en 空值: ${key}`).toBeGreaterThan(0)
    }
    const statusKeys = [
      KEY.editorPreferencesLoading,
      KEY.editorPreferencesEmpty,
      KEY.editorPreferencesError,
      KEY.editorPreferencesReadOnly,
    ]
    expect(new Set(statusKeys).size, '四态文案键重复').toBe(4)
    for (const key of statusKeys) {
      expect(zhText[key], `zh ${key}`).not.toMatch(/\{\w+\}/)
      expect(enText[key], `en ${key}`).not.toMatch(/\{\w+\}/)
    }
    const withPlaceholder = EDITOR_PREFERENCES_KEYS.filter((key) => /\{\w+\}/.test(zhText[key]))
    expect(withPlaceholder).toEqual([KEY.editorPreferencesShowApp])
    expect(fmt(zhText[KEY.editorPreferencesShowApp], { app: 'VS Code' })).toBe('显示 VS Code')
    expect(fmt(enText[KEY.editorPreferencesShowApp], { app: 'VS Code' })).toBe('Show VS Code')
    expect(zhText[KEY.settingsResetDefault]).toBe('恢复默认')
    expect(enText[KEY.settingsResetDefault]).toBe('Restore default')
  })

  it('工作区行菜单 4 键（zh 真源引用；en 同键集非空；仅 open.workspaceIn 带 {name}，全文无 {path}）', () => {
    expect(new Set(WORKSPACE_MENU_KEYS).size).toBe(WORKSPACE_MENU_KEYS.length)
    expect(WORKSPACE_MENU_KEYS).toHaveLength(4)
    for (const key of WORKSPACE_MENU_KEYS) {
      expect(typeof zh[key], `zh 缺 key: ${key}`).toBe('string')
      expect(zh[key].length, `zh 空值: ${key}`).toBeGreaterThan(0)
      expect(typeof en[key], `en 缺 key: ${key}`).toBe('string')
      expect(en[key].length, `en 空值: ${key}`).toBeGreaterThan(0)
      expect(zh[key], `zh ${key} 含 {path}`).not.toContain('{path}')
      expect(en[key], `en ${key} 含 {path}`).not.toContain('{path}')
    }
    const interpolated = WORKSPACE_MENU_KEYS.filter((key) => /\{\w+\}/.test(zh[key]))
    expect(interpolated).toEqual(['open.workspaceIn'])
  })

  it('L5b: open.workspaceIn 走 fmt 插值（zh 真源），open.workspaceError 为静态串', () => {
    expect(fmt(zh['open.workspaceIn'], { name: 'X' })).toBe('在 X 中打开')
    expect(fmt(en['open.workspaceIn'], { name: 'X' })).toBe('Open in X')
    expect(zh['open.workspaceError']).not.toMatch(/\{\w+\}/)
    expect(en['open.workspaceError']).not.toMatch(/\{\w+\}/)
  })

  it('L1f: app.* 共 35 项——本包追加 `app.qoder`，zh/en 成对且品牌名不翻译（需求 2.1）', () => {
    const keys = Object.values(APP_LABEL_KEY).slice()
    expect(keys).toHaveLength(35)
    expect(keys.filter((key) => key === 'app.qoder')).toHaveLength(1)
    for (const key of Object.keys(LOCAL_APP_NAMES)) {
      expect(zh[key as OpenInEditorKey], `zh 缺 key: ${key}`).toBe(LOCAL_APP_NAMES[key])
      expect(en[key as OpenInEditorKey], `en 缺 key: ${key}`).toBe(LOCAL_APP_NAMES[key])
    }
    expect(zh['app.qoder']).toBe('Qoder')
    expect(en['app.qoder']).toBe('Qoder')
  })

  it('L1g: 语言切换后 Qoder 行文案即时更新——两张 locale 表都命中同一键，永不回落键原文（需求 2.4）', () => {
    const key = appLabelKeyOf('qoder')
    expect(key).toBe('app.qoder')
    const labelOf = (table: Readonly<Record<string, string>>): string => (table[key as string] ?? key) as string
    expect(labelOf(zh)).toBe('Qoder')
    expect(labelOf(en)).toBe('Qoder')
    expect([zh, en, zh].map(labelOf)).toEqual(['Qoder', 'Qoder', 'Qoder'])
  })

  it('L1h: 失败与 SSH 提示复用既有错误键，不新增 error.* 键（需求 3.3 / 3.4）', () => {
    const errorKeys = Object.keys(zh).filter((key) => key.startsWith('error.'))
    expect(errorKeys).toHaveLength(9)
    for (const key of ['error.launch-failed', 'error.command-not-found', 'error.spawn-failed']) {
      expect(errorKeys, `缺既有错误键: ${key}`).toContain(key)
    }
    expect(
      errorKeys.some((key) => /ssh|qoder/i.test(key)),
      '不应新增 SSH / Qoder 专属错误键',
    ).toBe(false)
    for (const key of ['open.error', 'open.workspaceError'] as const) {
      expect(zh[key].length, `zh 空值: ${key}`).toBeGreaterThan(0)
      expect(en[key].length, `en 空值: ${key}`).toBeGreaterThan(0)
    }
  })
})
