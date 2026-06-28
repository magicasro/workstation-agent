import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { useAgentStore } from '@/store/agent-store'
import { cn } from '@/lib/utils'
import { ProjectIcon } from './ProjectIcons'

function AgentHomeButton() {
  const { mainView, openAgentOverview } = useAgentStore()
  const active = mainView === 'agent'

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className={cn('project-rail-btn', active && 'project-rail-btn-active')}
          onClick={() => openAgentOverview()}
          aria-label="Workstation Agent"
          aria-current={active ? 'page' : undefined}
        >
          <span className="project-rail-mark" aria-hidden />
        </button>
      </TooltipTrigger>
      <TooltipContent side="right">Agent</TooltipContent>
    </Tooltip>
  )
}

function FoldersButton() {
  const { mainView, openArchive } = useAgentStore()
  const active = mainView === 'archive'

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className={cn('project-rail-btn', active && 'project-rail-btn-active')}
          onClick={() => openArchive()}
          aria-label="Projektový archív"
          aria-current={active ? 'page' : undefined}
        >
          <span className="project-rail-icon-wrap">
            <ProjectIcon kind="folder" className="h-5 w-5" />
          </span>
        </button>
      </TooltipTrigger>
      <TooltipContent side="right">Projekty (C:\Dev)</TooltipContent>
    </Tooltip>
  )
}

export function ProjectRail() {
  return (
    <div className="flex h-full w-full flex-col items-center gap-2 py-3">
      <AgentHomeButton />
      <FoldersButton />
    </div>
  )
}