import { isTauriRuntime, TAURI_REQUIRED_MSG } from '@/lib/tauri-runtime'

export function TauriRequiredBanner() {
  if (isTauriRuntime()) return null

  return (
    <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-center text-sm text-amber-200">
      {TAURI_REQUIRED_MSG}
      <span className="ml-2 font-mono text-xs opacity-80">
        (nie pnpm run dev v prehliadači)
      </span>
    </div>
  )
}