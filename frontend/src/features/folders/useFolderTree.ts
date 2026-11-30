import { computed } from 'vue'
import { useFoldersStore } from './folders.store'

export interface TreeFolder {
  id: number
  name: string
  file_count: number
  children: TreeFolder[]
}

export interface FolderOption {
  id: number
  /** Full path, e.g. "Photos / 2026 / Trip". */
  label: string
}

const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name)

/** Derived views of the flat folder list: a nested tree and a sorted picker list. */
export function useFolderTree() {
  const store = useFoldersStore()

  const tree = computed<TreeFolder[]>(() => {
    const nodes = new Map<number, TreeFolder>()
    for (const { id, name, file_count } of store.folders) {
      nodes.set(id, { id, name, file_count, children: [] })
    }

    const roots: TreeFolder[] = []
    for (const folder of store.folders) {
      const node = nodes.get(folder.id)!
      const parent = folder.parent_id === null ? undefined : nodes.get(folder.parent_id)
      if (parent) parent.children.push(node)
      else if (folder.parent_id === null) roots.push(node)
    }

    const sortDeep = (list: TreeFolder[]) => {
      list.sort(byName)
      list.forEach((node) => sortDeep(node.children))
    }
    sortDeep(roots)
    return roots
  })

  const options = computed<FolderOption[]>(() => {
    const paths = new Map<number, string>()
    const pathOf = (folderId: number): string => {
      const cached = paths.get(folderId)
      if (cached) return cached
      const folder = store.folderMap.get(folderId)
      if (!folder) return ''
      const path =
        folder.parent_id === null ? folder.name : `${pathOf(folder.parent_id)} / ${folder.name}`
      paths.set(folderId, path)
      return path
    }
    return store.folders
      .map((folder) => ({ id: folder.id, label: pathOf(folder.id) }))
      .sort((a, b) => a.label.localeCompare(b.label))
  })

  /** `folderId` plus every folder nested inside it. */
  function subtreeIds(folderId: number): Set<number> {
    const ids = new Set([folderId])
    let grew = true
    while (grew) {
      grew = false
      for (const folder of store.folders) {
        if (folder.parent_id !== null && ids.has(folder.parent_id) && !ids.has(folder.id)) {
          ids.add(folder.id)
          grew = true
        }
      }
    }
    return ids
  }

  return { tree, options, subtreeIds }
}
