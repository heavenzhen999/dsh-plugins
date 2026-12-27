// @vitest-environment jsdom
/**
 * `WorkspaceManageMenuIcon` / `ForkEntryMenuIcon`：复用宿主文件夹与分叉图标，不新增图标资源。
 */
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import { ForkEntryMenuIcon } from '../../../../src/client/components/menu/fork-entry-menu-icon.tsx'
import { WorkspaceManageMenuIcon } from '../../../../src/client/components/menu/workspace-manage-menu-icon.tsx'

afterEach(cleanup)

describe('menu/context-menu-icons · 工作区管理图标', () => {
  it('渲染宿主文件夹图标', () => {
    const { container } = render(<WorkspaceManageMenuIcon />)
    expect(container.querySelector('[data-testid="icon-folder-open-16"]')).not.toBeNull()
    expect(container.querySelectorAll('svg')).toHaveLength(1)
  })
})

describe('menu/context-menu-icons · 分叉图标', () => {
  it('渲染宿主分叉图标', () => {
    const { container } = render(<ForkEntryMenuIcon />)
    expect(container.querySelector('[data-testid="icon-branch-outline-16"]')).not.toBeNull()
    expect(container.querySelectorAll('svg')).toHaveLength(1)
  })
})
