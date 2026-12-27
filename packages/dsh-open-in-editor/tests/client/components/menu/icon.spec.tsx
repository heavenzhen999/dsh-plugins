// @vitest-environment jsdom
/**
 * `EditorIcon` 契约：内联 data URI 图像优先；缺失或加载失败回落该编辑器的随包线稿或通用兜底。
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { EditorIcon } from '../../../../src/client/components/menu/editor-icon.tsx'
import {
  EDITOR_ICONS,
  FALLBACK_ICON,
  iconOf,
  type IconShape,
} from '../../../../src/client/components/menu/icon-paths.ts'
import { EDITOR_ORDER } from '../../../../src/shared/editor-catalog.ts'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

/** 名册顺序（共用真源；本 spec 不自持 id 副本）。 */
const ROSTER = [...EDITOR_ORDER]

function dataUriOf(id: string): string {
  return `data:image/png;base64,${Buffer.from(`editor-icon:${id}`).toString('base64')}`
}

function expectDrawable(shape: IconShape, who: string): void {
  expect(shape.d.length, `${who} 无可绘制路径`).toBeGreaterThan(0)
  for (const d of shape.d) expect(d.trim(), `${who} 含空路径`).not.toBe('')
  expect(['stroke', 'fill'] as const).toContain(shape.mode)
}

/** 取渲染结果里唯一的 img（jsdom 无布局；按元素类型查，不按 CSS class 定位）。 */
function imgOf(container: HTMLElement): HTMLImageElement {
  const img = container.querySelector('img')
  expect(img, '未渲染出图像节点').not.toBeNull()
  return img as HTMLImageElement
}

function svgOf(container: HTMLElement): SVGSVGElement {
  const svg = container.querySelector('svg')
  expect(svg, '未渲染出兜底线稿 svg').not.toBeNull()
  return svg as SVGSVGElement
}

/** 触发图像加载失败：jsdom 不会真去取图，`error` 事件必须显式发。 */
function failImage(container: HTMLElement): void {
  fireEvent.error(imgOf(container))
}

describe('01 · menu/icon · 兜底线稿数据（口径：不再承担主打图标职责）', () => {
  it('名册 35 项每项都能取到兜底线稿（随包数据，无空图形）', () => {
    expect(ROSTER).toHaveLength(35)
    for (const id of ROSTER) {
      expect(Object.prototype.hasOwnProperty.call(EDITOR_ICONS, id), `缺 ${id} 的线稿数据`).toBe(true)
      expectDrawable(iconOf(id), id)
      expect(iconOf(id), `${id} 落成了兜底图形`).toBe(EDITOR_ICONS[id])
    }
  })

  it('线稿表键集 ≡ 名册（不多不少，不持有名册外条目）', () => {
    expect(Object.keys(EDITOR_ICONS)).toEqual(ROSTER)
  })

  it('terminal 有专属随包线稿，且与通用兜底不同形', () => {
    expect(Object.prototype.hasOwnProperty.call(EDITOR_ICONS, 'terminal')).toBe(true)
    expectDrawable(iconOf('terminal'), 'terminal')
    expect(JSON.stringify(iconOf('terminal'))).not.toBe(JSON.stringify(FALLBACK_ICON))
  })

  it('兜底图形本身可绘制，且与名册任一线稿不同形', () => {
    expectDrawable(FALLBACK_ICON, 'FALLBACK_ICON')
    const serialized = JSON.stringify(FALLBACK_ICON)
    for (const id of ROSTER) expect(JSON.stringify(EDITOR_ICONS[id]), `${id} 与兜底同形`).not.toBe(serialized)
  })

  it('未知名回兜底图形（同一引用，而非 undefined / 空图形）', () => {
    for (const unknown of ['__unknown__', '', 'Cursor', 'Qoder', 'not-an-editor']) {
      expect(iconOf(unknown), `${unknown} 未回兜底`).toBe(FALLBACK_ICON)
    }
  })

  it('原型链上的名字同样回兜底（表体不吃原型成员）', () => {
    for (const inherited of ['constructor', 'toString', 'hasOwnProperty', '__proto__', 'valueOf']) {
      expect(iconOf(inherited), `${inherited} 泄漏成有效图形`).toBe(FALLBACK_ICON)
    }
  })

  it('线稿数据是纯内联随包常量：不引入图片资源、不新增依赖、不外链', () => {
    const serialized = JSON.stringify(EDITOR_ICONS) + JSON.stringify(FALLBACK_ICON)
    for (const forbidden of ['http://', 'https://', 'data:', '.png', '.svg', '.jpg', '<img']) {
      expect(serialized.includes(forbidden), `线稿数据含外部资源引用 ${forbidden}`).toBe(false)
    }
    for (const id of ROSTER) {
      expect(Object.keys(iconOf(id)).sort()).toEqual(['d', 'mode'])
    }
  })
})

describe('12.5 · menu/icon · 内联 data URI 图像优先', () => {
  it('名册每项传入 data URI 时渲染 img，src 即传入值', () => {
    for (const id of ROSTER) {
      const src = dataUriOf(id)
      const { container, unmount } = render(<EditorIcon id={id} size={14} icon={src} />)
      const img = imgOf(container)
      expect(img.getAttribute('src'), `${id} 的 img src 不是传入的 data URI`).toBe(src)
      expect(container.querySelector('svg'), `${id} 未失败就画了线稿`).toBeNull()
      unmount()
    }
  })

  it('渲染只使用传入的 data URI：不调用 fetch', () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    const { container } = render(<EditorIcon id="vscode" size={14} icon={dataUriOf('vscode')} />)
    expect(imgOf(container).getAttribute('src')).toBe(dataUriOf('vscode'))
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('img 属性按调用方给：width / height = size、alt=""、draggable=false，无隐藏样式', () => {
    for (const size of [18, 15, 14]) {
      const { container, unmount } = render(
        <EditorIcon id="qoder" size={size} icon={dataUriOf('qoder')} className="row-icon" />,
      )
      const img = imgOf(container)
      expect(img.getAttribute('width')).toBe(String(size))
      expect(img.getAttribute('height')).toBe(String(size))
      expect(img.getAttribute('alt')).toBe('')
      expect(img.getAttribute('draggable')).toBe('false')
      expect(img.getAttribute('class')).toBe('row-icon')
      expect(img.getAttribute('style')).toBeNull()
      expect(img.style.display).toBe('')
      unmount()
    }
  })

  it('icon 缺失（未传 / null / 空串）直接渲染随包线稿，不渲染 img', () => {
    for (const id of ['vscode', 'qoder', 'terminal', '__unknown__']) {
      for (const icon of [undefined, null, ''] as const) {
        const { container, unmount } = render(<EditorIcon id={id} size={15} icon={icon} />)
        expect(container.querySelector('img'), `${id} 缺失图标仍渲染 img`).toBeNull()
        const svg = svgOf(container)
        expect(svg.getAttribute('viewBox')).toBe('0 0 16 16')
        expect(svg.getAttribute('aria-hidden')).toBe('true')
        expect(svg.querySelectorAll('path').length).toBe(iconOf(id).d.length)
        unmount()
      }
    }
  })
})

describe('12.5 · menu/icon · 加载失败回落线稿', () => {
  it('data URI 加载失败 → 改渲染该 id 的线稿（16 坐标系、aria-hidden、path 逐条对应）', () => {
    for (const id of ROSTER) {
      const { container, unmount } = render(<EditorIcon id={id} size={14} icon={dataUriOf(id)} />)
      failImage(container)
      expect(container.querySelector('img'), `${id} 失败后仍留着 img`).toBeNull()
      const svg = svgOf(container)
      expect(svg.getAttribute('viewBox'), `${id} 坐标系不统一`).toBe('0 0 16 16')
      expect(svg.getAttribute('aria-hidden')).toBe('true')
      expect(svg.querySelectorAll('path').length, `${id} 渲染的 path 数与线稿数据不符`).toBe(iconOf(id).d.length)
      unmount()
    }
  })

  it('未知 id：传入的 data URI 加载失败 → 回兜底图形，仍有可见节点（不是空框、不是隐藏）', () => {
    const { container } = render(<EditorIcon id="__unknown__" size={18} icon={dataUriOf('__unknown__')} />)
    expect(imgOf(container).getAttribute('src')).toBe(dataUriOf('__unknown__'))
    failImage(container)
    const svg = svgOf(container)
    expect(svg.querySelectorAll('path').length).toBe(FALLBACK_ICON.d.length)
    expect(svg.querySelectorAll('path').length).toBeGreaterThan(0)
    for (const path of svg.querySelectorAll('path')) {
      expect(path.getAttribute('d')).toBeTruthy()
    }
    expect(svg.getAttribute('style')).toBeNull()
    expect(svg.style.display).toBe('')
  })

  it('任何状态下都有可见节点：img 与线稿二者其一恒存在，绝无「失败即隐藏」的空白图标位', () => {
    const { container } = render(<EditorIcon id="vscode" size={14} icon={dataUriOf('vscode')} />)
    expect(container.querySelectorAll('img').length + container.querySelectorAll('svg').length).toBe(1)
    failImage(container)
    expect(container.querySelectorAll('img').length + container.querySelectorAll('svg').length).toBe(1)
    fireEvent.error(svgOf(container))
    expect(container.querySelector('svg')).not.toBeNull()
    expect(svgOf(container).style.display).toBe('')
    expect(container.querySelectorAll('img').length + container.querySelectorAll('svg').length).toBe(1)
  })

  it('失败态按实例记忆，图标数据变化即重置（重新回到图像优先）', () => {
    const { container, rerender } = render(<EditorIcon id="qoder" size={14} icon={dataUriOf('qoder')} />)
    failImage(container)
    expect(container.querySelector('svg')).not.toBeNull()

    const nextSrc = dataUriOf('qoder-next')
    rerender(<EditorIcon id="qoder" size={14} icon={nextSrc} />)
    const img = imgOf(container)
    expect(img.getAttribute('src')).toBe(nextSrc)
    expect(container.querySelector('svg'), '图标数据变化后仍停在失败态').toBeNull()
  })

  it('失败态随 id 变化重置（同一图标数据换 id 也重新走图像优先）', () => {
    const src = dataUriOf('shared')
    const { container, rerender } = render(<EditorIcon id="qoder" size={14} icon={src} />)
    failImage(container)
    expect(container.querySelector('svg')).not.toBeNull()

    rerender(<EditorIcon id="vscode" size={14} icon={src} />)
    const img = imgOf(container)
    expect(img.getAttribute('src')).toBe(src)
    expect(container.querySelector('svg'), 'id 变化后仍停在失败态').toBeNull()
  })

  it('线稿的尺寸与类名同样由调用方给（18 / 15 / 14 逐档透传）', () => {
    for (const size of [18, 15, 14]) {
      const { container, unmount } = render(<EditorIcon id="qoder" size={size} className="row-icon" />)
      const svg = svgOf(container)
      expect(svg.getAttribute('width')).toBe(String(size))
      expect(svg.getAttribute('height')).toBe(String(size))
      expect(svg.getAttribute('class')).toBe('row-icon')
      unmount()
    }
  })

  it('描边与填充两种线稿规格各走各的属性（不把 stroke 线稿画成实心块）', () => {
    const strokeShape = ROSTER.map((id) => iconOf(id)).find((shape) => shape.mode === 'stroke')
    const fillShape = ROSTER.map((id) => iconOf(id)).find((shape) => shape.mode === 'fill')
    expect(strokeShape, '名册里没有描边线稿').toBeDefined()
    expect(fillShape, '名册里没有填充线稿').toBeDefined()

    const strokeId = ROSTER.find((id) => iconOf(id) === strokeShape) as string
    const { container: strokeBox, unmount } = render(<EditorIcon id={strokeId} size={14} />)
    const strokeSvg = svgOf(strokeBox)
    expect(strokeSvg.getAttribute('stroke')).toBe('currentColor')
    expect(strokeSvg.getAttribute('fill')).toBe('none')
    unmount()

    const fillId = ROSTER.find((id) => iconOf(id) === fillShape) as string
    const { container: fillBox } = render(<EditorIcon id={fillId} size={14} />)
    const fillSvg = svgOf(fillBox)
    expect(fillSvg.getAttribute('fill')).toBe('currentColor')
    expect(fillSvg.getAttribute('stroke')).toBe('none')
  })
})
