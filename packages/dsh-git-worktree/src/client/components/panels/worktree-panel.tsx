/**
 * 输入区上方一行式 worktree 模式控件（零按钮：label + 主 Switch，ON 时右侧出现复用|新建与子控件）。
 *
 * @module dsh-git-worktree/client/components/panels/worktree-panel
 */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { Switch } from '@deepseek-ai/dsh-client-ui-primitives'
import type { WorktreeStore } from '../../behaviors/worktree-store.ts'
import { autoWorktreeName } from '../../behaviors/worktree-api.ts'
import { messageOf } from '@heavenzhen999/dsh-plugin-shared'
import { ReuseSelect } from '../base/reuse-select.tsx'
import { BranchSelect } from '../base/branch-select.tsx'
import type { WorktreeBranch, WorktreeListItem } from '../../../shared/protocol.ts'
import css from './worktree-panel.module.css'

/** 面板侧武装载荷形状：与 host 侧 `ArmedPayload` 同形，host / browser 各编译一份，禁运行时互相 import。 */
type PanelArmedPayload =
  | { kind: 'create'; name: string; baseCommit?: string }
  | { kind: 'reuse'; name: string; path: string }

/** 注入的回调（来自 apply 闭包——组件不可见 ctx）。 */
export interface WorktreePanelInjected {
  currentCwd(): string | undefined
  currentBlank(): boolean
  armWorktreeMode(name: string, baseCommit?: string): Promise<void>
  /** 复用武装：把已存在 checkout 武装进本会话（host 注入「在已存在路径内工作」指令）。 */
  armReuseMode(path: string, name: string): Promise<void>
  disarmWorktreeMode(): Promise<void>
  refreshWorktrees(): Promise<WorktreeListItem[]>
  refreshBranches(): Promise<WorktreeBranch[]>
}

/** 工作树面板的入参：文案函数、会话态仓库与注入面。 */
export interface WorktreePanelProps extends WorktreePanelInjected {
  t: (key: string) => string
  store: WorktreeStore
  sessionIdOf(): string | undefined
}

function normalizeBranchName(raw: string): string {
  const trimmed = raw.trim()
  if (trimmed === '') return ''
  return trimmed.startsWith('worktree/') ? trimmed : `worktree/${trimmed}`
}

/** 侧栏工作树面板：列举、创建与切换的界面。 */
export function WorktreePanel(props: WorktreePanelProps): ReactNode {
  const { t, store, sessionIdOf } = props
  const [name, setName] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const lastArmedRef = useRef<string>('')
  const lastAppliedRef = useRef<string>('')
  const pendingAutoRef = useRef<string | null>(null)
  const nameTimer = useRef<number | undefined>(undefined)

  useSyncExternalStore(store.subscribe, store.getVersion)
  const sessionId = sessionIdOf()
  const declared = store.stateOf(sessionId)
  const list = store.getList()
  const branches = store.getBranches().branches
  // 组件不自判 hero：hero 行存在 ⟺ hero 相位，由注入锚点保证。

  const branchMode: 'reuse' | 'create' = declared.branch ?? 'create'
  const mainOn = declared.worktree
  const staged = declared.reuseStaged
  const base = declared.base

  useEffect(() => {
    setName(declared.name ?? '')
  }, [declared.name])

  useEffect(
    () => () => {
      if (nameTimer.current !== undefined) window.clearTimeout(nameTimer.current)
    },
    [],
  )
  useEffect(() => {
    void props.refreshWorktrees()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 进入「复用」UI 时先刷新一次，不在原生 select 展开时刷新——展开中异步改写 option 会被浏览器判定为内容变更而关闭弹层。
  useEffect(() => {
    if (mainOn && branchMode === 'reuse') void props.refreshWorktrees()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mainOn, branchMode])

  // 进入「新建」UI 时预拉分支列表（展开前就绪，同复用路径）。
  useEffect(() => {
    if (mainOn && branchMode === 'create') void props.refreshBranches()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mainOn, branchMode])

  const controlsDisabled = busy !== null

  /** 会话级 pending auto 名：首次需要时掷一次并记住，空态往返间沿用——否则每次调用掷新名，指纹去重失效。 */
  const ensureAutoName = (): string => {
    if (pendingAutoRef.current === null) {
      pendingAutoRef.current = autoWorktreeName()
    }
    return pendingAutoRef.current
  }

  /** create 载荷：input 空 → ensureAutoName()（回填可见）；非空 → 规范化 typed 名。base 可选携带。 */
  const buildCreatePayload = (typed: string): PanelArmedPayload => {
    const trimmed = typed.trim()
    const final = trimmed === '' ? ensureAutoName() : normalizeBranchName(trimmed)
    if (trimmed === '' && name !== final) setName(final) // auto 名回填（可见可编辑）
    // `base` 每次调用时现读 store：`setBase` 后立即 re-arm 必须拿到新值，闭包里的 base 是旧渲染值。
    const currentBase = store.stateOf(sessionId).base
    return currentBase === null
      ? { kind: 'create', name: final }
      : { kind: 'create', name: final, baseCommit: currentBase }
  }

  /** 武装当前 UI 态 payload 的统一入口：busy 串行化 + payload 指纹去重，未变即跳过。 */
  const syncArm = async (payload: PanelArmedPayload): Promise<void> => {
    if (busy !== null) return
    const fingerprint = JSON.stringify(payload)
    if (fingerprint === lastArmedRef.current) return
    setBusy('arm')
    try {
      if (payload.kind === 'reuse') await props.armReuseMode(payload.path, payload.name)
      else await props.armWorktreeMode(payload.name, payload.baseCommit)
      lastArmedRef.current = fingerprint
    } catch (e) {
      lastArmedRef.current = ''
      setNotice(messageOf(e))
    } finally {
      setBusy(null)
    }
  }

  /** 主 Switch 切换：OFF → disarm + 清 store + 重置 pending auto；ON → 默认新建分支 + 立即武装。 */
  const toggleMain = async (): Promise<void> => {
    if (busy !== null) return
    if (!mainOn) {
      if (declared.branch === null) store.setBranch(sessionId, 'create')
      // ON 即武装恒带确定名——空输入掷 auto（回填 input 显示）。
      await syncArm(buildCreatePayload(name))
    } else {
      setBusy('disarm')
      try {
        await props.disarmWorktreeMode()
        store.clear(sessionId)
        pendingAutoRef.current = null // 下一轮会话重新掷 auto
        lastArmedRef.current = ''
      } catch (e) {
        setNotice(messageOf(e))
      } finally {
        setBusy(null)
      }
    }
  }

  /** 复用|新建分段切换：先写 store 再 syncArm（payload 变才 re-arm，last-wins）。 */
  const setBranchMode = (mode: 'reuse' | 'create'): void => {
    if (busy !== null) return
    store.setBranch(sessionId, mode)
    if (mode === 'reuse') {
      const currentStaged = store.stateOf(sessionId).reuseStaged
      if (currentStaged !== null) void syncArm({ kind: 'reuse', name: currentStaged.name, path: currentStaged.path })
      else void syncArm(buildCreatePayload('')) // 复用未选 = 新建 auto（规则 3）
    } else {
      void syncArm(buildCreatePayload(name))
    }
  }

  /** 复用 Select change：选择即武装（规则 2）；回空 = 新建 auto 武装（规则 3）。 */
  const handleStage = (sel: { path: string; name: string } | null): void => {
    if (busy !== null) return
    store.stageReuse(sessionId, sel)
    if (sel !== null) void syncArm({ kind: 'reuse', name: sel.name, path: sel.path })
    else void syncArm(buildCreatePayload(''))
  }

  /** 新建分支输入：防抖 900ms 重新武装；空输入回填 auto-name 并以此武装。 */
  const applyName = (value: string): void => {
    setName(value)
    const trimmed = value.trim()
    if (trimmed === lastAppliedRef.current) return
    if (nameTimer.current !== undefined) window.clearTimeout(nameTimer.current)
    nameTimer.current = window.setTimeout(() => {
      nameTimer.current = undefined
      if (busy !== null) return
      const final = trimmed === '' ? ensureAutoName() : normalizeBranchName(trimmed)
      lastAppliedRef.current = final
      if (trimmed === '') setName(final)
      const currentBase = store.stateOf(sessionId).base // 现读（防抖窗口内 base 可能已变）
      void syncArm(
        currentBase === null
          ? { kind: 'create', name: final }
          : { kind: 'create', name: final, baseCommit: currentBase },
      )
    }, 900)
  }

  /** 基于分支下拉变更 → 写 store.base 暂存 + 以当前 create 载荷（含新 base）re-arm。 */
  const handleBaseChange = (branch: string | null): void => {
    if (busy !== null) return
    store.setBase(sessionId, branch)
    // base 变 → payload 变 → 指纹变 → syncArm re-arm（last-wins；lastAppliedRef 无需动——typed 名不变）
    void syncArm(buildCreatePayload(name))
  }

  return (
    <div
      className={css.root}
      data-testid="workflow-panel"
      data-dsh-plugin="git-worktree"
      aria-label={t('panelTitle')}
      title={notice ?? undefined}
    >
      {/* 主 Switch：官方 ui-primitives `Switch`（不做包装；label = 可访问名） */}
      <span className={css.modeLabel}>{t('worktreeModeLabel')}</span>
      <Switch
        checked={mainOn}
        onChange={() => {
          void toggleMain()
        }}
        label={t('worktreeModeLabel')}
        disabled={controlsDisabled}
        title={notice ?? undefined}
        className={css.modeSwitch}
      />

      {mainOn && (
        <>
          <span role="radiogroup" aria-label={t('worktreeModeLabel')} className={css.segmented}>
            <button
              type="button"
              role="radio"
              aria-checked={branchMode === 'reuse'}
              className={css.segment}
              onClick={() => setBranchMode('reuse')}
              disabled={controlsDisabled}
            >
              {t('reuse')}
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={branchMode === 'create'}
              className={css.segment}
              onClick={() => setBranchMode('create')}
              disabled={controlsDisabled}
            >
              {t('createNew')}
            </button>
          </span>

          {branchMode === 'create' ? (
            <>
              <input
                className={css.nameInput}
                value={name}
                onChange={(event) => applyName(event.target.value)}
                placeholder={t('createPlaceholder')}
                aria-label={t('createNew')}
                disabled={controlsDisabled}
                data-testid="create-input"
              />
              <BranchSelect
                items={branches}
                selected={base}
                disabled={controlsDisabled}
                onChange={handleBaseChange}
                t={t}
              />
            </>
          ) : (
            <ReuseSelect
              items={list.worktreeList}
              staged={staged}
              disabled={controlsDisabled}
              onStage={handleStage}
              t={t}
            />
          )}
        </>
      )}
    </div>
  )
}
