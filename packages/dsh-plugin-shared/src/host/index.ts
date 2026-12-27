/**
 * `@heavenzhen999/dsh-plugin-shared` host 入口的主机面 barrel。
 *
 * @module dsh-plugin-shared/host
 */
export { isIPv4Loopback, isLoopbackAddress, isLoopbackHostname, isTrustedRequest } from './routes/loopback.ts'
export {
  JSON_BODY_MAX_BYTES,
  JSON_HEADERS,
  readJsonBody,
  writeBytes,
  writeEmpty,
  writeJson,
  type ResponseSink,
} from './routes/http.ts'
export { fmt, trimmedText } from './i18n/text.ts'
export {
  createRouteErrorWriter,
  guardRoute,
  readObjectBody,
  writeErrorEnvelope,
  type RouteErrorStatusTable,
  type RouteErrorWriter,
  type RouteGuardOptions,
} from './routes/route-face.ts'
export {
  AtomicWriteError,
  isDirectoryPath,
  writeFileAtomic,
  writeFileAtomicSync,
  type AtomicWriteOptions,
  type AtomicWriteStage,
} from './behaviors/fs.ts'
export { DSH_HOME_DIR_NAME, DSH_HOME_ENV, expandTildePath, resolveDshHome } from './behaviors/dsh-home.ts'
export {
  messageOf,
  openErrorMessage,
  worktreeErrorMessage,
  errorHttp,
  type ErrorLike,
  type ErrorDetailLike,
} from './i18n/error-message.ts'
