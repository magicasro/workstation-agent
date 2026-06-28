import { isTauri } from '@tauri-apps/api/core'

export const TAURI_REQUIRED_MSG =
  'Tauri API nie je dostupné. Spusti aplikáciu cez: pnpm run tauri:dev'

export function isTauriRuntime(): boolean {
  if (typeof window === 'undefined') return false
  if (!isTauri()) return false
  const internals = (
    window as Window & {
      __TAURI_INTERNALS__?: { invoke?: unknown }
    }
  ).__TAURI_INTERNALS__
  return Boolean(internals?.invoke)
}

export function assertTauriRuntime(): void {
  if (!isTauriRuntime()) {
    throw new Error(TAURI_REQUIRED_MSG)
  }
}