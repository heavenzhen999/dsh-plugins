/**
 * 本包 client 文案字典的常量锁与内容面覆盖：`NS` 与 patch 条目 id 逐字一致、zh / en 键集用集合比较、两侧非空、占位符集逐键一致；内容面分组表按分支登记，键只在 `KEY` 写一遍；3.2 移除的旧入口 / 旧徽章 / 原文 / 端点 / 同步键不再存在。
 *
 * @module dsh-open-design-mcp/tests/client/i18n/locales
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { KEY, NS, en, zh } from '../../../src/client/i18n/index.ts'

const DICTS = { zh, en } as const

function patchEntryId(): string | undefined {
  const text = readFileSync(new URL('../../../cordis.patch.yml', import.meta.url), 'utf8')
  return /^[ \t]*- id:[ \t]*(\S+)/m.exec(text)?.[1]
}

function placeholdersOf(text: string): string[] {
  return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]!).sort()
}

const REQUIRED_GROUPS: ReadonlyArray<{ branch: string; keys: readonly string[] }> = [
  { branch: '卡标题', keys: [KEY.title] },
  {
    branch: '按包配置页框架文案（范围说明 / 只读 / 保存失败 / 保存 / 保存中）',
    keys: [
      KEY.configPageUnavailableScope,
      KEY.configPageReadOnly,
      KEY.configPageSaveFailed,
      KEY.configPageSave,
      KEY.configPageSaving,
    ],
  },
  {
    branch: '状态读数档位句（从未配置 / 已配置但停用）',
    keys: [KEY.statusIdleHint, KEY.statusDisabledHint],
  },
  { branch: '状态读数档位句 · 配置无法解析', keys: [KEY.statusUnparsedHint] },
  {
    branch: '状态读数档位句（连接中 / 已连接 / 连接失败）',
    keys: [KEY.statusConnectingHint, KEY.statusConnectedHint, KEY.statusFailedHint],
  },
  { branch: '按钮（测试 / 测试中 / 恢复默认）', keys: [KEY.buttonTest, KEY.buttonTesting, KEY.buttonReset] },
  { branch: '连接测试操作行标题', keys: [KEY.verifyTitle] },
  {
    branch: '字段标签与说明（启用 / 常态说明 / 假态说明 / 行关提示）',
    keys: [KEY.labelEnabled, KEY.hintEnabled, KEY.hintEnabledOff, KEY.hintPluginRowOff, KEY.fieldInvalid],
  },
  {
    branch: '字段行控件文案（凭据状态 / 显示隐藏）',
    keys: [KEY.secretConfigured, KEY.secretUnconfigured, KEY.secretShow, KEY.secretHide],
  },
  {
    branch: '测试结果句（描述行唯一取句处）',
    keys: [
      KEY.testRunningTitle,
      KEY.testSuccessTitle,
      KEY.testFailedSentence,
      KEY.testFailedTimeoutSentence,
      KEY.testStageConnect,
      KEY.testStageList,
    ],
  },
  { branch: '测试请求被拒（400 draft-invalid）', keys: [KEY.testDraftInvalid] },
  {
    branch: '读取最新安装信息失败（DetectFailure 四支 + 传输失败）',
    keys: [
      KEY.detectFailedNoInstall,
      KEY.detectFailedUnreadable,
      KEY.detectFailedEndpointMissing,
      KEY.detectFailedNotSocket,
      KEY.readFailedTransport,
    ],
  },
  { branch: '网络层失败（fetch 不可用）', keys: [KEY.fetchUnavailable] },
]

describe('i18n 常量锁', () => {
  it('NS 与 cordis.patch.yml 的条目 id 逐字一致', () => {
    const entryId = patchEntryId()
    expect(entryId).toBeDefined()
    expect(NS).toBe(entryId)
  })

  it('zh / en 键集合一致，且等于 KEY 的取值集合', () => {
    const zhKeys = new Set(Object.keys(zh))
    const enKeys = new Set(Object.keys(en))
    expect(enKeys).toEqual(zhKeys)
    expect(zhKeys).toEqual(new Set(Object.values(KEY)))
  })

  it('两侧取值非空（纯空白串同样判空）', () => {
    for (const [name, dict] of Object.entries(DICTS)) {
      for (const [key, value] of Object.entries(dict as Record<string, string>)) {
        expect(typeof value, `${name}:${key} 不是字符串`).toBe('string')
        expect(value.trim().length, `${name}:${key} 为空值`).toBeGreaterThan(0)
      }
    }
  })

  it('两份表的占位符集逐键一致', () => {
    for (const [key, value] of Object.entries(zh as Record<string, string>)) {
      expect(placeholdersOf((en as Record<string, string>)[key]!), `${key} 的占位符不一致`).toEqual(
        placeholdersOf(value),
      )
    }
  })
})

const DECLARED_KEYS = new Set(REQUIRED_GROUPS.flatMap(({ keys }) => keys))

const BANNED_STATUS_TERMS = ['粘贴', '配置原文', '配置 json', 'paste', 'configuration json', 'raw config'] as const

const STATUS_HINT_KEYS = [
  KEY.statusIdleHint,
  KEY.statusDisabledHint,
  KEY.statusUnparsedHint,
  KEY.statusConnectingHint,
  KEY.statusConnectedHint,
  KEY.statusFailedHint,
] as const

describe('内容面覆盖', () => {
  it('每个词条都归属某个界面分支（没有未登记的键）', () => {
    expect(DECLARED_KEYS).toEqual(new Set(Object.values(KEY)))
  })

  it('状态兜底句不含粘贴 / 配置原文 / 配置 JSON 及英文对应词（两侧锁步）', () => {
    for (const [name, dict] of Object.entries(DICTS)) {
      for (const key of STATUS_HINT_KEYS) {
        const value = (dict as Record<string, string>)[key]!.toLowerCase()
        for (const term of BANNED_STATUS_TERMS) {
          expect(value, `${name}:${key} 出现禁用词「${term}」`).not.toContain(term)
        }
      }
    }
  })

  it('假态说明键 hintEnabledOff 两侧各一份：讲清未注册给模型的后果与打开保存的恢复动作', () => {
    expect(zh[KEY.hintEnabledOff]).toContain('未注册给模型')
    expect(zh[KEY.hintEnabledOff]).toContain('打开启用字段并保存')
    expect(en[KEY.hintEnabledOff]).toContain('not registered with the model')
    expect(en[KEY.hintEnabledOff]).toContain('save to restore')
    expect(zh[KEY.hintEnabledOff], '假态与常态两句不得相同').not.toBe(zh[KEY.hintEnabled])
    expect(en[KEY.hintEnabledOff], '假态与常态两句不得相同').not.toBe(en[KEY.hintEnabled])
  })

  it('失败描述句两条模板各一份：中英文逐字、占位符只有 stage 与 message、超时语只在超时模板', () => {
    expect(zh[KEY.testFailedSentence]).toBe('测试失败 · {stage} · {message} — 先启动 Open Design，再重试。')
    expect(zh[KEY.testFailedTimeoutSentence]).toBe(
      '测试失败 · {stage} · 等待超时 · {message} — 先启动 Open Design，再重试。',
    )
    expect(en[KEY.testFailedSentence]).toBe('Test failed · {stage} · {message} — start Open Design first, then retry.')
    expect(en[KEY.testFailedTimeoutSentence]).toBe(
      'Test failed · {stage} · Timed out · {message} — start Open Design first, then retry.',
    )
    for (const [name, dict] of Object.entries(DICTS)) {
      for (const key of [KEY.testFailedSentence, KEY.testFailedTimeoutSentence]) {
        expect(placeholdersOf((dict as Record<string, string>)[key]!), `${name}:${key} 的占位符集合`).toEqual([
          'message',
          'stage',
        ])
      }
    }
    expect(zh[KEY.testFailedSentence], '非超时模板不得含超时语').not.toContain('等待超时')
    expect(zh[KEY.testFailedTimeoutSentence]).toContain('等待超时')
    expect(en[KEY.testFailedSentence], '非超时模板不得含超时语').not.toContain('Timed out')
    expect(en[KEY.testFailedTimeoutSentence]).toContain('Timed out')
  })

  it('旧失败标题 / 失败正文 / 超时拼接键已从 KEY 与两侧字典移除', () => {
    const keyNames = new Set(Object.keys(KEY))
    const zhKeys = new Set(Object.keys(zh))
    const enKeys = new Set(Object.keys(en))
    for (const name of ['testFailedTitle', 'testFailedBody', 'testTimedOut']) {
      expect(keyNames.has(name), `KEY 仍含旧键 ${name}`).toBe(false)
      expect(zhKeys.has(name), `zh 仍含旧字典项 ${name}`).toBe(false)
      expect(enKeys.has(name), `en 仍含旧字典项 ${name}`).toBe(false)
    }
  })

  it('旧入口 / 旧徽章 / 原文 / 端点 / 同步的字典键已移除且两侧锁步', () => {
    const removed = [
      'statusIdle',
      'statusDisabled',
      'statusUnparsed',
      'statusConnecting',
      'statusConnected',
      'statusFailed',
      'statusConnectedSummary',
      'statusUnparsedInvalidJson',
      'statusUnparsedMissingServers',
      'statusUnparsedMissingEntry',
      'statusUnparsedInvalidField',
      'buttonSync',
      'syncTitle',
      'testHint',
      'endpointSummary',
      'endpointAbsent',
      'labelConfigJson',
      'hintPaste',
      'hintSync',
      'errorPrefix',
      'testRunningHint',
      'testMore',
      'testEndpointSuccess',
      'errorNoConfig',
      'errorUnparsed',
    ]
    const removedLocaleKeys = removed.map((name) => (name === 'statusIdle' ? 'settings.status.idle' : name))
    const keyNames = new Set(Object.keys(KEY))
    const zhKeys = new Set(Object.keys(zh))
    const enKeys = new Set(Object.keys(en))
    for (let index = 0; index < removed.length; index += 1) {
      const name = removed[index]!
      const localeKey = removedLocaleKeys[index]!
      expect(keyNames.has(name), `KEY 仍含旧键 ${name}`).toBe(false)
      expect(zhKeys.has(localeKey), `zh 仍含旧字典项 ${localeKey}`).toBe(false)
      expect(enKeys.has(localeKey), `en 仍含旧字典项 ${localeKey}`).toBe(false)
    }
  })
})
