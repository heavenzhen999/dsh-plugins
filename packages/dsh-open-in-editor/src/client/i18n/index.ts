/**
 * dsh-open-in-editor — client locale 字典（**只含本包自定义层**）。
 *
 * @module dsh-open-in-editor/client/i18n
 */
import { SHELL_KEY, SHELL_TEXT_EN, SHELL_TEXT_ZH } from '@heavenzhen999/dsh-plugin-shared/client'

import { ENTRY_ID } from '../../shared/config.ts'

/** 本包的 locale 命名空间，即宿主字典注册键。 */
export const NS = ENTRY_ID

/** 本包自定义层的键（`OpenInEditorKey` 真源；值即平台 locale 键）。 */
export const KEY = {
  /** 卡标题（覆盖通用层兜底值）。 */
  title: 'settings.title',
  /** 卡描述（覆盖通用层兜底值）。 */
  description: 'settings.description',
  showMenuItemsLabel: 'settings.showMenuItems.label',
  showMenuItemsDescription: 'settings.showMenuItems.description',
  showWorkspaceMenuLabel: 'settings.showWorkspaceMenu.label',
  showWorkspaceMenuDescription: 'settings.showWorkspaceMenu.description',
  /** 共享字段行的复位按钮文案（每项常驻，取值等于默认值时禁用）。 */
  settingsResetDefault: 'settingsResetDefault',
  /** 共享字段行的非法值提示（草稿取值不合法时随字段行显示）。 */
  settingsInvalidValue: 'settingsInvalidValue',
  copyPathFailed: 'copyPath.failed',
  menuItemCopyPath: 'menu.item.copyPath',
  errorLoopbackDenied: 'error.loopback-denied',
  errorBodyInvalid: 'error.body-invalid',
  errorMissingFields: 'error.missing-fields',
  errorDirMissing: 'error.dir-missing',
  errorEntryNotFound: 'error.entry-not-found',
  errorCommandNotFound: 'error.command-not-found',
  errorSpawnFailed: 'error.spawn-failed',
  errorLaunchFailed: 'error.launch-failed',
  errorUnknown: 'error.unknown',
  menuToggle: 'menu.toggle',
  openTitle: 'open.title',
  openError: 'open.error',
  openWorkspaceDefault: 'open.workspaceDefault',
  openWorkspaceIn: 'open.workspaceIn',
  openWorkspaceError: 'open.workspaceError',
  appFinder: 'app.finder',
  appExplorer: 'app.explorer',
  appFilemanager: 'app.filemanager',
  appCursor: 'app.cursor',
  appVscode: 'app.vscode',
  appVscodeinsiders: 'app.vscodeinsiders',
  appWindsurf: 'app.windsurf',
  appZed: 'app.zed',
  appSublimetext: 'app.sublimetext',
  appXcode: 'app.xcode',
  appAndroidstudio: 'app.androidstudio',
  appIntellij: 'app.intellij',
  appPycharm: 'app.pycharm',
  appWebstorm: 'app.webstorm',
  appPhpstorm: 'app.phpstorm',
  appGoland: 'app.goland',
  appRider: 'app.rider',
  appRustrover: 'app.rustrover',
  appFork: 'app.fork',
  appSourcetree: 'app.sourcetree',
  appGithub: 'app.github',
  appTower: 'app.tower',
  appGitkraken: 'app.gitkraken',
  appSmartgit: 'app.smartgit',
  appSublimemerge: 'app.sublimemerge',
  appGhostty: 'app.ghostty',
  appWarp: 'app.warp',
  appIterm: 'app.iterm',
  appKitty: 'app.kitty',
  appTerminal: 'app.terminal',
  appWindowsterminal: 'app.windowsterminal',
  appGitbash: 'app.gitbash',
  appGnometerminal: 'app.gnometerminal',
  appKonsole: 'app.konsole',
  /** 本包追加项（非官方 34 项）：Qoder 行显示名。 */
  appQoder: 'app.qoder',
} as const

/** 本包自定义层的键联合（`KEY` 的**取值**，不是 `keyof KEY` 的属性名）。 */
export type OpenInEditorKey = (typeof KEY)[keyof typeof KEY]

/**
 * app 文案中 zh/en **同形**的产品名：官方 34 项中的 30 项逐字取自官方 PRODUCT_NAMES，末项 `app.qoder` 为本包追加（品牌名不翻译，
 * zh/en 同为 `Qoder`），故只在此写一份、zh/en 两表共用；`app.terminal` 等 zh/en 不同形的显示名分别写在两张表内。
 */
const APP_PRODUCT_NAMES = {
  [KEY.appCursor]: 'Cursor',
  [KEY.appVscode]: 'VS Code',
  [KEY.appVscodeinsiders]: 'VS Code Insiders',
  [KEY.appWindsurf]: 'Windsurf',
  [KEY.appZed]: 'Zed',
  [KEY.appSublimetext]: 'Sublime Text',
  [KEY.appXcode]: 'Xcode',
  [KEY.appAndroidstudio]: 'Android Studio',
  [KEY.appIntellij]: 'IntelliJ IDEA',
  [KEY.appPycharm]: 'PyCharm',
  [KEY.appWebstorm]: 'WebStorm',
  [KEY.appPhpstorm]: 'PhpStorm',
  [KEY.appGoland]: 'GoLand',
  [KEY.appRider]: 'Rider',
  [KEY.appRustrover]: 'RustRover',
  [KEY.appFork]: 'Fork',
  [KEY.appSourcetree]: 'Sourcetree',
  [KEY.appGithub]: 'GitHub Desktop',
  [KEY.appTower]: 'Tower',
  [KEY.appGitkraken]: 'GitKraken',
  [KEY.appSmartgit]: 'SmartGit',
  [KEY.appSublimemerge]: 'Sublime Merge',
  [KEY.appGhostty]: 'Ghostty',
  [KEY.appWarp]: 'Warp',
  [KEY.appIterm]: 'iTerm2',
  [KEY.appKitty]: 'kitty',
  [KEY.appWindowsterminal]: 'Windows Terminal',
  [KEY.appGitbash]: 'Git Bash',
  [KEY.appGnometerminal]: 'GNOME Terminal',
  [KEY.appKonsole]: 'Konsole',
  [KEY.appQoder]: 'Qoder',
} as const

/** zh 字典（自定义层；键集基准）。 */
export const zh = {
  [KEY.title]: '在编辑器中打开',
  [KEY.showMenuItemsLabel]: '会话菜单打开方式',
  [KEY.showMenuItemsDescription]:
    '在会话头「更多」菜单与会话行菜单提供本包的「打开方式」子菜单（已装编辑器与「复制目录」）；关闭后这两个菜单里不显示本包的入口。本开关与「工作区菜单打开行」彼此独立，任一开关的改动不影响另一个菜单。',
  [KEY.showWorkspaceMenuLabel]: '工作区菜单打开行',
  [KEY.showWorkspaceMenuDescription]:
    '在工作区行的「…」菜单显示本包的打开菜单（全部已装应用行与「复制目录」行）；关闭后整块不显示。',
  [KEY.settingsResetDefault]: SHELL_TEXT_ZH[SHELL_KEY.resetDefault],
  [KEY.settingsInvalidValue]: SHELL_TEXT_ZH[SHELL_KEY.invalidValue],
  [KEY.copyPathFailed]: '复制失败',
  [KEY.menuItemCopyPath]: '复制目录',
  [KEY.errorLoopbackDenied]: '仅允许本机请求',
  [KEY.errorBodyInvalid]: '请求体无效',
  [KEY.errorMissingFields]: '缺少必要字段',
  [KEY.errorDirMissing]: '工作区目录不存在',
  [KEY.errorEntryNotFound]: '未找到该自定义命令条目',
  [KEY.errorCommandNotFound]: '未找到可执行文件',
  [KEY.errorSpawnFailed]: '启动进程失败',
  [KEY.errorLaunchFailed]: '启动失败',
  [KEY.errorUnknown]: '打开失败',
  [KEY.description]:
    '控制会话「更多」菜单与会话行菜单是否显示本包的打开方式入口，以及工作区行菜单是否显示本包的打开菜单。',
  [KEY.menuToggle]: '打开方式',
  [KEY.openTitle]: '用 {app} 打开',
  [KEY.openError]: '打开失败',
  [KEY.openWorkspaceDefault]: '默认',
  [KEY.openWorkspaceIn]: '在 {name} 中打开',
  [KEY.openWorkspaceError]: '打开失败',
  ...APP_PRODUCT_NAMES,
  [KEY.appFinder]: '访达',
  [KEY.appExplorer]: '文件资源管理器',
  [KEY.appFilemanager]: '文件管理器',
  [KEY.appTerminal]: '终端',
} satisfies Record<OpenInEditorKey, string>

/** en 镜像：键集由 {@link OpenInEditorKey} 锁定（缺键 / 多键都在 typecheck 报错）。 */
export const en = {
  [KEY.title]: 'Open in Editor',
  [KEY.showMenuItemsLabel]: 'Session menu Open with',
  [KEY.showMenuItemsDescription]:
    "Show this plugin's Open with submenu (installed editors and Copy directory) in the session header More menu and the session row menu; when off, these two menus do not show this plugin's entry. This switch and the workspace-row menu switch are independent: changing one never affects the other menu.",
  [KEY.showWorkspaceMenuLabel]: 'Workspace menu open row',
  [KEY.showWorkspaceMenuDescription]:
    'Show this plugin\'s open menu (all installed app rows and the Copy directory row) in the workspace row "…" menu; when off, the whole block is hidden.',
  [KEY.settingsResetDefault]: SHELL_TEXT_EN[SHELL_KEY.resetDefault],
  [KEY.settingsInvalidValue]: SHELL_TEXT_EN[SHELL_KEY.invalidValue],
  [KEY.copyPathFailed]: 'Copy failed',
  [KEY.menuItemCopyPath]: 'Copy directory',
  [KEY.errorLoopbackDenied]: 'Local requests only',
  [KEY.errorBodyInvalid]: 'Invalid request body',
  [KEY.errorMissingFields]: 'Missing required fields',
  [KEY.errorDirMissing]: 'Workspace directory not found',
  [KEY.errorEntryNotFound]: 'Custom command entry not found',
  [KEY.errorCommandNotFound]: 'Executable not found',
  [KEY.errorSpawnFailed]: 'Failed to start the process',
  [KEY.errorLaunchFailed]: 'Launch failed',
  [KEY.errorUnknown]: 'Failed to open',
  [KEY.description]:
    "Control whether the session More menu and session row menu show this plugin's Open with entry, and whether the workspace row menu shows this plugin's open menu.",
  [KEY.menuToggle]: 'Open with',
  [KEY.openTitle]: 'Open with {app}',
  [KEY.openError]: 'Failed to open',
  [KEY.openWorkspaceDefault]: 'Default',
  [KEY.openWorkspaceIn]: 'Open in {name}',
  [KEY.openWorkspaceError]: 'Failed to open',
  ...APP_PRODUCT_NAMES,
  [KEY.appFinder]: 'Finder',
  [KEY.appExplorer]: 'File Explorer',
  [KEY.appFilemanager]: 'Files',
  [KEY.appTerminal]: 'Terminal',
} satisfies Record<OpenInEditorKey, string>

export { fmt } from '@heavenzhen999/dsh-plugin-shared'
