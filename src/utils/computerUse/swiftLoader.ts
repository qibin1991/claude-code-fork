import type { ComputerUseAPI } from '@ant/computer-use-swift'

/**
 * `@ant/computer-use-swift` is a native macOS module; not shipped in open-source builds.
 */
export function requireComputerUseSwift(): ComputerUseAPI {
  throw new Error(
    '@ant/computer-use-swift is not available in this open-source build.',
  )
}

export type { ComputerUseAPI }
