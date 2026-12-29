/**
 * dsh-open-in-editor — 名册图标的**统一渲染组件**（内联 data URI 优先 → 随包线稿兜底）。
 *
 * @module dsh-open-in-editor/client/components/menu/editor-icon
 */

import { useState } from 'react'
import type { JSX } from 'react'
import { iconOf } from './icon-paths.ts'

/** 图标的渲染参数。 */
export interface EditorIconProps {
  /** 名册 id；取内联图像失败或无图标数据时回该 id 的随包线稿，名册外 id 回通用兜底。 */
  readonly id: string
  /** 内联图标数据（PNG/SVG data URI）；缺省、空串或加载失败时回落随包线稿。 */
  readonly icon?: string | null
  /** 边长（像素）：菜单条目 18、主按钮 15、工作区行 14。 */
  readonly size: number
  /** 外层元素（`img` 或线稿 `svg`）的附加类名（由调用方的布局与配色决定，组件不自带样式）。 */
  readonly className?: string
}

/** 统一坐标系：全部线稿按 16×16 作画，缩放交给 `width`/`height`。 */
const VIEW_BOX = '0 0 16 16'

interface IconFailure {
  readonly source: string
  readonly failed: boolean
}

/** 把编辑器 id 与内联图标数据渲染成图标：有 data URI 先渲染图像，缺失或失败回落随包线稿。 */
export function EditorIcon({ id, icon = null, size, className }: EditorIconProps): JSX.Element {
  const source = icon ?? ''
  const failureKey = `${id}\u0000${source}`
  const [failure, setFailure] = useState<IconFailure>({ source: failureKey, failed: false })
  const failed = failure.source === failureKey && failure.failed

  if (source !== '' && !failed) {
    return (
      <img
        src={source}
        width={size}
        height={size}
        draggable={false}
        alt=""
        className={className}
        onError={() => {
          setFailure({ source: failureKey, failed: true })
        }}
      />
    )
  }

  const shape = iconOf(id)
  const stroked = shape.mode === 'stroke'
  return (
    <svg
      width={size}
      height={size}
      viewBox={VIEW_BOX}
      fill={stroked ? 'none' : 'currentColor'}
      stroke={stroked ? 'currentColor' : 'none'}
      strokeWidth={stroked ? 1.5 : undefined}
      strokeLinecap={stroked ? 'round' : undefined}
      strokeLinejoin={stroked ? 'round' : undefined}
      aria-hidden="true"
      className={className}
    >
      {shape.d.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}
