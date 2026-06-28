import type { DevProject, ProjectKind } from '@/lib/tauri-bindings'

export const KIND_ORDER: ProjectKind[] = [
  'tauri',
  'react',
  'web',
  'node',
  'rust',
  'python',
  'docker',
  'folder',
]

export const KIND_LABELS: Record<ProjectKind, string> = {
  tauri: 'Tauri aplikácie',
  react: 'React / Vite',
  node: 'Node.js',
  rust: 'Rust',
  python: 'Python',
  docker: 'Docker',
  web: 'Web / PWA',
  folder: 'Ostatné / Git',
}

export const COLLECTION_LABELS: Record<string, string> = {
  'C:\\Dev': 'C:\\Dev — hlavný workspace',
  'lenovo-projekty-win11/folders': 'Lenovo — archív projektov',
}

export function collectionLabel(collection: string): string {
  return COLLECTION_LABELS[collection] ?? collection
}

export type ProjectKindGroup = {
  kind: ProjectKind
  label: string
  projects: DevProject[]
}

export type ProjectCollectionGroup = {
  collection: string
  label: string
  total: number
  kinds: ProjectKindGroup[]
}

export function groupProjectsByCollectionAndKind(
  projects: DevProject[]
): ProjectCollectionGroup[] {
  const byCollection = new Map<string, DevProject[]>()

  for (const project of projects) {
    const key = project.collection ?? 'C:\\Dev'
    const list = byCollection.get(key) ?? []
    list.push(project)
    byCollection.set(key, list)
  }

  return Array.from(byCollection.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([collection, items]) => {
      const byKind = new Map<ProjectKind, DevProject[]>()
      for (const project of items) {
        const list = byKind.get(project.kind) ?? []
        list.push(project)
        byKind.set(project.kind, list)
      }

      const kinds = KIND_ORDER.filter(kind => byKind.has(kind)).map(kind => ({
        kind,
        label: KIND_LABELS[kind],
        projects: (byKind.get(kind) ?? []).sort((a, b) =>
          a.name.localeCompare(b.name, 'sk')
        ),
      }))

      return {
        collection,
        label: collectionLabel(collection),
        total: items.length,
        kinds,
      }
    })
}

export function countByKind(projects: DevProject[]): Record<ProjectKind, number> {
  const counts = Object.fromEntries(
    KIND_ORDER.map(k => [k, 0])
  ) as Record<ProjectKind, number>

  for (const p of projects) {
    counts[p.kind] += 1
  }
  return counts
}