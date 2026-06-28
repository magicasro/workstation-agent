import { describe, it, expect } from 'vitest'
import {
  groupProjectsByCollectionAndKind,
  countByKind,
  collectionLabel,
  KIND_ORDER,
} from './project-categories'
import type { DevProject } from '@/lib/tauri-bindings'

const sample: DevProject[] = [
  { name: 'workstation-agent', path: 'C:\\Dev\\workstation-agent', kind: 'tauri', collection: 'C:\\Dev' },
  { name: 'api-bot', path: 'C:\\Users\\magic\\Desktop\\Dev Workstation\\lenovo-projekty-win11\\folders\\api-bot', kind: 'node', collection: 'lenovo-projekty-win11/folders' },
  { name: 'zip-zalohy', path: 'C:\\Users\\magic\\Desktop\\Dev Workstation\\lenovo-projekty-win11\\folders\\zip-zalohy', kind: 'folder', collection: 'lenovo-projekty-win11/folders' },
]

describe('project-categories', () => {
  it('groups by collection then kind', () => {
    const groups = groupProjectsByCollectionAndKind(sample)
    expect(groups).toHaveLength(2)

    const devGroup = groups.find(g => g.collection === 'C:\\Dev')
    const lenovoGroup = groups.find(g => g.collection === 'lenovo-projekty-win11/folders')
    expect(devGroup).toBeDefined()
    expect(lenovoGroup).toBeDefined()
    expect(lenovoGroup?.total).toBe(2)
    expect(lenovoGroup?.kinds.map(k => k.kind)).toEqual(['node', 'folder'])
  })

  it('sorts projects within kind alphabetically', () => {
    const groups = groupProjectsByCollectionAndKind(sample)
    const lenovo = groups.find(g => g.collection === 'lenovo-projekty-win11/folders')
    const folderKind = lenovo?.kinds.find(k => k.kind === 'folder')
    expect(folderKind?.projects[0]?.name).toBe('zip-zalohy')
  })

  it('counts by kind', () => {
    const counts = countByKind(sample)
    expect(counts.tauri).toBe(1)
    expect(counts.node).toBe(1)
    expect(counts.folder).toBe(1)
    expect(counts.react).toBe(0)
  })

  it('returns known collection labels', () => {
    expect(collectionLabel('lenovo-projekty-win11/folders')).toContain('Lenovo')
    expect(collectionLabel('unknown/path')).toBe('unknown/path')
  })

  it('has stable kind order', () => {
    expect(KIND_ORDER[0]).toBe('tauri')
    expect(KIND_ORDER.at(-1)).toBe('folder')
  })
})