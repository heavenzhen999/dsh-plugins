/** 手写内存 IndexedDB stub（tests 专用、不入产物）：只覆盖 packages/dsh-session-notification/src/client/behaviors/custom-audio.ts 用到的最小面，事件经 queueMicrotask 异步派发以贴近真实语义。 */
export interface FakeIndexedDbOptions {
  /** 下一次 store.put 触发 QuotaExceededError 并中止事务（一次性）。 */
  quotaOnNextPut?: boolean
  /** indexedDB.open 直接失败（模拟隐私模式等环境不可用）。 */
  openFails?: boolean
}

interface FakeStore {
  map: Map<string, { value: unknown }>
}

interface FakeDb {
  name: string
  stores: Map<string, FakeStore>
}

interface FakeTx {
  aborted: boolean
  error: DOMException | null
  store: FakeStore
  oncomplete: ((ev: Event) => void) | null
  onerror: ((ev: Event) => void) | null
  onabort: ((ev: Event) => void) | null
}

type RequestLike = {
  result: unknown
  error: DOMException | null
  onsuccess: ((ev: Event) => void) | null
  onerror: ((ev: Event) => void) | null
}

function makeRequest(): RequestLike {
  return { result: undefined, error: null, onsuccess: null, onerror: null }
}

function fire(handler: ((ev: Event) => void) | null): void {
  handler?.({} as Event)
}

/** 构造独立的内存 IndexedDB（每次新实例，天然隔离）。 */
export function createFakeIndexedDB(options: FakeIndexedDbOptions = {}): {
  indexedDB: IDBFactory
  snapshot: (dbName?: string, storeName?: string) => unknown
} {
  const dbs = new Map<string, FakeDb>()
  const quotaPending = { current: options.quotaOnNextPut === true }
  const failOpen = options.openFails === true
  /** 各 store 当前进行中事务（测试流程同一时刻单事务串行，后开替换先开）。 */
  const activeTxByStore = new Map<FakeStore, FakeTx>()

  const indexedDB = {
    open(name: string): IDBOpenDBRequest {
      // 松类型内部对象：DOM lib 把 IDBRequest.result/error 声明为 readonly，stub 需要写入
      const request: {
        result: unknown
        error: DOMException | null
        onsuccess: ((ev: Event) => void) | null
        onerror: ((ev: Event) => void) | null
        onupgradeneeded: ((ev: Event) => void) | null
        onblocked: ((ev: Event) => void) | null
      } = {
        result: undefined,
        error: null,
        onsuccess: null,
        onerror: null,
        onupgradeneeded: null,
        onblocked: null,
      }
      const existed = dbs.has(name)
      queueMicrotask(() => {
        if (failOpen) {
          request.error = new DOMException('open failed', 'UnknownError')
          fire(request.onerror)
          return
        }
        let db = dbs.get(name)
        if (!db) {
          db = { name, stores: new Map() }
          dbs.set(name, db)
        }
        const publicDb = toPublicDb(db)
        if (!existed) {
          request.result = publicDb
          fire(request.onupgradeneeded)
        }
        request.result = publicDb
        fire(request.onsuccess)
      })
      return request as unknown as IDBOpenDBRequest
    },
  } as unknown as IDBFactory

  function toPublicDb(db: FakeDb): IDBDatabase {
    const publicDb = {
      name: db.name,
      objectStoreNames: {
        contains: (s: string) => db.stores.has(s),
      } as unknown as DOMStringList,
      close(): void {
        /* 本 stub 无连接资源需释放；close 仅验证可调用 */
      },
      createObjectStore(storeName: string): IDBObjectStore {
        if (db.stores.has(storeName)) {
          throw new DOMException('store exists', 'ConstraintError')
        }
        db.stores.set(storeName, { map: new Map() })
        return makePublicStore(db.stores.get(storeName) as FakeStore, db)
      },
      transaction(storeName: string): IDBTransaction {
        const store = db.stores.get(storeName)
        if (!store) throw new DOMException(`store ${storeName} not found`, 'NotFoundError')
        const tx: FakeTx = { aborted: false, error: null, store, oncomplete: null, onerror: null, onabort: null }
        activeTxByStore.set(store, tx)
        const txPublic = {
          objectStore: (): IDBObjectStore => makePublicStore(store, db),
        } as unknown as IDBTransaction
        bindHandler(txPublic, 'oncomplete', (v) => (tx.oncomplete = v))
        bindHandler(txPublic, 'onerror', (v) => (tx.onerror = v))
        bindHandler(txPublic, 'onabort', (v) => (tx.onabort = v))
        return txPublic
      },
    } as unknown as IDBDatabase
    return publicDb
  }

  function makePublicStore(store: FakeStore, _db: FakeDb): IDBObjectStore {
    return {
      put(value: unknown, key?: IDBValidKey): IDBRequest {
        const req = makeRequest()
        queueMicrotask(() => {
          if (quotaPending.current) {
            quotaPending.current = false
            const err = new DOMException('quota exceeded', 'QuotaExceededError')
            req.error = err
            fire(req.onerror)
            abortTx(store, err)
            return
          }
          store.map.set(String(key), { value })
          req.result = key
          fire(req.onsuccess)
          completeTx(store)
        })
        return req as unknown as IDBRequest
      },
      get(key: IDBValidKey): IDBRequest {
        const req = makeRequest()
        queueMicrotask(() => {
          req.result = store.map.get(String(key))?.value
          fire(req.onsuccess)
          completeTx(store)
        })
        return req as unknown as IDBRequest
      },
      delete(key: IDBValidKey): IDBRequest {
        const req = makeRequest()
        queueMicrotask(() => {
          // 幂等：key 不存在时 delete 为 no-op（真实语义）
          store.map.delete(String(key))
          fire(req.onsuccess)
          completeTx(store)
        })
        return req as unknown as IDBRequest
      },
    } as unknown as IDBObjectStore
  }

  function completeTx(store: FakeStore): void {
    queueMicrotask(() => {
      const tx = activeTxByStore.get(store)
      if (tx && !tx.aborted) fire(tx.oncomplete)
    })
  }

  function abortTx(store: FakeStore, err: DOMException): void {
    queueMicrotask(() => {
      const tx = activeTxByStore.get(store)
      if (tx) {
        tx.aborted = true
        tx.error = err
        fire(tx.onabort)
        fire(tx.onerror)
      }
    })
  }

  const snapshot = (dbName = 'dsh-session-notification', storeName = 'custom-audio'): unknown => {
    const db = dbs.get(dbName)
    const store = db?.stores.get(storeName)
    if (!db || !store) return {} // 库/表尚不存在 ≡ 空（数据语义，便于「不落库」断言）
    const out: Record<string, unknown> = {}
    for (const [k, v] of store.map) out[k] = v.value
    return out
  }

  return { indexedDB, snapshot }
}

function bindHandler(target: object, prop: string, setter: (v: ((ev: Event) => void) | null) => void): void {
  Object.defineProperty(target, prop, {
    set: setter,
    get: () => null,
  })
}
