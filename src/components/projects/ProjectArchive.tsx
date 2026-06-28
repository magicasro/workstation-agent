import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { revealItemInDir } from '@tauri-apps/plugin-opener'
import { Copy, FolderOpen } from 'lucide-react'
import { commands, type DevProject, type ProjectKind } from '@/lib/tauri-bindings'
import { useAgentStore } from '@/store/agent-store'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { copyText } from '@/lib/copy-text'
import { ProjectIcon, projectInitials } from './ProjectIcons'
import { isTauriRuntime, TAURI_REQUIRED_MSG } from '@/lib/tauri-runtime'
import {
  countByKind,
  groupProjectsByCollectionAndKind,
  KIND_LABELS,
  KIND_ORDER,
  type ProjectKindGroup,
} from './project-categories'

function ProjectCard({ project }: { project: DevProject }) {
  const openProject = useAgentStore(state => state.openProject)

  return (
    <div className="project-archive-card group">
      <button
        type="button"
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
        onClick={() => openProject(project.path)}
      >
        <div className="project-archive-card-icon">
          <ProjectIcon kind={project.kind} className="h-7 w-7" />
          <span className="project-archive-initials mono" aria-hidden>
            {projectInitials(project.name)}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium tracking-tight">{project.name}</p>
          <p className="truncate font-mono text-[11px] text-muted-foreground">
            {project.path}
          </p>
        </div>
      </button>
      <div className="flex shrink-0 items-center gap-1">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="h-7 w-7 opacity-0 transition-opacity group-hover:opacity-100"
          title="Kopírovať cestu"
          onClick={() => void copyText('Cesta', project.path)}
        >
          <Copy className="h-3.5 w-3.5" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="h-7 w-7 opacity-0 transition-opacity group-hover:opacity-100"
          title="Otvoriť v Exploreri"
          onClick={() => void revealItemInDir(project.path)}
        >
          <FolderOpen className="h-3.5 w-3.5" />
        </Button>
        <Badge variant="secondary" className="text-[10px]">
          {KIND_LABELS[project.kind].split(' ')[0]}
        </Badge>
      </div>
    </div>
  )
}

function KindSection({ group }: { group: ProjectKindGroup }) {
  return (
    <div className="project-kind-section">
      <h3 className="project-kind-title">
        <ProjectIcon kind={group.kind} className="h-4 w-4" />
        <span>{group.label}</span>
        <span className="text-muted-foreground">({group.projects.length})</span>
      </h3>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {group.projects.map(project => (
          <ProjectCard key={project.path} project={project} />
        ))}
      </div>
    </div>
  )
}

export function ProjectArchive() {
  const [projects, setProjects] = useState<DevProject[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [activeKind, setActiveKind] = useState<ProjectKind | 'all'>('all')

  const loadProjects = useCallback(async () => {
    if (!isTauriRuntime()) return
    setLoading(true)
    try {
      const result = await commands.listDevProjects()
      if (result.status === 'ok') {
        setProjects(result.data)
      } else {
        toast.error(String(result.error))
      }
    } catch (error) {
      toast.error(String(error))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadProjects()
  }, [loadProjects])

  const filtered = useMemo(() => {
    let list = projects
    const q = query.trim().toLowerCase()
    if (q) {
      list = list.filter(
        p =>
          p.name.toLowerCase().includes(q) ||
          p.path.toLowerCase().includes(q) ||
          p.kind.includes(q) ||
          (p.collection ?? '').toLowerCase().includes(q)
      )
    }
    if (activeKind !== 'all') {
      list = list.filter(p => p.kind === activeKind)
    }
    return list
  }, [projects, query, activeKind])

  const grouped = useMemo(
    () => groupProjectsByCollectionAndKind(filtered),
    [filtered]
  )

  const kindCounts = useMemo(() => countByKind(projects), [projects])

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
    <div className="flex h-full flex-col overflow-hidden">
      <header className="shrink-0 border-b px-6 py-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Projektový archív
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Projekty zoskupené podľa umiestnenia a typu
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Hľadať projekt…"
              className="project-archive-search"
              spellCheck={false}
            />
            <Button
              size="sm"
              variant="outline"
              onClick={() => void loadProjects()}
              disabled={loading}
            >
              {loading ? 'Načítavam…' : 'Obnoviť'}
            </Button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            className={`category-chip ${activeKind === 'all' ? 'active' : ''}`}
            onClick={() => setActiveKind('all')}
          >
            Všetko ({projects.length})
          </button>
          {KIND_ORDER.filter(kind => kindCounts[kind] > 0).map(kind => (
            <button
              key={kind}
              type="button"
              className={`category-chip ${activeKind === kind ? 'active' : ''}`}
              onClick={() => setActiveKind(kind)}
            >
              <ProjectIcon kind={kind} className="h-3.5 w-3.5" />
              {KIND_LABELS[kind].split(' ')[0]} ({kindCounts[kind]})
            </button>
          ))}
        </div>

        <p className="mt-3 text-xs text-muted-foreground">
          {loading
            ? 'Skenujem priečinky…'
            : `${filtered.length} projektov v ${grouped.length} kolekciách`}
        </p>
      </header>

      <ScrollArea className="min-h-0 flex-1">
        <div className="px-6 py-5">
          {loading && projects.length === 0 && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="project-archive-card animate-pulse opacity-40"
                  aria-hidden
                />
              ))}
            </div>
          )}

          {!loading && filtered.length === 0 && (
            <p className="py-12 text-center text-sm text-muted-foreground">
              Žiadne projekty v tejto kategórii
            </p>
          )}

          {grouped.map(collection => (
            <section key={collection.collection} className="project-collection">
              <header className="project-collection-header">
                <h2 className="text-base font-semibold tracking-tight">
                  {collection.label}
                </h2>
                <Badge variant="outline" className="text-[10px]">
                  {collection.total} projektov · {collection.kinds.length}{' '}
                  kategórií
                </Badge>
              </header>

              <div className="space-y-8">
                {collection.kinds.map(kindGroup => (
                  <KindSection key={kindGroup.kind} group={kindGroup} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </ScrollArea>
    </div>
  )
}