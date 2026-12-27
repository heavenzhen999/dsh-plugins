// @vitest-environment jsdom
/**
 * `EditorMenuIcon` / `CopyPathMenuIcon`：内联 data URI 图像优先、缺失或失败回落线稿，默认变体附加宿主对勾图标。
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import { CopyPathMenuIcon } from '../../../../src/client/components/menu/copy-path-menu-icon.tsx'
import { EditorMenuIcon } from '../../../../src/client/components/menu/editor-menu-icon.tsx'
import { iconOf } from '../../../../src/client/components/menu/icon-paths.ts'
import { EDITOR_ORDER } from '../../../../src/shared/editor-catalog.ts'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

const ROSTER = [...EDITOR_ORDER]

function dataUriOf(id: string): string {
  return `data:image/png;base64,${Buffer.from(`editor-menu-icon:${id}`).toString('base64')}`
}

function imgOf(container: HTMLElement): HTMLImageElement {
  const img = container.querySelector('img')
  expect(img).not.toBeNull()
  return img as HTMLImageElement
}

describe('menu/context-menu-icons · 编辑器普通图标', () => {
  it('名册每项传入 data URI 时渲染图像节点，src 即传入值', () => {
    for (const id of ROSTER) {
      const src = dataUriOf(id)
      const { container, unmount } = render(<EditorMenuIcon id={id} variant="regular" icon={src} />)
      expect(imgOf(container).getAttribute('src')).toBe(src)
      expect(container.querySelector('svg')).toBeNull()
      unmount()
    }
  })

  it('不传 variant 时按普通图标渲染，不附加对勾标记', () => {
    const src = dataUriOf('vscode')
    const { container } = render(<EditorMenuIcon id="vscode" icon={src} />)
    expect(imgOf(container).getAttribute('src')).toBe(src)
    expect(container.querySelector('svg')).toBeNull()
  })

  it('icon 缺失时直接回落该编辑器的线稿，不渲染图像也不附加对勾', () => {
    for (const id of ['vscode', 'qoder', 'terminal']) {
      for (const icon of [undefined, null, ''] as const) {
        const { container, unmount } = render(<EditorMenuIcon id={id} variant="regular" icon={icon} />)
        expect(container.querySelector('img'), `${id} 缺失图标仍渲染 img`).toBeNull()
        const svgs = container.querySelectorAll('svg')
        expect(svgs).toHaveLength(1)
        expect(svgs[0]?.getAttribute('viewBox')).toBe('0 0 16 16')
        expect(svgs[0]?.querySelectorAll('path').length).toBe(iconOf(id).d.length)
        unmount()
      }
    }
  })

  it('图像加载失败后回落该编辑器的线稿，仍不附加对勾标记', () => {
    for (const id of ['vscode', 'qoder']) {
      const { container, unmount } = render(<EditorMenuIcon id={id} variant="regular" icon={dataUriOf(id)} />)
      fireEvent.error(imgOf(container))
      expect(container.querySelector('img')).toBeNull()
      const svgs = container.querySelectorAll('svg')
      expect(svgs).toHaveLength(1)
      expect(svgs[0]?.getAttribute('viewBox')).toBe('0 0 16 16')
      expect(svgs[0]?.querySelectorAll('path').length).toBe(iconOf(id).d.length)
      unmount()
    }
  })

  it('渲染只使用传入的 data URI，不发起请求', () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    const src = dataUriOf('vscode')
    const { container, unmount } = render(<EditorMenuIcon id="vscode" icon={src} />)
    expect(container.querySelector('img')?.getAttribute('src')).toBe(src)
    expect(fetchSpy).not.toHaveBeenCalled()
    unmount()

    const fallback = render(<EditorMenuIcon id="vscode" />)
    expect(fallback.container.querySelector('img')).toBeNull()
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})

describe('menu/context-menu-icons · 编辑器默认图标', () => {
  it('默认变体在 data URI 图像之外附加宿主对勾图标', () => {
    for (const id of ROSTER) {
      const src = dataUriOf(id)
      const { container, unmount } = render(<EditorMenuIcon id={id} variant="default" icon={src} />)
      expect(imgOf(container).getAttribute('src')).toBe(src)
      const svgs = container.querySelectorAll('svg')
      expect(svgs).toHaveLength(1)
      expect(svgs[0]?.getAttribute('width')).toBe('8')
      unmount()
    }
  })

  it('默认变体 icon 缺失时回落线稿并保留对勾图标', () => {
    const { container } = render(<EditorMenuIcon id="vscode" variant="default" />)
    expect(container.querySelector('img')).toBeNull()
    const svgs = container.querySelectorAll('svg')
    expect(svgs).toHaveLength(2)
    const widths = [...svgs].map((svg) => svg.getAttribute('width')).sort()
    expect(widths).toEqual(['14', '8'])
    const lineArt = [...svgs].find((svg) => svg.getAttribute('width') === '14')
    expect(lineArt?.querySelectorAll('path').length).toBe(iconOf('vscode').d.length)
  })

  it('默认变体图像加载失败时仍回落线稿并保留对勾图标', () => {
    const { container } = render(<EditorMenuIcon id="vscode" variant="default" icon={dataUriOf('vscode')} />)
    fireEvent.error(imgOf(container))
    expect(container.querySelector('img')).toBeNull()
    const svgs = container.querySelectorAll('svg')
    expect(svgs).toHaveLength(2)
    const widths = [...svgs].map((svg) => svg.getAttribute('width')).sort()
    expect(widths).toEqual(['14', '8'])
  })

  it('默认变体与普通变体是可区分的两种渲染结果', () => {
    const src = dataUriOf('vscode')
    const regular = render(<EditorMenuIcon id="vscode" variant="regular" icon={src} />)
    const regularMarkup = regular.container.innerHTML
    regular.unmount()
    const { container } = render(<EditorMenuIcon id="vscode" variant="default" icon={src} />)
    expect(container.innerHTML).not.toBe(regularMarkup)
    expect(container.querySelector('svg')).not.toBeNull()
    expect(imgOf(container).getAttribute('src')).toBe(src)
  })
})

describe('menu/context-menu-icons · 复制目录图标', () => {
  it('渲染宿主复制图标且不走编辑器图像分支', () => {
    const { container } = render(<CopyPathMenuIcon />)
    expect(container.querySelector('img')).toBeNull()
    const svgs = container.querySelectorAll('svg')
    expect(svgs).toHaveLength(1)
    expect(svgs[0]?.getAttribute('viewBox')).toBe('0 0 16 16')
  })
})
