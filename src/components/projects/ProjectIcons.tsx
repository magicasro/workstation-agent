import type { ComponentType } from 'react'
import type { ProjectKind } from '@/lib/tauri-bindings'
import { cn } from '@/lib/utils'

type IconProps = { className?: string }

function IconTauri({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M8 14l4-6 4 6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconReact({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="2" fill="currentColor" />
      <ellipse cx="12" cy="12" rx="9" ry="3.5" stroke="currentColor" strokeWidth="1.2" />
      <ellipse
        cx="12"
        cy="12"
        rx="9"
        ry="3.5"
        stroke="currentColor"
        strokeWidth="1.2"
        transform="rotate(60 12 12)"
      />
      <ellipse
        cx="12"
        cy="12"
        rx="9"
        ry="3.5"
        stroke="currentColor"
        strokeWidth="1.2"
        transform="rotate(120 12 12)"
      />
    </svg>
  )
}

function IconNode({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconRust({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.4" />
      <path
        d="M8 15h8M12 9v6"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  )
}

function IconPython({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M9 5c-2 0-3 1-3 3v2h6V8H9Zm6 14c2 0 3-1 3-3v-2h-6v3h3Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <rect x="6" y="4" width="12" height="16" rx="3" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  )
}

function IconDocker({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 12h2v2H4v-2Zm3 0h2v2H7v-2Zm3 0h2v2h-2v-2Zm-6 3h2v2H4v-2Zm3 0h2v2H7v-2Zm3 0h2v2h-2v-2Zm3-3h2v2h-2v-2Zm3 0h2v2h-2v-2Z"
        fill="currentColor"
      />
      <path
        d="M3 15c2 2 5 3 9 3 4 0 7-2 8-5H3Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconWeb({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.4" />
      <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  )
}

function IconFolder({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 7.5A2 2 0 0 1 6 6h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8.5Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  )
}

const KIND_STYLES: Record<ProjectKind, string> = {
  tauri: 'text-orange-400',
  react: 'text-cyan-400',
  node: 'text-emerald-400',
  rust: 'text-amber-500',
  python: 'text-yellow-400',
  docker: 'text-blue-400',
  web: 'text-violet-400',
  folder: 'text-muted-foreground',
}

const KIND_ICONS: Record<ProjectKind, ComponentType<IconProps>> = {
  tauri: IconTauri,
  react: IconReact,
  node: IconNode,
  rust: IconRust,
  python: IconPython,
  docker: IconDocker,
  web: IconWeb,
  folder: IconFolder,
}

export function ProjectIcon({
  kind,
  className,
}: {
  kind: ProjectKind
  className?: string
}) {
  const Icon = KIND_ICONS[kind] ?? IconFolder
  return <Icon className={cn('h-5 w-5', KIND_STYLES[kind], className)} />
}

export function projectInitials(name: string) {
  const parts = name.replace(/[_-]/g, ' ').split(/\s+/).filter(Boolean)
  if (parts.length >= 2) {
    const a = parts[0]?.charAt(0) ?? ''
    const b = parts[1]?.charAt(0) ?? ''
    if (a && b) return (a + b).toUpperCase()
  }
  return name.slice(0, 2).toUpperCase()
}