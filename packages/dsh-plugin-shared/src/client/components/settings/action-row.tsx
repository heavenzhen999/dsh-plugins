/**
 * 共享动作行 `ActionRow`：默认 `inline` 为按钮行首、同级右侧说明、行下结果句；`split` 为左标题与带状态点的描述行、右侧唯一动作按钮。
 *
 * @module dsh-plugin-shared/client/components/settings/action-row
 */

import { createElement } from 'react'
import type { JSX } from 'react'
import { Button, StateDot } from '@deepseek-ai/dsh-client-ui-primitives'
import { desc as descText } from '../base/classes.ts'
import { DOT_STATE_OF_TIER, type StatusTier } from './status-tier.ts'
import css from './action-row.module.css'

/** 动作按钮：文案只写动作词，点击只把意图交回调用方（组件不写盘、不改状态）。 */
export interface ActionRowAction {
  label: string
  onClick(): void
  disabled?: boolean
}

/** 动作行的 props：默认 `inline`（旧形态）与 `split`（连接测试形态）的判别联合。 */
export type ActionRowProps =
  | {
      variant?: 'inline'
      /** 兼容既有调用方的旧字段，不进入渲染树。 */
      title?: string
      /** 固定说明：与按钮同一行，位于按钮右侧。 */
      description?: string
      /** 结果句：动作行下方的独立一行，可带状态档。 */
      result?: string
      /** 结果句的状态点档位；缺省不渲染状态点。 */
      statusTier?: StatusTier
      action: ActionRowAction
    }
  | {
      variant: 'split'
      /** 标题行文案，由调用方从字典取词。 */
      title: string
      /** 描述行状态句，由调用方从字典取词。 */
      description: string
      /** 描述行状态点档位，沿用四档映射。 */
      statusTier: StatusTier
      action: ActionRowAction
    }

function descriptionOf(description: string | undefined): JSX.Element | null {
  if (description === undefined || description === '') return null
  return createElement(
    'p',
    { 'data-action-row-description': '', className: `${descText} ${css.description}` },
    createElement('span', null, description),
  )
}

function resultOf(result: string | undefined, statusTier: StatusTier | undefined): JSX.Element | null {
  if (result === undefined || result === '') return null
  return createElement(
    'p',
    { 'data-action-row-result': '', className: `${descText} ${css.result}`, role: 'status' },
    statusTier === undefined
      ? null
      : createElement(StateDot, { state: DOT_STATE_OF_TIER[statusTier], size: 6, className: css.dot }),
    createElement('span', null, result),
  )
}

function actionButton(action: ActionRowAction): JSX.Element {
  return createElement(
    Button,
    {
      variant: 'outline',
      size: 'sm',
      type: 'button',
      className: css.action,
      disabled: action.disabled === true,
      onClick: action.onClick,
    },
    action.label,
  )
}

function inlineRow({ description, result, statusTier, action }: ActionRowProps & { variant?: 'inline' }): JSX.Element {
  return createElement(
    'div',
    { 'data-action-row': '', className: css.row },
    actionButton(action),
    descriptionOf(description),
    resultOf(result, statusTier),
  )
}

function splitRow({
  title,
  description,
  statusTier,
  action,
}: Extract<ActionRowProps, { variant: 'split' }>): JSX.Element {
  return createElement(
    'div',
    { 'data-action-row': '', 'data-action-row-variant': 'split', className: `${css.row} ${css.split}` },
    createElement(
      'div',
      { className: css.text },
      createElement('span', { 'data-action-row-title': '', className: css.title }, title),
      createElement(
        'p',
        { 'data-action-row-description': '', className: `${descText} ${css.splitDescription}` },
        createElement(StateDot, { state: DOT_STATE_OF_TIER[statusTier], size: 6, className: css.dot }),
        createElement('span', null, description),
      ),
    ),
    actionButton(action),
  )
}

/** 一条动作行：默认渲染旧 `inline` 形态，`variant="split"` 渲染左标题与描述行、右侧动作按钮。 */
export function ActionRow(props: ActionRowProps): JSX.Element {
  if (props.variant === 'split') return splitRow(props)
  return inlineRow(props)
}
