// @vitest-environment jsdom
/** 共享动作行 `ActionRow`· 缝 = 「按钮在行首 + 固定说明在同级右侧 + 结果句行下独立一行，无标题」。 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { act, createElement, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ActionRow, type ActionRowAction, type ActionRowProps, type StatusTier } from '../../../../src/client/index.ts'
import css from '../../../../src/client/components/settings/action-row.module.css'

/** React 的 `act` 要求显式声明测试环境（jsdom 环境默认不置位）。 */
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

const MODULE_RULES = readFileSync(
  resolve(process.cwd(), 'src/client/components/settings/action-row.module.css'),
  'utf8',
).replace(/\/\*[\s\S]*?\*\//g, '')

function declarationsOf(className: string): string {
  const match = new RegExp(`\\.${className}\\s*\\{([^}]*)\\}`).exec(MODULE_RULES)
  if (match === null) throw new Error(`module 里没有 .${className} 规则`)
  return match[1]!
}

function declarationValue(className: string, property: string): string | undefined {
  const match = new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`).exec(declarationsOf(className))
  return match?.[1]?.trim()
}

let clicked = 0

const ACTION: ActionRowAction = {
  label: '测试',
  onClick: () => {
    clicked += 1
  },
}

type InlineActionRowProps = Extract<ActionRowProps, { variant?: 'inline' }>

const PROPS: InlineActionRowProps = {
  title: '连接测试',
  description: '固定说明',
  action: ACTION,
}

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  clicked = 0
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => {
    root.unmount()
  })
  container.remove()
})

function mountRow(props: Partial<InlineActionRowProps> = {}): Element {
  const node: ReactElement = createElement(ActionRow, { ...PROPS, ...props })
  act(() => {
    root.render(node)
  })
  const row = container.querySelector('[data-action-row]')
  if (row === null) throw new Error('未渲染动作行根节点 [data-action-row]')
  return row
}

describe('ActionRow 无标题节点', () => {
  it('即使传入 title 也不渲染标题节点，行内不出现标题文字', () => {
    const row = mountRow({ title: '连接测试' })

    expect(row.querySelector('[data-action-row-title]'), '动作行仍在渲染标题节点').toBeNull()
    expect(row.textContent, '标题文字进入了渲染树').not.toContain('连接测试')
  })
})

describe('ActionRow 按钮在行首且为次级外观', () => {
  it('按钮是行根首个子节点，文案只取动作词、点击交回调用方', () => {
    const row = mountRow()

    const buttons = [...row.querySelectorAll('button')]
    expect(buttons, '动作行里的按钮数').toHaveLength(1)
    const button = buttons[0]
    expect(button, '动作行里没有动作按钮').toBeDefined()
    expect(row.firstElementChild, '按钮不是行根首个子节点').toBe(button)
    expect(button!.className, '按钮不是本组件 module 的按钮项').toBe(css.action)
    expect(button!.textContent, '按钮文案被拼进了标题或状态').toBe('测试')
    expect(button!.textContent).not.toContain('连接测试')
    expect(button!.textContent).not.toContain('固定说明')

    act(() => {
      button!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    expect(clicked, '点击没有交回调用方').toBe(1)
  })

  it('按钮用宿主 Button 的 outline 变体，并补次要色文字（不覆盖宿主描边与透明底）', () => {
    const row = mountRow()
    const button = row.querySelector('button')

    expect(button, '动作行里没有动作按钮').not.toBeNull()
    expect(button!.getAttribute('data-host-button'), '按钮不是宿主 outline 变体').toBe('outline')
    const colorRule = /\.row\s+\.action\s*\{([^}]*)\}/.exec(MODULE_RULES)
    expect(colorRule?.[1], '动作行没给按钮补次要色文字').toContain('color: var(--dsw-alias-label-secondary)')
    expect(declarationsOf('action'), '动作行自己覆写了背景').not.toContain('background')
    expect(declarationsOf('action'), '动作行自己覆写了描边').not.toContain('border')
  })

  it('禁用只改可用性：按钮仍挂同一外观类且不新增禁用态样式', () => {
    const row = mountRow({ action: { ...ACTION, disabled: true } })
    const button = row.querySelector('button')

    expect(button, '动作行里没有动作按钮').not.toBeNull()
    expect(button!.hasAttribute('disabled'), '按钮未进入禁用态').toBe(true)
    expect(button!.className, '禁用改了按钮外观类').toBe(css.action)
    expect(MODULE_RULES, '动作行模块出现了禁用态样式规则').not.toContain(':disabled')
  })
})

describe('ActionRow 固定说明与按钮同行右侧', () => {
  it('固定说明紧跟按钮成为同级右侧兄弟，不再靠 margin-left: auto 把按钮推右', () => {
    const row = mountRow({ description: '固定说明' })

    const button = row.firstElementChild
    const description = row.querySelector('[data-action-row-description]')
    expect(description, '没有固定说明节点').not.toBeNull()
    expect(description!.parentElement, '固定说明不在行根同级').toBe(row)
    expect(description!.previousElementSibling, '固定说明不在按钮右侧').toBe(button)
    expect(description!.textContent).toContain('固定说明')
    expect(declarationsOf('row')).toContain('display: flex')
    expect(declarationsOf('row'), '行根把按钮与说明纵向堆叠了').not.toContain('flex-direction: column')
    expect(declarationValue('action', 'margin-left'), '按钮仍被推到右侧').toBeUndefined()
    expect(declarationValue('description', 'flex')).toBe('1')
  })
})

describe('ActionRow 结果句为行下独立一行', () => {
  it('结果句带状态档时渲染在动作行下方独立节点，状态点只在结果句里', () => {
    const row = mountRow({ description: '固定说明', result: '连接成功', statusTier: 'green' })

    const button = row.querySelector('button')
    const description = row.querySelector('[data-action-row-description]')
    const result = row.querySelector('[data-action-row-result]')
    expect(result, '没有结果句节点').not.toBeNull()
    expect(result!.parentElement, '结果句不在动作行根节点下').toBe(row)
    expect(result!.previousElementSibling, '结果句不在固定说明之后').toBe(description)
    expect(result!.textContent).toContain('连接成功')
    expect(result!.getAttribute('role')).toBe('status')
    expect(result!.querySelector('[data-state]')?.getAttribute('data-state'), '结果句缺状态点').toBe('done')
    expect(button!.querySelector('[role="status"]'), '结果句跑进了按钮').toBeNull()
    expect(description!.textContent, '结果句挤进了固定说明').not.toContain('连接成功')
    expect(declarationValue('result', 'flex-basis'), '结果句未独占下一行').toBe('100%')
    expect(declarationsOf('result')).toContain('display: flex')
  })

  it('没有结果句时不渲染结果节点，固定说明行不受影响', () => {
    const row = mountRow({ description: '固定说明' })

    expect(row.querySelector('[data-action-row-result]')).toBeNull()
    expect(row.querySelector('[data-action-row-description]')?.textContent).toContain('固定说明')
  })

  it('结果句缺省状态档时不渲染状态点', () => {
    const row = mountRow({ result: '同步完成' })
    const result = row.querySelector('[data-action-row-result]')

    expect(result, '没有结果句节点').not.toBeNull()
    expect(result!.querySelector('[data-state]')).toBeNull()
  })
})

describe('ActionRow 默认 inline 形态入口保持', () => {
  it('不传 variant 时根节点仍只有 row 类且不带 split 标记', () => {
    const row = mountRow()

    expect(row.className).toBe(css.row)
    expect(row.hasAttribute('data-action-row-variant')).toBe(false)
  })
})

const SPLIT_PROPS = {
  variant: 'split' as const,
  title: '连接测试',
  description: '已连接：Figma 插件在线。',
  statusTier: 'green' as const,
  action: ACTION,
}

function mountSplit(props: ActionRowProps = SPLIT_PROPS): Element {
  const node: ReactElement = createElement(ActionRow, props)
  act(() => {
    root.render(node)
  })
  const row = container.querySelector('[data-action-row]')
  if (row === null) throw new Error('未渲染 split 动作行根节点 [data-action-row]')
  return row
}

describe('ActionRow split 形态', () => {
  it('同一操作行根内呈现左标题行、带状态点的描述行与右侧唯一动作按钮', () => {
    const row = mountSplit()

    expect(row.getAttribute('data-action-row-variant')).toBe('split')
    expect(row.className).toContain(css.row)
    expect(row.className).toContain(css.split)

    const title = row.querySelector('[data-action-row-title]')
    const description = row.querySelector('[data-action-row-description]')
    const buttons = [...row.querySelectorAll('button')]
    expect(title, 'split 形态缺标题节点').not.toBeNull()
    expect(description, 'split 形态缺描述行节点').not.toBeNull()
    expect(title!.textContent).toBe('连接测试')
    expect(description!.textContent).toContain('已连接：Figma 插件在线。')
    expect(description!.previousElementSibling, '标题行不在描述行上方').toBe(title)
    expect(title!.parentElement, '标题与描述不在同一左列容器').toBe(description!.parentElement)

    expect(buttons, 'split 操作行里的按钮数').toHaveLength(1)
    const button = buttons[0]!
    expect(button.textContent, '按钮文案取调用方给出的动作词').toBe('测试')
    expect(row.lastElementChild, '按钮不在操作行最右侧').toBe(button)
    expect(button.className, '按钮不再是本组件 module 的按钮项').toBe(css.action)
    expect(button.previousElementSibling, '按钮左侧不是标题与描述左列').toBe(title!.parentElement)
    expect(row.contains(title)).toBe(true)
    expect(row.contains(description)).toBe(true)
    expect(row.contains(button)).toBe(true)

    const stateDot = description!.querySelector('[data-state]')
    expect(stateDot?.getAttribute('data-state'), '描述行状态点未按档位映射').toBe('done')
    expect(description!.querySelectorAll('[data-state]'), '描述行出现多个状态点').toHaveLength(1)

    act(() => {
      button.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    })
    expect(clicked, '点击没有交回调用方').toBe(1)
  })

  it('状态点档位沿用既有四档映射', () => {
    const expected: Array<[StatusTier, string]> = [
      ['gray', 'idle'],
      ['green', 'done'],
      ['yellow', 'warning'],
      ['red', 'error'],
    ]
    for (const [tier, state] of expected) {
      const row = mountSplit({ ...SPLIT_PROPS, statusTier: tier })
      const dot = row.querySelector('[data-action-row-description] [data-state]')
      expect(dot?.getAttribute('data-state'), `档位 ${tier} 的状态点不对`).toBe(state)
    }
  })

  it('按钮禁用位由调用方给出，组件不内建状态文案', () => {
    const row = mountSplit({
      ...SPLIT_PROPS,
      description: '测试进行中，上一轮读数已清空。',
      statusTier: 'gray',
      action: { ...ACTION, label: '测试中…', disabled: true },
    })

    const button = row.querySelector('button')!
    expect(button.textContent).toBe('测试中…')
    expect(button.hasAttribute('disabled')).toBe(true)
    expect(row.querySelector('[data-action-row-description]')?.textContent).toBe('测试进行中，上一轮读数已清空。')
    expect(row.querySelector('[data-action-row-result]'), 'split 形态不应渲染独立结果句').toBeNull()
    expect(row.textContent).not.toContain('固定说明')
    expect(row.querySelector('[data-action-row-title]')?.textContent).toBe('连接测试')
  })

  it('split 行使用新布局类，标题与描述在左列、按钮在右列', () => {
    expect(declarationsOf('row')).toContain('display: flex')
    expect(declarationValue('split', 'align-items')).toBe('flex-start')
    expect(declarationsOf('text')).toContain('flex-direction: column')
    expect(declarationValue('text', 'flex')).toBe('1')
    expect(declarationValue('title', 'font-size')).toBe('13px')
    expect(declarationValue('title', 'font-weight')).toBe('500')
    expect(declarationValue('splitDescription', 'display')).toBe('flex')
    expect(declarationValue('splitDescription', 'align-items')).toBe('center')
    expect(declarationsOf('action')).not.toContain('flex-direction')
    expect(declarationValue('split', 'display')).toBeUndefined()
  })
})
