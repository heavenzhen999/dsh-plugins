/**
 * 注册点包装组件 `PluginConfigPage`：宿主注入面（`view` / `t`）＋ 注册期装好的表单模型。
 *
 * @module dsh-plugin-shared/client/components/settings/plugin-config-page
 */

import {
  createElement,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentType,
  type ReactNode,
} from 'react'
import css from './plugin-config-page.module.css'
import {
  SettingsForm,
  type SettingsFieldState,
  type SettingsFormModel,
  type SettingsFormActions,
  type SettingsFormLabels,
  type SettingsFormScope,
  type SettingsFormScopeSnapshot,
  type SettingsFormShell,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { CONFIG_PAGE_KEY, configPageText, type ConfigPageTranslate } from '../../i18n/plugin-config-page-text.ts'
import {
  defaultValuesOf,
  draftTextOf,
  fieldPathOf,
  isEditableFieldSpec,
  type ConfigFieldSpec,
} from './config-field-specs.ts'

/** 字段规格面在 `settings/config-field-specs.ts`（单一出处），此处只为既有导入路径转出。 */
export type { ConfigFieldBase, ConfigFieldKind, ConfigFieldSpec } from './config-field-specs.ts'

/** 卡看到的整页状态。 */
export interface ConfigCardState<T = Record<string, unknown>> {
  status: 'loading' | 'ready' | 'unavailable'
  value: T
  /** 宿主文档是否接受写入（取 `SettingsFormShell.writable`）：卡据此禁用编辑类控件。 */
  writable: boolean
  dirty: boolean
  saving: boolean
  failed: boolean
  invalid: boolean
  /** 按字段名读**草稿态**：`text` 是控件要渲染的草稿文本，`overridden` /`invalid` 是宿主模型对该草稿的判定。 */
  field(field: string): SettingsFieldState
}

/** 卡可用的草稿动作；`test` 只有带连接参数的包声明。 */
export interface ConfigCardActions {
  edit(field: string, value: unknown): void
  reset(field: string): void
  save(): void
  test?(): void
}

/** 包配置卡的自有 props 面（卡不解构宿主注入对象）；`T` 是包的配置结构。 */
export interface ConfigCardProps<T = Record<string, unknown>> {
  state: ConfigCardState<T>
  actions: ConfigCardActions
  t: ConfigPageTranslate
}

/** 宿主交给按包槽注册项的注入面（`t` 由注册项的 `locale` 座位合成）。 */
export interface BundleConfigPageProps {
  view?: 'summary' | 'page'
  t?: ConfigPageTranslate
}

/** 包装组件读的模型投影：scope 快照 + 模型的卡级状态 + 逐字段草稿态。 */
export interface ConfigPageProjection {
  readonly snapshot: SettingsFormScopeSnapshot<Record<string, unknown>>
  readonly shell: SettingsFormShell
  /** 逐字段草稿态（字段名 → 宿主 `SettingsFormModel.field` 的当前读数）。 */
  readonly fields: ReadonlyMap<string, SettingsFieldState>
}

/** 绑定后的投影 store 在本模块消费到的面（宿主 `SnapshotStore` 的子集；本地声明，不引平台包）。 */
export interface ConfigPageStore<S> {
  getSnapshot(): S
  subscribe(listener: () => void): () => void
}

/** 注册期装好、组件只消费的整页面：投影 store 与草稿动作，绑定位置必须在注册期。 */
export interface ConfigPageModel {
  readonly store: ConfigPageStore<ConfigPageProjection>
  readonly actions: SettingsFormActions
}

/** 保存前准备结果：`proceed` 为假时跳过宿主保存，失败由插件在自身状态中呈现。 */
export interface SavePreparation {
  readonly proceed: boolean
  /** 保存前写入的字段草稿文本（字段名 → 文本）。 */
  readonly edits?: Readonly<Record<string, string>>
}

/** 插件提供的保存前准备入口：读取外部最新配置并交回要写入的字段草稿。 */
export type SavePreparer = () => Promise<SavePreparation>

/** 包装组件的完整 props：宿主注入面 + 注册期装好的字段表、卡组件与整页面。 */
export interface PluginConfigPageProps extends BundleConfigPageProps {
  fields: readonly ConfigFieldSpec[]
  card: ComponentType<ConfigCardProps>
  /** 保存前准备入口；缺省时保存流程与现状相同。 */
  prepareSave?: SavePreparer
  /** 注册期装好的整页面；缺省表示宿主不提供该命名空间（按字段默认值成页）。 */
  config?: ConfigPageModel
}

/** 注册期绑定一次：把表单模型投影成整页 store，并取一份草稿动作。 */
export function configPageModelOf(
  model: SettingsFormModel<Record<string, unknown>>,
  scope: SettingsFormScope<Record<string, unknown>>,
  fields: readonly ConfigFieldSpec[],
): ConfigPageModel {
  const editable = fields.filter(isEditableFieldSpec)
  return {
    store: model.bind<ConfigPageProjection>(() => ({
      snapshot: scope.getSnapshot(),
      shell: model.shell(),
      fields: new Map(editable.map((spec) => [spec.field, model.field(spec.field)])),
    })),
    actions: model.actions(),
  }
}

type DefaultValuesPageProps = Pick<PluginConfigPageProps, 'fields' | 'card' | 't'>

const IDENTITY_T: ConfigPageTranslate = (key) => key

const EMPTY_FIELD_STATE: Readonly<SettingsFieldState> = { text: '', overridden: false, invalid: false }

function readNested(layer: unknown, path: readonly string[]): { found: boolean; value: unknown } {
  let current: unknown = layer
  for (const segment of path) {
    if (typeof current !== 'object' || current === null || !Object.hasOwn(current, segment)) {
      return { found: false, value: undefined }
    }
    current = (current as Record<string, unknown>)[segment]
  }
  return { found: true, value: current }
}

function flattenRoutes(
  layer: unknown,
  routes: ReadonlyMap<string, readonly string[]>,
  keepOtherKeys: boolean,
): unknown {
  if (typeof layer !== 'object' || layer === null) return layer
  const flat: Record<string, unknown> = keepOtherKeys ? { ...(layer as Record<string, unknown>) } : {}
  for (const [field, path] of routes) {
    const { found, value } = readNested(layer, path)
    if (found) flat[field] = value
  }
  return flat
}

function flattenLayer(layer: unknown, routes: ReadonlyMap<string, readonly string[]>): unknown {
  return flattenRoutes(layer, routes, true)
}

function flattenPresence(layer: unknown, routes: ReadonlyMap<string, readonly string[]>): unknown {
  return flattenRoutes(layer, routes, false)
}

/** 造深路径投影层：**同一层**同时服务「模型读」与「写」（不为读、写各造一套真相）。 */
export function projectConfigScope(
  scope: SettingsFormScope<Record<string, unknown>>,
  fields: readonly ConfigFieldSpec[],
): SettingsFormScope<Record<string, unknown>> {
  const allRoutes = new Map<string, readonly string[]>()
  const deepRoutes = new Map<string, readonly string[]>()
  for (const spec of fields) {
    if (!isEditableFieldSpec(spec)) continue
    const path = fieldPathOf(spec)
    allRoutes.set(spec.field, path)
    if (path.length > 1) deepRoutes.set(spec.field, path)
  }
  return {
    getSnapshot() {
      const snapshot = scope.getSnapshot()
      if (allRoutes.size === 0) return snapshot
      return {
        ...snapshot,
        value: flattenLayer(snapshot.value, deepRoutes) as Record<string, unknown> | undefined,
        base: flattenLayer(snapshot.base, deepRoutes),
        user: flattenPresence(snapshot.user, allRoutes),
      }
    },
    subscribe: (listener) => scope.subscribe(listener),
    mutate: (ops, revision) =>
      scope.mutate(
        ops.map((op) => {
          if (op.path.length !== 1) return op
          const route = deepRoutes.get(op.path[0] as string)
          return route === undefined ? op : { ...op, path: route }
        }),
        revision,
      ),
  }
}

/** 判视图并把模型派生成卡的自有 props。 */
export function PluginConfigPage(props: PluginConfigPageProps): ReactNode {
  if (props.view === 'summary') return createElement(SummaryLine, { t: props.t })
  const { config, fields, t } = props
  const page =
    config === undefined ? createElement(DefaultValuesPage, props) : createElement(FormConfigPage, { ...props, config })
  // 没有可显示项时保持早退：既不渲染标题，也不套卡片。
  if (!fields.some((spec) => spec.kind !== 'group')) return page
  return createElement(
    'div',
    { className: css.card, 'data-config-card': '' },
    createElement(
      'h4',
      { className: css.sectionTitle, 'data-config-section-title': '' },
      configPageText(t ?? IDENTITY_T, CONFIG_PAGE_KEY.sectionTitle),
    ),
    page,
  )
}

/** 整页就绪分支：订阅注册期绑好的投影，把宿主表单挂在卡外。 */
function FormConfigPage(props: PluginConfigPageProps & { config: ConfigPageModel }): ReactNode {
  const { config, card, fields, prepareSave, t } = props
  const { store, actions } = config
  const {
    snapshot,
    shell,
    fields: fieldStates,
  } = useSyncExternalStore<ConfigPageProjection>(store.subscribe, store.getSnapshot, store.getSnapshot)
  const preparingSave = useRef(false)
  const translate = t ?? IDENTITY_T
  if (snapshot.status === 'unavailable') {
    return createElement(DefaultValuesPage, { fields, card, t: translate })
  }
  const state: ConfigCardState = {
    status: snapshot.status,
    value: snapshot.value ?? {},
    writable: shell.writable,
    dirty: shell.dirty,
    saving: shell.saving,
    failed: shell.failed,
    invalid: shell.invalid,
    field: (field) => fieldStates.get(field) ?? EMPTY_FIELD_STATE,
  }
  return createElement(SettingsForm, {
    labels: formLabelsOf(translate),
    state: shell,
    onSave: () => {
      if (prepareSave === undefined) {
        actions.save()
        return
      }
      if (preparingSave.current) return
      preparingSave.current = true
      void (async () => {
        try {
          const preparation = await prepareSave()
          if (!preparation.proceed) return
          for (const [field, text] of Object.entries(preparation.edits ?? {})) {
            actions.edit(field, text)
          }
          actions.save()
        } catch {
          // 准备函数自行呈现失败；抛错路径同样跳过宿主保存。
        } finally {
          preparingSave.current = false
        }
      })()
    },
    onDiscard: () => {
      actions.discard()
    },
    children: createElement(card, { state, actions: cardActionsOf(actions), t: translate }),
  })
}

/** 不可用态回退分支：按字段默认值成页，并在卡上方给一句范围说明；没有写入通道，因此不挂宿主表单（不出现保存行）；草稿动作仍在页内生效，字段不成整页只读。 */
function DefaultValuesPage(props: DefaultValuesPageProps): ReactNode {
  const { fields, card, t = IDENTITY_T } = props
  const defaults = useMemo(() => defaultValuesOf(fields), [fields])
  const [drafts, setDrafts] = useState<Readonly<Record<string, unknown>>>({})
  const actions: ConfigCardActions = {
    edit: (field, value) => {
      setDrafts((current) => ({ ...current, [field]: value }))
    },
    reset: (field) => {
      setDrafts((current) => {
        if (!Object.hasOwn(current, field)) return current
        const next = { ...current }
        delete next[field]
        return next
      })
    },
    save: () => undefined,
  }
  // 本分支没有写入通道（不含保存行），草稿只在页内生效；`writable` 因此不是宿主文档的可写位
  // 而是「卡可以改草稿」——取真，字段才保持可编辑（设计：命名空间解析 → 非启用字段保持可编辑）。
  const state: ConfigCardState = {
    status: 'unavailable',
    value: { ...defaults, ...drafts },
    writable: true,
    dirty: Object.keys(drafts).length > 0,
    saving: false,
    failed: false,
    invalid: false,
    // 没有宿主模型就没有解析面：草稿文本取默认值的格式化文本（编辑后随页内草稿走）
    // `overridden` / `invalid` 恒假。
    field: (field) => ({
      text: draftTextOf(Object.hasOwn(drafts, field) ? drafts[field] : defaults[field]),
      overridden: false,
      invalid: false,
    }),
  }
  return createElement(
    'div',
    null,
    createElement('p', { role: 'status' }, configPageText(t, CONFIG_PAGE_KEY.unavailableScope)),
    createElement(card, { state, actions, t }),
  )
}

/** 摘要视图：只渲染一行摘要（宿主列表的回退位），不渲染卡、也不带操作键。 */
function SummaryLine(props: { t?: ConfigPageTranslate }): ReactNode {
  const { t = IDENTITY_T } = props
  return createElement('p', null, configPageText(t, CONFIG_PAGE_KEY.summary))
}

/** 宿主表单框架文案：不可用座位放加载态（见 {@link FormConfigPage} 的说明）。 */
function formLabelsOf(t: ConfigPageTranslate): SettingsFormLabels {
  return {
    unavailable: configPageText(t, CONFIG_PAGE_KEY.loading),
    readOnly: configPageText(t, CONFIG_PAGE_KEY.readOnly),
    saveFailed: configPageText(t, CONFIG_PAGE_KEY.saveFailed),
    save: configPageText(t, CONFIG_PAGE_KEY.save),
    saving: configPageText(t, CONFIG_PAGE_KEY.saving),
  }
}

function cardActionsOf(draft: SettingsFormActions): ConfigCardActions {
  return {
    edit: (field, value) => {
      draft.edit(field, draftTextOf(value))
    },
    reset: (field) => {
      draft.resetField(field)
    },
    save: () => {
      draft.save()
    },
  }
}
