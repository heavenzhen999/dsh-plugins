// @vitest-environment jsdom
/** `host-field-classes` 单测（A-09）：自绘三形态的字段类来源 = 运行期借用宿主字段类。 */
import { afterEach, describe, expect, it } from 'vitest'
import { borrowFieldClasses } from '../../../../src/client/components/settings/host-field-classes.ts'

const HOST = {
  field: 'xxx_field',
  label: 'xxx_label',
  labelGroup: 'xxx_labelGroup',
  input: 'xxx_input',
  hint: 'xxx_hint',
  invalid: 'xxx_invalid',
} as const

const HOST_SHEET = `
.${HOST.field} { display: flex; flex-direction: column; gap: 6px; padding: 12px 0; }
.${HOST.field} + .${HOST.field} { border-top: 0.5px solid currentColor; }
.${HOST.labelGroup} > .${HOST.label} { flex: 0 1 auto; }
.${HOST.label} { font-size: 13px; }
.${HOST.input} { height: 34px; }
.${HOST.hint} { font-size: 12px; }
.${HOST.invalid} { color: currentColor; }
`

const injected: HTMLStyleElement[] = []

/** 注入一张样式表（每个用例自建，避免共享文档的样式串场）。 */
function inject(css: string): void {
  const style = document.createElement('style')
  style.textContent = css
  document.head.append(style)
  injected.push(style)
}

afterEach(() => {
  for (const style of injected.splice(0)) style.remove()
})

describe('host-field-classes · 借到', () => {
  it('按后缀认齐宿主六角色（只认后缀不认 hash）', () => {
    inject(HOST_SHEET)

    expect(borrowFieldClasses()).toEqual({
      field: 'xxx_field',
      label: 'xxx_label',
      input: 'xxx_input',
      hint: 'xxx_hint',
      invalid: 'xxx_invalid',
    })
  })

  it('宿主 Web 应用的真实排布（local 在前、hash 与行号在后）也认', () => {
    // 宿主 Vite 构建实测：`_field_181ew_3` / `_label_181ew_20` / `_input_181ew_115`
    // 行号等于 `fields.module.css` 的源码行号，同一模块各条规则行号不同、hash 相同。
    inject(`
._field_181ew_3 { display: flex; }
._labelGroup_181ew_29 > ._label_181ew_20 { flex: 0 1 auto; }
._label_181ew_20 { font-size: 13px; }
._input_181ew_115 { height: 34px; }
._hint_181ew_148 { font-size: 12px; }
._invalid_181ew_141 { color: currentColor; }
`)

    expect(borrowFieldClasses()).toEqual({
      field: '_field_181ew_3',
      label: '_label_181ew_20',
      input: '_input_181ew_115',
      hint: '_hint_181ew_148',
      invalid: '_invalid_181ew_141',
    })
  })

  it('分组规则（`@media`）里的声明也认：递归走子规则表', () => {
    inject(`@media (min-width: 1px) { ${HOST_SHEET} }`)

    expect(borrowFieldClasses().field).toBe('xxx_field')
  })
})

describe('host-field-classes · 借不到 → 调用方回退包内兜底', () => {
  it('页面没有样式表 → 空对象', () => {
    expect(borrowFieldClasses()).toEqual({})
  })

  it('别的插件的字段类不成组（缺 `_labelGroup`）→ 不借，防把别人的字段样式贴到宿主字段位', () => {
    inject(`.abc_field{display:flex}.abc_label{font-size:13px}.abc_input{height:34px}`)

    expect(borrowFieldClasses()).toEqual({})
  })

  it('宿主某角色改名（六角色缺一）→ 整组不借，不给「部分借用」留出口', () => {
    inject(HOST_SHEET.replace(`.${HOST.hint} { font-size: 12px; }`, '.xxx_helpText { font-size: 12px; }'))

    expect(borrowFieldClasses()).toEqual({})
  })

  it('某张样式表读不到规则（跨源 SecurityError）→ 跳过该表，不把读不到当成结论', () => {
    inject(HOST_SHEET)
    const blocked = {
      get cssRules(): never {
        throw new Error('SecurityError: cross-origin stylesheet')
      },
    } as unknown as CSSStyleSheet
    const doc = { styleSheets: [blocked, ...document.styleSheets] } as unknown as Document

    expect(borrowFieldClasses(doc).field).toBe('xxx_field')
  })

  it('全部样式表都读不到规则 → 空对象（兜底路径）', () => {
    const blocked = {
      get cssRules(): never {
        throw new Error('SecurityError: cross-origin stylesheet')
      },
    } as unknown as CSSStyleSheet
    const doc = { styleSheets: [blocked] } as unknown as Document

    expect(borrowFieldClasses(doc)).toEqual({})
  })
})
