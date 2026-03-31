/**
 * Stub for `@ant/computer-use-input` — native input stack not shipped in OSS builds.
 */
export type ComputerUseInputAPI = Record<string, never>

export type ComputerUseInput = {
  isSupported: boolean
} & Record<string, unknown>

const stub: ComputerUseInput = {
  isSupported: false,
}

export default stub
