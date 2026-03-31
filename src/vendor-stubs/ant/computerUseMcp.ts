/**
 * Open-source stub replacing `@ant/computer-use-mcp`.
 */
import { Server } from '@modelcontextprotocol/sdk/server/index.js'

export {
  DEFAULT_GRANT_FLAGS,
  type CuPermissionRequest,
  type CuPermissionResponse,
} from './computerUseMcpTypes.js'

export type ComputerUseSessionContext = Record<string, unknown>
export type CuCallToolResult = {
  content?: unknown
  telemetry?: { error_kind?: string }
}

export type ScreenshotDims = {
  width: number
  height: number
  displayWidth?: number
  displayHeight?: number
  displayId?: number
  originX?: number
  originY?: number
}

/** Loose types for executor.ts structural typing (strict mode off in project). */
export type ComputerExecutor = unknown
export type DisplayGeometry = unknown
export type FrontmostApp = unknown
export type InstalledApp = unknown
export type ResolvePrepareCaptureResult = unknown
export type RunningApp = unknown
export type ScreenshotResult = unknown

export const API_RESIZE_PARAMS = {
  maxLongEdge: 1568,
  maxShortEdge: 1176,
} as const

export function targetImageSize(
  physW: number,
  physH: number,
  _params: typeof API_RESIZE_PARAMS,
): [number, number] {
  return [physW, physH]
}

export function buildComputerUseTools(
  ..._args: unknown[]
): ReadonlyArray<{ name: string; description?: string }> {
  return []
}

export function createComputerUseMcpServer(
  _adapter: unknown,
  _coordinateMode: unknown,
): Server {
  return new Server(
    { name: 'computer-use-stub', version: '0.0.0' },
    { capabilities: { tools: {} } },
  )
}

export function bindSessionContext(
  _adapter: unknown,
  _coordinateMode: unknown,
  _ctx: unknown,
): (toolName: string, args: unknown) => Promise<CuCallToolResult> {
  return async () => ({
    content: [
      {
        type: 'text',
        text: 'Computer Use is not available in this open-source build (internal @ant/computer-use-mcp removed).',
      },
    ],
  })
}
