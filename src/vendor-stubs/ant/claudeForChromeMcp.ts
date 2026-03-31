/**
 * Open-source stub replacing Anthropic-internal `@ant/claude-for-chrome-mcp`.
 * Claude-in-Chrome in-process MCP is not available outside internal builds.
 */

export const BROWSER_TOOLS: ReadonlyArray<{ name: string; description?: string }> = []

export type PermissionMode =
  | 'ask'
  | 'skip_all_permission_checks'
  | 'follow_a_plan'

export type Logger = {
  info: (m: string, ...a: unknown[]) => void
  warn: (m: string, ...a: unknown[]) => void
  error: (m: string, ...a: unknown[]) => void
  debug: (m: string, ...a: unknown[]) => void
}

/** Satisfies structural use in claudeInChrome/mcpServer.ts */
export type ClaudeForChromeContext = Record<string, unknown>

export function createClaudeForChromeMcpServer(
  _ctx: ClaudeForChromeContext,
): { connect: (transport: unknown) => Promise<void> } {
  return {
    async connect() {
      throw new Error(
        'Claude in Chrome MCP is not available in this open-source build (internal @ant/claude-for-chrome-mcp removed).',
      )
    },
  }
}
