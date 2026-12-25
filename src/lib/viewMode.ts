import { useSyncExternalStore } from 'react'

export type ViewMode = 'guiada' | 'ingenieria'
const KEY = 'sst.vista'
const listeners = new Set<() => void>()
let memory: ViewMode | null = null

function read(): ViewMode {
  if (memory) return memory
  try {
    memory = localStorage.getItem(KEY) === 'ingenieria' ? 'ingenieria' : 'guiada'
  } catch {
    memory = 'guiada'
  }
  return memory
}

/** Preferencia compartida: la vista de ingeniería elegida en una herramienta se conserva en las demás. */
export function useViewMode(): [ViewMode, (mode: ViewMode) => void] {
  const mode = useSyncExternalStore((notify) => {
    listeners.add(notify)
    return () => listeners.delete(notify)
  }, read, () => 'guiada' as const)
  const set = (next: ViewMode) => {
    memory = next
    try {
      localStorage.setItem(KEY, next)
    } catch {
      /* sin almacenamiento: la preferencia dura lo que dure la página */
    }
    listeners.forEach((notify) => notify())
  }
  return [mode, set]
}
