/**
 * 会话标题 worktree 徽章：异步取数（挂载 + 会话切换）判定显示，store 声明为首帧即时态、cwd 为兜底。
 *
 * @module dsh-git-worktree/client/components/badge/worktree-badge
 */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import {
  writeClipboard,
  IconBranchOutlineRegular,
  IconCheckOutlineRegular,
  IconCopyOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { worktreeNameOfCwd } from '../../behaviors/worktree-ledger.ts'
import { fetchWorktrees } from '../../behaviors/worktree-api.ts'
import type { WorktreeStore } from '../../behaviors/worktree-store.ts'
import type { WorktreeKey } from '../../i18n/index.ts'
import type { WorktreeListItem } from '../../../shared/protocol.ts'
import css from '../panels/worktree-panel.module.css'

interface SessionListObservable {
  subscribe?(listener: () => void): () => void
}

/** Props：仅通过 registrant 注入（组件不可见 ctx）。 */
export interface WorktreeBadgeProps {
  sessionIdOf(): string | undefined
  /** 当前会话 cwd（会话内不可变；单次读取即可）。 */
  currentCwd(): string | undefined
  store: WorktreeStore
  t(key: WorktreeKey): string
  sessionList?: SessionListObservable
}

/** 复制成功对勾展示时长（约 1.5s；≠ 官方 useCopyFeedback 的 1000ms）。 */
const COPIED_FEEDBACK_MS = 1500

let badgeInFlight: { cwd: string; promise: Promise<WorktreeListItem[]> } | null = null

/** 失败结论记忆（每 store 一条）：同一 `(sessionId, cwd)` 刚确认取不到时槽重挂不再重复打点；成功不记忆。 */
const BADGE_FAILURE_MEMO_MS = 30_000
const badgeFailureMemos = new WeakMap<object, { key: string; at: number }>()

/** 渲染分支徽章；暂存对话无 worktree 时不渲染。 */
export function WorktreeBadge(props: WorktreeBadgeProps): ReactNode {
  const { currentCwd, store, t, sessionList } = props
  useSyncExternalStore(store.subscribe, store.getVersion)

  const sessionId = props.sessionIdOf()

  const [fetchedRows, setFetchedRows] = useState<WorktreeListItem[]>([])
  const [fetchPhase, setFetchPhase] = useState<'pending' | 'done'>('pending')

  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const copyTimer = useRef<number | undefined>(undefined)
  const inFlight = useRef(false)

  const onCopy = (text: string): void => {
    if (inFlight.current) return // 防「在飞」重复触发（同 open-in-app-menu 骨架）
    inFlight.current = true
    void writeClipboard(text).then(
      (ok) => {
        inFlight.current = false
        window.clearTimeout(copyTimer.current)
        if (!ok) {
          setCopyState('failed')
          return
        }
        setCopyState('copied')
        copyTimer.current = window.setTimeout(() => {
          setCopyState('idle')
        }, COPIED_FEEDBACK_MS)
      },
      () => {
        inFlight.current = false
        setCopyState('failed')
      },
    )
  }

  useEffect(
    () => () => {
      window.clearTimeout(copyTimer.current)
    },
    [],
  )

  useEffect(() => {
    let cancelled = false
    // latest-wins：单调递增请求序号，只有最新一次 doFetch 的结果允许落地。
    let reqSeq = 0

    const doFetch = async (): Promise<void> => {
      const cwd = currentCwd()
      const sid = props.sessionIdOf()
      if (typeof cwd !== 'string' || cwd === '' || typeof sid !== 'string' || sid === '') {
        return
      }

      const seq = ++reqSeq
      const settledCurrent = (): boolean =>
        !cancelled && seq === reqSeq && cwd === currentCwd() && sid === props.sessionIdOf()

      const memoKey = `${sid}\u0000${cwd}`
      const memo = badgeFailureMemos.get(store)
      if (memo !== undefined && memo.key === memoKey && Date.now() - memo.at < BADGE_FAILURE_MEMO_MS) return

      try {
        if (badgeInFlight !== null && badgeInFlight.cwd === cwd) {
          const rows = await badgeInFlight.promise
          if (settledCurrent()) {
            setFetchedRows(rows)
            setFetchPhase('done')
          }
          return
        }
        const promise = fetchWorktrees(cwd, t as (key: string) => string)
        badgeInFlight = { cwd, promise }
        const rows = await promise
        if (settledCurrent()) {
          setFetchedRows(rows)
          setFetchPhase('done')
        }
      } catch {
        // 取数失败静默：保持 store 即时态 / cwd 兜底，不闪错误 UI
        badgeFailureMemos.set(store, { key: memoKey, at: Date.now() })
      } finally {
        // 只由最新请求清哨兵：旧请求的 finally 不得清掉他 cwd 的在途哨兵。
        if (seq === reqSeq) badgeInFlight = null
      }
    }

    doFetch()

    if (typeof sessionList?.subscribe === 'function') {
      const dispose = sessionList.subscribe(() => {
        doFetch()
      })
      return () => {
        cancelled = true
        dispose()
      }
    }
    return () => {
      cancelled = true
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- 挂载一次；闭包内函数读最新 snapshot

  /** 单条分支统一渲染：徽章（分支 icon + name + 复制按钮，按钮最右）+ aria-live（徽章外）。 */
  const renderBadge = (name: string): ReactNode => (
    <>
      <span
        className={css.badge}
        role="status"
        data-dsh-plugin="git-worktree"
        aria-label={`${t('badgePrefix')}: ${name}`}
      >
        <IconBranchOutlineRegular size={13} className={css.badgeIcon} />
        <span>{name}</span>
        <button
          type="button"
          className={css.badgeCopy}
          data-testid="badge-copy-name"
          aria-label={t('badgeCopyName')}
          title={t('badgeCopyName')}
          onClick={() => {
            void onCopy(name)
          }}
        >
          {copyState === 'copied' ? (
            <IconCheckOutlineRegular size={12} aria-hidden="true" />
          ) : (
            <IconCopyOutlineRegular size={12} aria-hidden="true" />
          )}
        </button>
      </span>
      <span className={css.badgeLive} role="status" aria-live="polite" data-testid="badge-copy-live">
        {copyState === 'copied' ? t('badgeCopyDone') : copyState === 'failed' ? t('badgeCopyFailed') : ''}
      </span>
    </>
  )

  const declared = store.stateOf(sessionId)

  if (fetchPhase === 'done') {
    if (typeof sessionId === 'string') {
      const candidates = fetchedRows
        .filter((r) => r.createdBy === sessionId && r.exists === true)
        .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
      if (candidates.length > 0) {
        return renderBadge(candidates[0]!.name)
      }
    }

    const cwdName = worktreeNameOfCwd(currentCwd())
    if (cwdName !== undefined) {
      return renderBadge(cwdName)
    }

    return null
  }

  const cwdName = worktreeNameOfCwd(currentCwd())
  const fallback = declared.worktree ? t('badgePrefix') : undefined
  const name = declared.name ?? cwdName ?? fallback

  if (name === undefined) return null
  return renderBadge(name)
}
