/**
 * Minimal types replacing `@ant/computer-use-mcp/types` for open-source builds.
 */

export type CoordinateMode = 'pixels' | 'fraction'

export type CuSubGates = {
  enabled?: boolean
  pixelValidation?: boolean
  clipboardPasteMultiline?: boolean
  mouseAnimation?: boolean
  hideBeforeAction?: boolean
  autoTargetDisplay?: boolean
  clipboardGuard?: boolean
  coordinateMode?: CoordinateMode
}

export type CuPermissionRequest = {
  apps?: ReadonlyArray<{ bundleId: string; name?: string }>
  tccState?: {
    accessibility: boolean
    screenRecording: boolean
  }
  [k: string]: unknown
}

export type CuPermissionResponse = {
  granted: ReadonlyArray<unknown>
  denied: ReadonlyArray<unknown>
  flags: {
    clipboardRead: boolean
    clipboardWrite: boolean
    systemKeyCombos: boolean
  }
}

export const DEFAULT_GRANT_FLAGS = {
  clipboardRead: false,
  clipboardWrite: false,
  systemKeyCombos: false,
} as const

export type Logger = {
  silly: (m: string, ...a: unknown[]) => void
  debug: (m: string, ...a: unknown[]) => void
  info: (m: string, ...a: unknown[]) => void
  warn: (m: string, ...a: unknown[]) => void
  error: (m: string, ...a: unknown[]) => void
}

/** Structural subset used by hostAdapter.ts */
export type ComputerUseHostAdapter = {
  serverName: string
  logger: Logger
  executor: unknown
  ensureOsPermissions: () => Promise<{ granted: boolean }>
  isDisabled: () => boolean
  getSubGates: () => CuSubGates
  getAutoUnhideEnabled: () => boolean
  cropRawPatch: () => null
}
