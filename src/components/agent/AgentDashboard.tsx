import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { openUrl } from '@tauri-apps/plugin-opener'
import { commands, unwrapResult } from '@/lib/tauri-bindings'
import { copyText } from '@/lib/copy-text'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { useAgentStore } from '@/store/agent-store'
import { isTauriRuntime, TAURI_REQUIRED_MSG } from '@/lib/tauri-runtime'

type AgentStatus = {
  running: boolean
  port: number
  hostname: string
  tailscale_ip: string | null
  tailscale_dns: string | null
  serve_https_url: string | null
  pwa_url: string | null
  token: string
  roots: string[]
  bind_addresses: string[]
  health_url: string
  local_health_url: string
}

type FileEntry = {
  name: string
  path: string
  is_dir: boolean
  size_bytes: number | null
}

type CommandResult = {
  stdout: string
  stderr: string
  exit_code: number
}

type TabId = 'overview' | 'files' | 'shell'

export function AgentDashboard() {
  const { dashboardTab, setDashboardTab, selectedProjectPath } = useAgentStore()
  const tab = dashboardTab as TabId
  const setTab = setDashboardTab
  const [status, setStatus] = useState<AgentStatus | null>(null)
  const [files, setFiles] = useState<FileEntry[]>([])
  const [currentPath, setCurrentPath] = useState('')
  const [shellCommand, setShellCommand] = useState('Get-Location')
  const [shellOutput, setShellOutput] = useState('')
  const [loading, setLoading] = useState(false)

  const refreshStatus = useCallback(async () => {
    if (!isTauriRuntime()) return
    const result = await commands.getAgentStatus()
    if (result.status === 'ok') {
      setStatus(result.data)
    } else {
      toast.error(String(result.error))
    }
  }, [])

  const loadFiles = useCallback(async (path: string) => {
    if (!isTauriRuntime()) return
    setLoading(true)
    try {
      const entries = unwrapResult(await commands.listAgentFiles(path || null))
      setFiles(entries)
      setCurrentPath(path)
    } catch (error) {
      toast.error(String(error))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refreshStatus()
    void loadFiles('')
  }, [refreshStatus, loadFiles])

  useEffect(() => {
    if (!isTauriRuntime()) return
    const timer = window.setInterval(() => {
      void refreshStatus()
    }, 30_000)
    return () => window.clearInterval(timer)
  }, [refreshStatus])

  useEffect(() => {
    if (selectedProjectPath) {
      void loadFiles(selectedProjectPath)
    }
  }, [selectedProjectPath, loadFiles])

  const copyToken = async () => {
    if (!status?.token) return
    await copyText('Token', status.token)
  }

  const regenerateToken = async () => {
    const result = await commands.regenerateAgentToken()
    if (result.status === 'ok') {
      setStatus(result.data)
      toast.success('Nový token vygenerovaný — prihlás sa znova v PWA')
    } else {
      toast.error(String(result.error))
    }
  }

  const runShell = async () => {
    setLoading(true)
    try {
      const result = unwrapResult(
        await commands.runAgentCommand(shellCommand)
      ) as CommandResult
      const output = [result.stdout, result.stderr]
        .filter(Boolean)
        .join('\n')
        .trim()
      setShellOutput(
        output || `(exit ${result.exit_code})`
      )
    } catch (error) {
      toast.error(String(error))
    } finally {
      setLoading(false)
    }
  }

  const openEntry = (entry: FileEntry) => {
    if (entry.is_dir) {
      void loadFiles(entry.path)
    }
  }

  const goUp = () => {
    if (!currentPath) return
    const parts = currentPath.split(/[\\/]/).filter(Boolean)
    parts.pop()
    const parent =
      currentPath.includes(':') && parts.length === 1
        ? `${parts[0]}\\`
        : parts.join('\\')
    void loadFiles(parent)
  }

  if (!isTauriRuntime()) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <p className="max-w-md text-center text-sm text-muted-foreground">
          {TAURI_REQUIRED_MSG}
        </p>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-hidden p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Workstation Agent</h1>
          <p className="text-sm text-muted-foreground">
            Tailscale + Dev Workstation control plane
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => void refreshStatus()}
          >
            Obnoviť
          </Button>
          {(['overview', 'files', 'shell'] as TabId[]).map(id => (
            <Button
              key={id}
              variant={tab === id ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTab(id)}
            >
              {id}
            </Button>
          ))}
        </div>
      </div>

      {tab === 'overview' && status && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Stav agenta</CardTitle>
              <CardDescription>HTTP API pre remote PWA / AI</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span>Hostname</span>
                <Badge variant="secondary">{status.hostname}</Badge>
              </div>
              <div className="flex justify-between">
                <span>Port</span>
                <span>{status.port}</span>
              </div>
              <div className="flex justify-between">
                <span>Tailscale IP</span>
                <span>{status.tailscale_ip ?? 'nedostupne'}</span>
              </div>
              <div className="flex justify-between">
                <span>Tailscale DNS</span>
                <span className="font-mono text-xs">
                  {status.tailscale_dns ?? 'nedostupne'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>HTTPS Serve</span>
                <div className="flex items-center gap-1">
                  <span className="font-mono text-xs">
                    {status.serve_https_url ?? 'nastav setup-tailscale-serve.ps1'}
                  </span>
                  {status.serve_https_url && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 px-2 text-xs"
                      onClick={() =>
                        void copyText('HTTPS URL', status.serve_https_url!)
                      }
                    >
                      Kopírovať
                    </Button>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>PWA URL</span>
                <div className="flex items-center gap-1">
                  <span className="font-mono text-xs">
                    {status.pwa_url ?? 'po Vercel deploy'}
                  </span>
                  {status.pwa_url && (
                    <>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 px-2 text-xs"
                        onClick={() => void copyText('PWA URL', status.pwa_url!)}
                      >
                        Kopírovať
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 px-2 text-xs"
                        onClick={() => void openUrl(status.pwa_url!)}
                      >
                        Otvoriť
                      </Button>
                    </>
                  )}
                </div>
              </div>
              <div className="flex justify-between">
                <span>Bind</span>
                <span className="font-mono text-xs">
                  {status.bind_addresses.join(', ')}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Health (Tailscale)</span>
                <span className="font-mono text-xs">{status.health_url}/health</span>
              </div>
              <div className="flex justify-between">
                <span>Health (local)</span>
                <span className="font-mono text-xs">
                  {status.local_health_url}/health
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Auth token</CardTitle>
              <CardDescription>
                Posli v hlavicke Authorization: Bearer &lt;token&gt;
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input
                id="agent-auth-token"
                name="agent-auth-token"
                readOnly
                value={status.token}
                autoComplete="off"
                className="font-mono text-xs"
              />
              <div className="flex gap-2">
                <Button size="sm" onClick={() => void copyToken()}>
                  Kopirovat token
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void regenerateToken()}
                >
                  Novy token
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>Chranene roots</CardTitle>
              <CardDescription>
                Pristup len do tychto priecinkov (files API + shell cwd)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 font-mono text-xs">
              {status.roots.map(root => (
                <div key={root}>{root}</div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'files' && (
        <Card className="flex min-h-0 flex-1 flex-col">
          <CardHeader>
            <CardTitle>Súbory</CardTitle>
            <CardDescription className="font-mono text-xs">
              {currentPath || 'roots'}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex min-h-0 flex-1 flex-col gap-3">
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={!currentPath}
                onClick={goUp}
              >
                Hore
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => void loadFiles(currentPath)}
              >
                Obnovit
              </Button>
            </div>
            <ScrollArea className="h-[420px] rounded-md border">
              <div className="divide-y">
                {files.map(entry => (
                  <button
                    key={entry.path}
                    type="button"
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-muted/50"
                    onClick={() => openEntry(entry)}
                  >
                    <span>
                      {entry.is_dir ? '📁' : '📄'} {entry.name}
                    </span>
                    {entry.size_bytes != null && (
                      <span className="text-xs text-muted-foreground">
                        {entry.size_bytes} B
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {tab === 'shell' && (
        <Card className="flex min-h-0 flex-1 flex-col">
          <CardHeader>
            <CardTitle>Shell (allowlist)</CardTitle>
            <CardDescription>
              git, pnpm, npm, docker, tailscale, dir, wsl, pwsh...
            </CardDescription>
          </CardHeader>
          <CardContent className="flex min-h-0 flex-1 flex-col gap-3">
            <div className="flex gap-2">
              <Input
                id="agent-shell-command"
                name="agent-shell-command"
                value={shellCommand}
                onChange={e => setShellCommand(e.target.value)}
                autoComplete="off"
                spellCheck={false}
                className="font-mono text-sm"
              />
              <Button disabled={loading} onClick={() => void runShell()}>
                Spustit
              </Button>
            </div>
            <Separator />
            <ScrollArea className="h-[420px] rounded-md border bg-muted/20 p-3">
              <pre className="whitespace-pre-wrap font-mono text-xs">
                {shellOutput || 'Vystup shellu...'}
              </pre>
            </ScrollArea>
          </CardContent>
        </Card>
      )}
    </div>
  )
}