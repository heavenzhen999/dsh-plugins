/**
 * dsh-open-in-editor — 编辑器名册与启动规格的**共用真源**（host / client 两半区共同读取）。
 *
 * @module dsh-open-in-editor/shared/editor-catalog
 */

export const PATH_TOKEN = '{path}'

/** 定位器：**每个平台一条链，链内首命中即赢**。 */
export type Locator =
  | {
      readonly kind: 'app'
      readonly fsNames: readonly string[]
      readonly roots?: readonly string[]
    }
  | { readonly kind: 'xcode' }
  | { readonly kind: 'cli'; readonly name: string }
  | { readonly kind: 'file'; readonly candidates: readonly string[] }
  | { readonly kind: 'scan'; readonly root: string; readonly namePrefix: string; readonly relativeLauncher: string }
  | { readonly kind: 'app-paths'; readonly exe: string }
  | { readonly kind: 'install-record'; readonly displayNamePrefix: string; readonly relativeLauncher?: string }
  | { readonly kind: 'desktop'; readonly desktopId: string }
  | { readonly kind: 'fixed'; readonly bundlePath: string }

/** 图标来源：三平台统一的「去哪儿取图」描述（host 只消费，不定义）。 */
export type IconSource =
  | { readonly kind: 'app-bundle'; readonly path: string }
  | { readonly kind: 'executable'; readonly path: string }
  | { readonly kind: 'desktop'; readonly desktopId: string }

/** 启动形态：恒为 argv。 */
export interface LaunchSpec {
  readonly command: string
  readonly args: readonly string[]
}

/** 名册 id 的编译期值域：从 {@link EDITOR_ORDER} 元组推导，名册增删一项值域自动跟随；线协议 `EditorId` 由此派生。 */
export type EditorId = (typeof EDITOR_ORDER)[number]

/** 名册单项的定位规格（host 侧执行；client 只读 id 与图标来源）。 */
export interface EditorSpec {
  readonly id: EditorId
  readonly args: readonly string[]
  readonly darwin?: readonly Locator[]
  readonly win32?: readonly Locator[]
  readonly linux?: readonly Locator[]
}

/**
 * 名册全量 35 项（冻结顺序）：官方 `dsh-open-in-app` 34 项顺序（`cursor` 在 `vscode` 之前、
 * 含泛化 `terminal`）+ 本包追加的 `qoder`（恒末位）。
 */
export const EDITOR_ORDER = Object.freeze([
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
  'qoder',
] as const)

/** 名册项表本体（数组顺序 = {@link EDITOR_ORDER} 逐项顺序；单测守二者相等）。 */
const EDITOR_SPEC_LIST: readonly EditorSpec[] = [
  {
    id: 'finder',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['Finder.app'], roots: ['/System/Library/CoreServices'] }],
  },
  {
    id: 'explorer',
    args: [PATH_TOKEN],
    win32: [{ kind: 'cli', name: 'explorer' }],
  },
  {
    id: 'filemanager',
    args: [PATH_TOKEN],
    linux: [{ kind: 'cli', name: 'xdg-open' }],
  },
  {
    id: 'cursor',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['Cursor.app'] }],
    win32: [
      { kind: 'app-paths', exe: 'Cursor.exe' },
      { kind: 'file', candidates: ['C:/Program Files/cursor/Cursor.exe'] },
      { kind: 'cli', name: 'cursor' },
    ],
    linux: [
      { kind: 'desktop', desktopId: 'cursor.desktop' },
      { kind: 'cli', name: 'cursor' },
    ],
  },
  {
    id: 'vscode',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['Visual Studio Code.app'] }],
    win32: [
      { kind: 'app-paths', exe: 'code.exe' },
      { kind: 'file', candidates: ['C:/Program Files/Microsoft VS Code/Code.exe'] },
      { kind: 'cli', name: 'code' },
    ],
    linux: [
      { kind: 'desktop', desktopId: 'code.desktop' },
      { kind: 'cli', name: 'code' },
    ],
  },
  {
    id: 'vscodeinsiders',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['Visual Studio Code - Insiders.app'] }],
    win32: [
      { kind: 'app-paths', exe: 'code-insiders.exe' },
      { kind: 'file', candidates: ['C:/Program Files/Microsoft VS Code Insiders/Code - Insiders.exe'] },
      { kind: 'cli', name: 'code-insiders' },
    ],
    linux: [
      { kind: 'desktop', desktopId: 'code-insiders.desktop' },
      { kind: 'cli', name: 'code-insiders' },
    ],
  },
  {
    id: 'windsurf',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['Windsurf.app'] }],
    win32: [
      { kind: 'app-paths', exe: 'Windsurf.exe' },
      { kind: 'file', candidates: ['C:/Program Files/Windsurf/Windsurf.exe'] },
      { kind: 'cli', name: 'windsurf' },
    ],
    linux: [
      { kind: 'desktop', desktopId: 'windsurf.desktop' },
      { kind: 'cli', name: 'windsurf' },
    ],
  },
  {
    id: 'zed',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['Zed.app'] }],
    win32: [
      { kind: 'app-paths', exe: 'zed.exe' },
      { kind: 'file', candidates: ['C:/Program Files/Zed/zed.exe'] },
      { kind: 'cli', name: 'zed' },
    ],
    linux: [
      { kind: 'desktop', desktopId: 'dev.zed.Zed.desktop' },
      { kind: 'cli', name: 'zed' },
    ],
  },
  {
    id: 'sublimetext',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['Sublime Text.app'] }],
    win32: [
      { kind: 'app-paths', exe: 'sublime_text.exe' },
      { kind: 'file', candidates: ['C:/Program Files/Sublime Text/sublime_text.exe'] },
      { kind: 'cli', name: 'sublime_text' },
    ],
    linux: [
      { kind: 'desktop', desktopId: 'sublime_text.desktop' },
      { kind: 'cli', name: 'subl' },
    ],
  },
  {
    id: 'xcode',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'xcode' }],
  },
  {
    id: 'androidstudio',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['Android Studio.app'] }],
    win32: [
      { kind: 'app-paths', exe: 'studio64.exe' },
      { kind: 'install-record', displayNamePrefix: 'Android Studio', relativeLauncher: 'bin/studio64.exe' },
      { kind: 'file', candidates: ['C:/Program Files/Android/Android Studio/bin/studio64.exe'] },
      { kind: 'cli', name: 'studio' },
    ],
    linux: [
      { kind: 'desktop', desktopId: 'android-studio.desktop' },
      { kind: 'cli', name: 'studio.sh' },
    ],
  },
  {
    id: 'intellij',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['IntelliJ IDEA.app'] }],
    win32: [
      { kind: 'app-paths', exe: 'idea64.exe' },
      { kind: 'install-record', displayNamePrefix: 'IntelliJ IDEA', relativeLauncher: 'bin/idea64.exe' },
      {
        kind: 'scan',
        root: 'C:/Program Files/JetBrains',
        namePrefix: 'IntelliJ IDEA',
        relativeLauncher: 'bin/idea64.exe',
      },
      { kind: 'cli', name: 'idea' },
    ],
    linux: [
      { kind: 'desktop', desktopId: 'jetbrains-idea.desktop' },
      { kind: 'scan', root: '/opt', namePrefix: 'idea-', relativeLauncher: 'bin/idea.sh' },
      { kind: 'cli', name: 'idea' },
    ],
  },
  {
    id: 'pycharm',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['PyCharm.app'] }],
    win32: [
      { kind: 'app-paths', exe: 'pycharm64.exe' },
      { kind: 'install-record', displayNamePrefix: 'PyCharm', relativeLauncher: 'bin/pycharm64.exe' },
      {
        kind: 'scan',
        root: 'C:/Program Files/JetBrains',
        namePrefix: 'PyCharm',
        relativeLauncher: 'bin/pycharm64.exe',
      },
      { kind: 'cli', name: 'pycharm' },
    ],
    linux: [
      { kind: 'desktop', desktopId: 'jetbrains-pycharm.desktop' },
      { kind: 'cli', name: 'pycharm' },
    ],
  },
  {
    id: 'webstorm',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['WebStorm.app'] }],
    win32: [
      { kind: 'app-paths', exe: 'webstorm64.exe' },
      { kind: 'install-record', displayNamePrefix: 'WebStorm', relativeLauncher: 'bin/webstorm64.exe' },
      {
        kind: 'scan',
        root: 'C:/Program Files/JetBrains',
        namePrefix: 'WebStorm',
        relativeLauncher: 'bin/webstorm64.exe',
      },
      { kind: 'cli', name: 'webstorm' },
    ],
    linux: [
      { kind: 'desktop', desktopId: 'jetbrains-webstorm.desktop' },
      { kind: 'cli', name: 'webstorm' },
    ],
  },
  {
    id: 'phpstorm',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['PhpStorm.app'] }],
    win32: [
      { kind: 'app-paths', exe: 'phpstorm64.exe' },
      { kind: 'install-record', displayNamePrefix: 'PhpStorm', relativeLauncher: 'bin/phpstorm64.exe' },
      {
        kind: 'scan',
        root: 'C:/Program Files/JetBrains',
        namePrefix: 'PhpStorm',
        relativeLauncher: 'bin/phpstorm64.exe',
      },
      { kind: 'cli', name: 'phpstorm' },
    ],
    linux: [
      { kind: 'desktop', desktopId: 'jetbrains-phpstorm.desktop' },
      { kind: 'cli', name: 'phpstorm' },
    ],
  },
  {
    id: 'goland',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['GoLand.app'] }],
    win32: [
      { kind: 'app-paths', exe: 'goland64.exe' },
      { kind: 'install-record', displayNamePrefix: 'GoLand', relativeLauncher: 'bin/goland64.exe' },
      {
        kind: 'scan',
        root: 'C:/Program Files/JetBrains',
        namePrefix: 'GoLand',
        relativeLauncher: 'bin/goland64.exe',
      },
      { kind: 'cli', name: 'goland' },
    ],
    linux: [
      { kind: 'desktop', desktopId: 'jetbrains-goland.desktop' },
      { kind: 'cli', name: 'goland' },
    ],
  },
  {
    id: 'rider',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['Rider.app'] }],
    win32: [
      { kind: 'app-paths', exe: 'rider64.exe' },
      { kind: 'install-record', displayNamePrefix: 'Rider', relativeLauncher: 'bin/rider64.exe' },
      {
        kind: 'scan',
        root: 'C:/Program Files/JetBrains',
        namePrefix: 'Rider',
        relativeLauncher: 'bin/rider64.exe',
      },
      { kind: 'cli', name: 'rider' },
    ],
    linux: [
      { kind: 'desktop', desktopId: 'jetbrains-rider.desktop' },
      { kind: 'cli', name: 'rider' },
    ],
  },
  {
    id: 'rustrover',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['RustRover.app'] }],
    win32: [
      { kind: 'app-paths', exe: 'rustrover64.exe' },
      { kind: 'install-record', displayNamePrefix: 'RustRover', relativeLauncher: 'bin/rustrover64.exe' },
      {
        kind: 'scan',
        root: 'C:/Program Files/JetBrains',
        namePrefix: 'RustRover',
        relativeLauncher: 'bin/rustrover64.exe',
      },
      { kind: 'cli', name: 'rustrover' },
    ],
    linux: [
      { kind: 'desktop', desktopId: 'jetbrains-rustrover.desktop' },
      { kind: 'cli', name: 'rustrover' },
    ],
  },
  {
    id: 'fork',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['Fork.app'] }],
    win32: [
      { kind: 'app-paths', exe: 'Fork.exe' },
      { kind: 'file', candidates: ['C:/Program Files/Fork/Fork.exe'] },
      { kind: 'cli', name: 'fork' },
    ],
    linux: [
      { kind: 'desktop', desktopId: 'fork.desktop' },
      { kind: 'cli', name: 'fork' },
    ],
  },
  {
    id: 'sourcetree',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['Sourcetree.app'] }],
    win32: [
      { kind: 'app-paths', exe: 'SourceTree.exe' },
      { kind: 'file', candidates: ['C:/Program Files/Atlassian/SourceTree/SourceTree.exe'] },
      { kind: 'cli', name: 'sourcetree' },
    ],
    linux: [
      { kind: 'desktop', desktopId: 'sourcetree.desktop' },
      { kind: 'cli', name: 'sourcetree' },
    ],
  },
  {
    id: 'github',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['GitHub Desktop.app'] }],
    win32: [
      { kind: 'app-paths', exe: 'GitHubDesktop.exe' },
      { kind: 'file', candidates: ['C:/Program Files/GitHub Desktop/GitHubDesktop.exe'] },
      { kind: 'cli', name: 'github' },
    ],
    linux: [
      { kind: 'desktop', desktopId: 'github-desktop.desktop' },
      { kind: 'cli', name: 'github' },
    ],
  },
  {
    id: 'tower',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['Tower.app'] }],
    win32: [
      { kind: 'app-paths', exe: 'Tower.exe' },
      { kind: 'file', candidates: ['C:/Program Files/Tower/Tower.exe'] },
      { kind: 'cli', name: 'tower' },
    ],
    linux: [
      { kind: 'desktop', desktopId: 'tower.desktop' },
      { kind: 'cli', name: 'tower' },
    ],
  },
  {
    id: 'gitkraken',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['GitKraken.app'] }],
    win32: [
      { kind: 'app-paths', exe: 'gitkraken.exe' },
      { kind: 'cli', name: 'gitkraken' },
    ],
    linux: [
      { kind: 'desktop', desktopId: 'gitkraken.desktop' },
      { kind: 'cli', name: 'gitkraken' },
    ],
  },
  {
    id: 'smartgit',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['SmartGit.app'] }],
    win32: [
      { kind: 'app-paths', exe: 'smartgit.exe' },
      { kind: 'file', candidates: ['C:/Program Files/SmartGit/bin/smartgit.exe'] },
      { kind: 'cli', name: 'smartgit' },
    ],
    linux: [
      { kind: 'desktop', desktopId: 'smartgit.desktop' },
      { kind: 'cli', name: 'smartgit' },
    ],
  },
  {
    id: 'sublimemerge',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['Sublime Merge.app'] }],
    win32: [
      { kind: 'app-paths', exe: 'smerge.exe' },
      { kind: 'file', candidates: ['C:/Program Files/Sublime Merge/smerge.exe'] },
      { kind: 'cli', name: 'smerge' },
    ],
    linux: [
      { kind: 'desktop', desktopId: 'sublime_merge.desktop' },
      { kind: 'cli', name: 'smerge' },
    ],
  },
  {
    id: 'ghostty',
    args: [`--working-directory=${PATH_TOKEN}`],
    darwin: [{ kind: 'app', fsNames: ['Ghostty.app'] }],
    linux: [
      { kind: 'desktop', desktopId: 'com.mitchellh.ghostty.desktop' },
      { kind: 'cli', name: 'ghostty' },
    ],
  },
  {
    id: 'warp',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['Warp.app'] }],
    win32: [
      { kind: 'app-paths', exe: 'warp.exe' },
      { kind: 'file', candidates: ['C:/Program Files/Warp/Warp.exe'] },
      { kind: 'cli', name: 'warp' },
    ],
    linux: [
      { kind: 'desktop', desktopId: 'dev.warp.Warp.desktop' },
      { kind: 'cli', name: 'warp' },
    ],
  },
  {
    id: 'iterm',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['iTerm.app'] }],
  },
  {
    id: 'kitty',
    args: ['--directory', PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['kitty.app'] }],
    linux: [{ kind: 'cli', name: 'kitty' }],
  },
  {
    id: 'terminal',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'fixed', bundlePath: '/System/Applications/Utilities/Terminal.app' }],
  },
  {
    id: 'windowsterminal',
    args: ['-d', PATH_TOKEN],
    win32: [{ kind: 'cli', name: 'wt' }],
  },
  {
    id: 'gitbash',
    args: [`--cd=${PATH_TOKEN}`],
    win32: [
      {
        kind: 'file',
        candidates: ['C:/Program Files/Git/git-bash.exe', 'C:/Program Files (x86)/Git/git-bash.exe'],
      },
      { kind: 'cli', name: 'git-bash' },
    ],
  },
  {
    id: 'gnometerminal',
    args: [`--working-directory=${PATH_TOKEN}`],
    linux: [
      { kind: 'desktop', desktopId: 'org.gnome.Terminal.desktop' },
      { kind: 'cli', name: 'gnome-terminal' },
    ],
  },
  {
    id: 'konsole',
    args: ['--workdir', PATH_TOKEN],
    linux: [
      { kind: 'desktop', desktopId: 'org.kde.konsole.desktop' },
      { kind: 'cli', name: 'konsole' },
    ],
  },
  {
    id: 'qoder',
    args: [PATH_TOKEN],
    darwin: [{ kind: 'app', fsNames: ['Qoder IDE.app'] }],
    win32: [
      { kind: 'app-paths', exe: 'Qoder.exe' },
      { kind: 'file', candidates: ['C:/Program Files/Qoder/Qoder.exe'] },
      { kind: 'cli', name: 'qoder' },
    ],
    linux: [
      { kind: 'desktop', desktopId: 'qoder.desktop' },
      { kind: 'cli', name: 'qoder' },
    ],
  },
]

/** 名册全量定位规格（冻结）：键集与顺序**必须**与 {@link EDITOR_ORDER} 逐项相等（单测断言该不变量；host 解析表与探测表都读本表）。 */
const SPEC_TABLE: Record<string, EditorSpec> = Object.create(null)
for (const spec of EDITOR_SPEC_LIST) SPEC_TABLE[spec.id] = Object.freeze(spec)

/** 编辑器名册的只读表：id 到规格，表体冻结。 */
export const EDITOR_SPECS: Readonly<Record<string, EditorSpec>> = Object.freeze(SPEC_TABLE)

/** 名册顺序（冻结数组；{@link EDITOR_ORDER} 的读取入口）。 */
export function editorOrderOf(): readonly string[] {
  return EDITOR_ORDER
}

/** 按 id 取定位规格；名册外的 id → `undefined`（调用方据此判「未知编辑器」）。 */
export function editorSpecOf(id: string): EditorSpec | undefined {
  return EDITOR_SPECS[id]
}
