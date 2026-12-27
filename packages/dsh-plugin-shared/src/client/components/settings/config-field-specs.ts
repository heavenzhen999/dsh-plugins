/**
 * 字段规格单一出处：八形态的类型面、默认值登记、宿主字段转换（`format` / `parse`）与默认值比较。
 *
 * @module dsh-plugin-shared/client/components/settings/config-field-specs
 */

import type { SettingsFieldSpec, SettingsFieldWrite } from '@deepseek-ai/dsh-client-ui-primitives'

/** 八种字段形态；「不可用态」是 `disabledReasonKey` 叠加态，不是第九种形态。 */
export type ConfigFieldKind = 'boolean' | 'select' | 'text' | 'number' | 'slider' | 'multiline' | 'readonly' | 'group'

/** 字段规格的公共部分；`field` 是配置路径首段（分组标题可以没有）。 */
export interface ConfigFieldBase {
  kind: ConfigFieldKind
  field?: string
  labelKey: string
  hintKey?: string
  /** 配置路径：缺省 `[field]`，多段即深路径（如 `['completed', 'enabled']`）；`field` 仍是路径首段，因此既有单段契约不变形。 */
  path?: readonly string[]
  disabledReasonKey?: string
  secret?: boolean
}

/** 滑块规格：取值域必填，`unit` 是读数后缀（如 `%`）。 */
export type SliderFieldSpec = ConfigFieldBase & {
  kind: 'slider'
  defaultValue: number
  min: number
  max: number
  unit?: string
}

/** 注册点声明的字段规格表：默认值与值域随形态一起登记。 */
export type ConfigFieldSpec =
  | (ConfigFieldBase & { kind: 'boolean'; defaultValue: boolean })
  | (ConfigFieldBase & {
      kind: 'select'
      options: readonly { value: string; labelKey: string }[]
      defaultValue: string
    })
  | (ConfigFieldBase & {
      kind: 'text'
      defaultValue: string
      placeholderKey?: string
    })
  | (ConfigFieldBase & { kind: 'number'; defaultValue: number; min?: number; max?: number })
  | SliderFieldSpec
  | (ConfigFieldBase & { kind: 'multiline'; defaultValue: string })
  | (ConfigFieldBase & { kind: 'readonly' })
  | (ConfigFieldBase & { kind: 'group' })

/** 有可编辑路径的形态：宿主转换、默认值比较与保存路径只认这六种。 */
export type EditableConfigFieldKind = Exclude<ConfigFieldKind, 'readonly' | 'group'>

/** 可编辑字段规格：`field` 必填（宿主按它寻址命名空间段内的一项）。 */
export type EditableConfigFieldSpec = Extract<ConfigFieldSpec, { kind: EditableConfigFieldKind }> & { field: string }

/** 判一条规格有没有可编辑路径；按 **形态** 判：只读展示与分组标题即使被误填了 `field`，也不该进宿主转换表或保存路径。 */
export function isEditableFieldSpec(spec: ConfigFieldSpec): spec is EditableConfigFieldSpec {
  return spec.kind !== 'readonly' && spec.kind !== 'group' && spec.field !== undefined
}

/** 已保存取值 → 草稿文本；`undefined` / `null` 视同空草稿（宿主据此渲染空控件）。 */
export function draftTextOf(value: unknown): string {
  return value === undefined || value === null ? '' : String(value)
}

const DECIMAL_LITERAL = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/

/** 草稿文本 → 写入计划；形态不接受的草稿返回 `undefined`（宿主据此阻塞保存）。 */
export function parseDraft(spec: EditableConfigFieldSpec, text: string): SettingsFieldWrite | undefined {
  const trimmed = text.trim()
  if (trimmed === '') return { kind: 'clear' }
  switch (spec.kind) {
    case 'boolean':
      if (trimmed === 'true') return { kind: 'set', value: true }
      if (trimmed === 'false') return { kind: 'set', value: false }
      return undefined
    case 'number':
    case 'slider': {
      if (!DECIMAL_LITERAL.test(trimmed)) return undefined
      const value = Number(trimmed)
      if (!Number.isFinite(value)) return undefined
      if (spec.min !== undefined && value < spec.min) return undefined
      if (spec.max !== undefined && value > spec.max) return undefined
      return { kind: 'set', value }
    }
    case 'select':
      return spec.options.some((option) => option.value === trimmed) ? { kind: 'set', value: trimmed } : undefined
    case 'text':
      return { kind: 'set', value: trimmed }
    case 'multiline':
      return { kind: 'set', value: text }
    default:
      return undefined
  }
}

/** 一条规格 → 宿主表单模型的字段转换表项（宿主契约只有 `{ field, format, parse }`）。 */
export function toHostFieldSpec(spec: EditableConfigFieldSpec): SettingsFieldSpec {
  return {
    field: spec.field,
    format: (value) => draftTextOf(value),
    parse: (text) => parseDraft(spec, text),
  }
}

/** 字段规格表 → 宿主表单模型要的字段转换表：分组标题与只读展示按形态跳过。 */
export function hostFieldSpecsOf(specs: readonly ConfigFieldSpec[]): SettingsFieldSpec[] {
  const hostSpecs: SettingsFieldSpec[] = []
  for (const spec of specs) {
    if (isEditableFieldSpec(spec)) hostSpecs.push(toHostFieldSpec(spec))
  }
  return hostSpecs
}

/** 一条规格上的取值是否等于默认值（复位按钮的禁用判据）；按**值**比较，不按真值：默认值 `false` 与 `0` 同样是默认态。 */
export function isAtDefault(spec: EditableConfigFieldSpec, value: unknown): boolean {
  if (value === undefined) return true
  return value === spec.defaultValue
}

/** 一条可编辑规格的配置路径；宿主表单模型只认单段路径，深路径由按包配置页的投影层展开成写入 op——本函数是「规格 → 路径」的唯一取值面，投影层从它取，不另造一份。 */
export function fieldPathOf(spec: EditableConfigFieldSpec): readonly string[] {
  return spec.path ?? [spec.field]
}

/** 一条规格上的**草稿文本**是否回到默认值（复位按钮的启用判据）；空草稿按清除记——字段回落组合层 / 声明默认值，属默认态（清空控件与复位是同一个手势）。 */
export function isDraftAtDefault(spec: EditableConfigFieldSpec, text: string): boolean {
  const write = parseDraft(spec, text)
  if (write === undefined) return false
  return write.kind === 'clear' || write.value === spec.defaultValue
}

/** 字段规格表 → 字段默认值表；命名空间不可用时整页按这份表渲染：只收带 `field` 且登记了`defaultValue` 的形态，只读展示与分组标题没有默认值，不进表。 */
export function defaultValuesOf(specs: readonly ConfigFieldSpec[]): Record<string, unknown> {
  const value: Record<string, unknown> = {}
  for (const spec of specs) {
    if (!isEditableFieldSpec(spec)) continue
    value[spec.field] = spec.defaultValue
  }
  return value
}
