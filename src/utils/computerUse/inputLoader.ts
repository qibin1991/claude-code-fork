import type {
  ComputerUseInput,
  ComputerUseInputAPI,
} from '@ant/computer-use-input'
import input from '@ant/computer-use-input'

let cached: ComputerUseInputAPI | undefined

/**
 * `@ant/computer-use-input` is a native stack; OSS stub sets `isSupported: false`.
 */
export function requireComputerUseInput(): ComputerUseInputAPI {
  if (cached) return cached
  const mod = input as ComputerUseInput
  if (!mod.isSupported) {
    throw new Error(
      '@ant/computer-use-input is not available in this open-source build.',
    )
  }
  return (cached = mod as ComputerUseInputAPI)
}
