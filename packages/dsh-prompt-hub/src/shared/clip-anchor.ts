/**
 * dsh-prompt-hub — 锚点方向取值全集与守卫（共用面常量，零 IO）。
 *
 * @module dsh-prompt-hub/shared/clip-anchor
 */
import type { ClipAnchorDirection } from './types/clip-anchor.ts'

/** 锚点方向的取值全集：顺序即设置卡下拉项的渲染顺序。 */
export const CLIP_ANCHOR_DIRECTIONS = ['up', 'down', 'left', 'right'] as const

/** 判断未知取值是否为四向锚点方向之一。 */
export function isClipAnchorDirection(value: unknown): value is ClipAnchorDirection {
  return CLIP_ANCHOR_DIRECTIONS.some((direction) => direction === value)
}
