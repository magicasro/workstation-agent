import { ProjectRail } from '@/components/projects/ProjectRail'
import { cn } from '@/lib/utils'

interface LeftSideBarProps {
  className?: string
}

export function LeftSideBar({ className }: LeftSideBarProps) {
  return (
    <div
      className={cn(
        'flex h-full w-full flex-col border-r bg-background',
        className
      )}
    >
      <ProjectRail />
    </div>
  )
}