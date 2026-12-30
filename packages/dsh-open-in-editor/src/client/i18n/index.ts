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
  showCopyDirectoryLabel: 'settings.showCopyDirectory.label',
  showCopyDirectoryDescription: 'settings.showCopyDirectory.description',
  /** 已安装软件表格：块标题与说明。 */
  editorPreferencesLabel: 'settings.editorPreferences.label',
  editorPreferencesDescription: 'settings.editorPreferences.description',
  /** 已安装软件表格：列头。 */
  editorPreferencesColumnApp: 'settings.editorPreferences.columnApp',
  editorPreferencesColumnVisible: 'settings.editorPreferences.columnVisible',
  editorPreferencesColumnOrder: 'settings.editorPreferences.columnOrder',
  /** 已安装软件表格：行内显示开关（只此一条带 `{app}` 占位符）与上移/下移按钮。 */
  editorPreferencesShowApp: 'settings.editorPreferences.showApp',
  editorPreferencesMoveUp: 'settings.editorPreferences.moveUp',
  editorPreferencesMoveDown: 'settings.editorPreferences.moveDown',
  /** 已安装软件表格：加载中 / 空 / 探测失败 / 只读四态。 */
  editorPreferencesLoading: 'settings.editorPreferences.loading',
  editorPreferencesEmpty: 'settings.editorPreferences.empty',
  editorPreferencesError: 'settings.editorPreferences.error',
  editorPreferencesReadOnly: 'settings.editorPreferences.readOnly',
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
  [KEY.showMenuItemsLabel]: '会话菜单打开入口',
  [KEY.showMenuItemsDescription]:
    '在会话头「更多」菜单与会话行菜单提供本包的「在应用中打开」子菜单（只列已装编辑器）；关闭后这两个菜单不显示该入口。「复制目录」是独立顶层行，由它自己的开关控制，本开关不影响它或工作区菜单。',
  [KEY.showWorkspaceMenuLabel]: '工作区菜单打开入口',
  [KEY.showWorkspaceMenuDescription]:
    '在工作区行的「…」菜单提供本包的「在应用中打开」子菜单（只列已装编辑器）；关闭后该入口不显示。「复制目录」是独立顶层行，由它自己的开关控制，本开关不影响它或会话菜单。',
  [KEY.showCopyDirectoryLabel]: '复制目录行',
  [KEY.showCopyDirectoryDescription]:
    '在会话行/标题菜单、会话头「更多」菜单与工作区「…」菜单提供顶层「复制目录」行；关闭后这三处都不显示该行，「在应用中打开」入口不受影响。',
  [KEY.editorPreferencesLabel]: '编辑器显示与顺序',
  [KEY.editorPreferencesDescription]:
    '只列出本机已安装的软件；关闭某行的「显示」后该软件从菜单子项隐藏，用上移/下移调整菜单顺序。未写入本表的已安装软件按名册顺序追加并默认显示。',
  [KEY.editorPreferencesColumnApp]: '已安装软件',
  [KEY.editorPreferencesColumnVisible]: '显示',
  [KEY.editorPreferencesColumnOrder]: '顺序',
  [KEY.editorPreferencesShowApp]: '显示 {app}',
  [KEY.editorPreferencesMoveUp]: '上移',
  [KEY.editorPreferencesMoveDown]: '下移',
  [KEY.editorPreferencesLoading]: '正在检测本机已安装软件…',
  [KEY.editorPreferencesEmpty]: '本机未检测到已安装软件。',
  [KEY.editorPreferencesError]: '已安装软件检测失败，请稍后重试。',
  [KEY.editorPreferencesReadOnly]: '当前配置为只读，无法调整编辑器显示与顺序。',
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
    '控制会话「更多」菜单、会话行菜单与工作区「…」菜单的「在应用中打开」入口与「复制目录」行，并在下方表格中调整已安装软件的显示与顺序。',
  [KEY.menuToggle]: '在应用中打开',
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
  [KEY.showMenuItemsLabel]: 'Session menu open entry',
  [KEY.showMenuItemsDescription]:
    "Show this plugin's Open in submenu (installed editors only) in the session header More menu and the session row menu; when off, neither menu shows this entry. Copy directory is a separate top-level row with its own switch: changing this switch never affects it or the workspace menu.",
  [KEY.showWorkspaceMenuLabel]: 'Workspace menu open entry',
  [KEY.showWorkspaceMenuDescription]:
    'Show this plugin\'s Open in submenu (installed editors only) in the workspace row "…" menu; when off, the entry is hidden. Copy directory is a separate top-level row with its own switch: changing this switch never affects it or the session menus.',
  [KEY.showCopyDirectoryLabel]: 'Copy directory row',
  [KEY.showCopyDirectoryDescription]:
    'Show the top-level Copy directory row in the session row/title menu, the session header More menu, and the workspace row "…" menu; when off, none of them shows the row, and the Open in entry is unaffected.',
  [KEY.editorPreferencesLabel]: 'Editor visibility and order',
  [KEY.editorPreferencesDescription]:
    "Lists only the apps installed on this machine; turning a row's Show off hides that app from the menu submenu, and Move up / Move down change the menu order. Installed apps not listed here are appended in catalog order and shown by default.",
  [KEY.editorPreferencesColumnApp]: 'Installed app',
  [KEY.editorPreferencesColumnVisible]: 'Show',
  [KEY.editorPreferencesColumnOrder]: 'Order',
  [KEY.editorPreferencesShowApp]: 'Show {app}',
  [KEY.editorPreferencesMoveUp]: 'Move up',
  [KEY.editorPreferencesMoveDown]: 'Move down',
  [KEY.editorPreferencesLoading]: 'Detecting installed apps…',
  [KEY.editorPreferencesEmpty]: 'No installed apps detected on this machine.',
  [KEY.editorPreferencesError]: 'Failed to detect installed apps; try again later.',
  [KEY.editorPreferencesReadOnly]: 'This configuration is read-only; editor visibility and order cannot be changed.',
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
    'Control the Open in entry and the Copy directory row in the session More menu, session row menu, and workspace "…" menu, and adjust installed-app visibility and order in the table below.',
  [KEY.menuToggle]: 'Open in',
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
