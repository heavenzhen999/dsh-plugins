/**
 * dsh-open-in-editor — 名册图标的**兜底线稿表**（图像取不到时的回落图形；不含任何资源引用）。
 *
 * @module dsh-open-in-editor/client/components/menu/icon-paths
 */

import { EDITOR_ORDER } from '../../../shared/editor-catalog.ts'

/** 单条兜底线稿的绘制规格。 */
export interface IconShape {
  /** 绘制路径序列，每条一项 `d`（16 坐标系内作画，不描边框）。 */
  readonly d: readonly string[]
  readonly mode: 'stroke' | 'fill'
}

/** 圆角应用窗外框（JetBrains 家族共用的底面，`2.5..13.5`）。 */
const APP_BOX = 'M2.5 4.5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2Z'

/** 直角终端窗外框（终端家族的底面，`2.5..13.5` × `4.25..12.25`）。 */
const TERMINAL_BOX = 'M2.5 4.25h11v8h-11Z'

const SHAPES: Readonly<Record<string, IconShape>> = Object.freeze({
  finder: {
    mode: 'stroke',
    d: [
      'M2.75 3.25h10.5a1 1 0 0 1 1 1v7.5a1 1 0 0 1-1 1H2.75a1 1 0 0 1-1-1v-7.5a1 1 0 0 1 1-1Z',
      'M5.25 6.25h1.5M9.25 6.25h1.5',
      'M5.25 9.5c.9.8 1.8 1.2 2.75 1.2s1.85-.4 2.75-1.2',
    ],
  },
  explorer: {
    mode: 'stroke',
    d: [
      'M1.75 4.75h4.5l1.5 1.75h6.5a.75.75 0 0 1 .75.75v4.75a.75.75 0 0 1-.75.75h-12.5a.75.75 0 0 1-.75-.75V5.5a.75.75 0 0 1 .75-.75Z',
    ],
  },
  filemanager: {
    mode: 'stroke',
    d: ['M2.5 4.75h1.5M5.5 4.75h8M2.5 8h1.5M5.5 8h8M2.5 11.25h1.5M5.5 11.25h8'],
  },
  cursor: {
    mode: 'fill',
    d: ['M4.5 2.5 12 9.2l-3.2.35 1.9 3.1-1.6.9-1.85-3.05-2.3 2.2Z'],
  },
  vscode: {
    mode: 'stroke',
    d: ['M6.25 3.5 2 8l4.25 4.5', 'M9.75 3.5 14 8l-4.25 4.5'],
  },
  vscodeinsiders: {
    mode: 'stroke',
    d: ['M6.5 4 2.75 8l3.75 4', 'M9.5 4 13.25 8l-3.75 4', 'M11.75 2.5 13.5 4l-1.75 1.5'],
  },
  windsurf: {
    mode: 'stroke',
    d: ['M2.5 11.5h11', 'M8 2.5v9', 'M8 2.5c2.5 1.5 4 4 4.25 6.5'],
  },
  zed: {
    mode: 'stroke',
    d: ['M3.5 3.75h9L3.5 12.25h9'],
  },
  sublimetext: {
    mode: 'stroke',
    d: ['M3 5.25 13 2.75', 'M3 8.25 13 5.75', 'M3 11.25 13 8.75'],
  },
  xcode: {
    mode: 'stroke',
    d: ['M2.75 12.75 9.5 6', 'M8 4.5 11.5 8', 'M10.75 2.75 13.25 5.25'],
  },
  androidstudio: {
    mode: 'stroke',
    d: [
      'M3.5 6.5h9v4a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1Z',
      'M5.25 6.5 4 4.25',
      'M10.75 6.5 12 4.25',
      'M6.25 9h.01M9.75 9h.01',
    ],
  },
  intellij: {
    mode: 'stroke',
    d: [APP_BOX, 'M5.75 5.75v4.5', 'M8.25 5.75h1.75M8.25 10.25h1.75'],
  },
  pycharm: {
    mode: 'stroke',
    d: [APP_BOX, 'M5.75 10.25V5.75h1.9a1.4 1.4 0 0 1 0 2.8h-1.9'],
  },
  webstorm: {
    mode: 'stroke',
    d: [APP_BOX, 'M5.5 5.75 6.6 10.25 8 7.4 9.4 10.25 10.5 5.75'],
  },
  phpstorm: {
    mode: 'stroke',
    d: [APP_BOX, 'M5.5 5.75v4.5M5.5 8h2a1.2 1.2 0 0 0 0-2.25M9 5.75v4.5M9 8h1.75'],
  },
  goland: {
    mode: 'stroke',
    d: [APP_BOX, 'M10.1 6.6H7.6v3.4h2.5V8.4'],
  },
  rider: {
    mode: 'stroke',
    d: [APP_BOX, 'M5.75 10.25V5.75h1.9a1.4 1.4 0 0 1 0 2.8h-1.9M7.9 8.55 9.9 10.25'],
  },
  rustrover: {
    mode: 'stroke',
    d: ['M8 3.25a4.75 4.75 0 1 1 0 9.5 4.75 4.75 0 0 1 0-9.5Z', 'M8 5.75v4.5M5.75 8h4.5'],
  },
  fork: {
    mode: 'stroke',
    d: ['M5 3.5v9', 'M11 3.5v3.5a2 2 0 0 1-2 2H7a2 2 0 0 0-2 2v2', 'M5 2.75v.01M5 12.75v.01M11 3v.01'],
  },
  sourcetree: {
    mode: 'stroke',
    d: ['M4.5 3.5v9', 'M11.5 3.5v4.25a2 2 0 0 1-2 2H8a2 2 0 0 0-2 2v1', 'M4.5 2.75v.01M4.5 12.75v.01'],
  },
  github: {
    mode: 'stroke',
    d: ['M8 2.75a5.25 5.25 0 1 1 0 10.5 5.25 5.25 0 0 1 0-10.5Z', 'M5.75 4.5 5 6.5', 'M10.25 4.5 11 6.5'],
  },
  tower: {
    mode: 'stroke',
    d: ['M4.75 13.25h6.5', 'M5.5 13.25V6.75L8 3.25l2.5 3.5v6.5', 'M6.75 9.75h2.5'],
  },
  gitkraken: {
    mode: 'stroke',
    d: [
      'M8 2.75a3.75 3.75 0 0 1 3.75 3.75v6.5',
      'M8 2.75a3.75 3.75 0 0 0-3.75 3.75v6.5',
      'M4.25 9.25c1.25 1 2.5 1.5 3.75 1.5s2.5-.5 3.75-1.5',
    ],
  },
  smartgit: {
    mode: 'stroke',
    d: ['M8 2.75 13.25 8 8 13.25 2.75 8Z', 'M5.5 8h5'],
  },
  sublimemerge: {
    mode: 'fill',
    d: ['M4.25 3.25 8.25 8l-4 4.75Z', 'M11.75 3.25 7.75 8l4 4.75Z'],
  },
  ghostty: {
    mode: 'stroke',
    d: [
      'M3.5 12.75V7.25a4.5 4.5 0 0 1 9 0v5.5l-1.5-1.25-1.5 1.25-1.5-1.25-1.5 1.25-1.5-1.25Z',
      'M6.25 6.75h.01M9.75 6.75h.01',
    ],
  },
  warp: {
    mode: 'stroke',
    d: ['M2.75 10.5 6.5 6.75l2.25 2.25 4.5-4.5', 'M10.5 4.5h2.75v2.75'],
  },
  iterm: {
    mode: 'stroke',
    d: [
      'M2.75 3.25h10.5a1 1 0 0 1 1 1v7.5a1 1 0 0 1-1 1H2.75a1 1 0 0 1-1-1v-7.5a1 1 0 0 1 1-1Z',
      'M4.75 6.25 6.25 7.75 4.75 9.25',
      'M8.5 9.5h3',
      'M12 4.5h.01',
    ],
  },
  kitty: {
    mode: 'stroke',
    d: ['M2.5 12.75V6.25l2.5 2h6l2.5-2v6.5a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1Z', 'M6 9.75h.01M10 9.75h.01'],
  },
  terminal: {
    mode: 'stroke',
    d: [TERMINAL_BOX, 'M5 6.5 7 8.25 5 10', 'M8.5 10h2.5'],
  },
  windowsterminal: {
    mode: 'stroke',
    d: [TERMINAL_BOX, 'M10 3h3.5v3.5H10Z', 'M4.75 8.25h2.5'],
  },
  gitbash: {
    mode: 'stroke',
    d: [TERMINAL_BOX, 'M5.5 6.25v4', 'M5.5 8.25h3a1.5 1.5 0 0 0 1.5-1.5V6'],
  },
  gnometerminal: {
    mode: 'stroke',
    d: [TERMINAL_BOX, 'M5 8.25h.01M8 8.25h.01M11 8.25h.01'],
  },
  konsole: {
    mode: 'stroke',
    d: [TERMINAL_BOX, 'M4.75 6.5h2.5v3h-2.5Z'],
  },
  qoder: {
    mode: 'stroke',
    d: ['M8 2.75a5.25 5.25 0 1 1 0 10.5 5.25 5.25 0 0 1 0-10.5Z', 'M9.5 9.5 12 12.5'],
  },
})

/** 名册全量兜底线稿表（冻结）：键序 ≡ {@link EDITOR_ORDER}，缺项即缺项（不静默补兜底，由单测点名）。 */
const ICON_TABLE: Record<string, IconShape> = Object.create(null)
for (const id of EDITOR_ORDER) {
  const shape = SHAPES[id]
  if (shape !== undefined) ICON_TABLE[id] = shape
}

/** 编辑器 id 到图标的只读映射，表体冻结。 */
export const EDITOR_ICONS: Readonly<Record<string, IconShape>> = Object.freeze(ICON_TABLE)

/** 未知 id 的兜底线稿：16 坐标系矩形 + 提示符，与名册任一线稿不同形——「取不到图像、也没有该 id 的线稿」时，界面上能看出是兜底，而不是某个编辑器的图标。 */
export const FALLBACK_ICON: IconShape = Object.freeze({
  mode: 'stroke',
  d: [
    'M1.75 2.75h12.5a1 1 0 0 1 1 1v8.5a1 1 0 0 1-1 1H1.75a1 1 0 0 1-1-1v-8.5a1 1 0 0 1 1-1Z',
    'M4.75 6.25l1.75 1.75-1.75 1.75',
    'M8.25 9.75h3',
  ],
})

/** id → 兜底线稿；名册外（含原型链名）→ {@link FALLBACK_ICON}，永不返回 `undefined`。 */
export function iconOf(id: string): IconShape {
  return EDITOR_ICONS[id] ?? FALLBACK_ICON
}
