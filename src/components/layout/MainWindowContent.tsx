import { cn } from '@/lib/utils'
import { AgentDashboard } from '@/components/agent/AgentDashboard'
import { ProjectArchive } from '@/components/projects/ProjectArchive'
import { useAgentStore } from '@/store/agent-store'

interface MainWindowContentProps {
  children?: React.ReactNode
  className?: string
}

export function MainWindowContent({
  children,
  className,
}: MainWindowContentProps) {
  const mainView = useAgentStore(state => state.mainView)

  if (children) {
    return (
      <div className={cn('flex h-full flex-col bg-background', className)}>
        {children}
      </div>
    )
  }

  return (
    <div className={cn('flex h-full flex-col bg-background', className)}>
      {mainView === 'archive' ? <ProjectArchive /> : <AgentDashboard />}
    </div>
  )
}