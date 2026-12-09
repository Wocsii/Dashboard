import type { Task, TaskStatus, TaskStep } from '@/types/domain'

export const MAX_STEP_LENGTH = 300

/** Pasos de una tarea, siempre como lista válida (las tareas antiguas o de Google no tienen). */
export function stepsOf(task: Pick<Task, 'steps'> | null | undefined): TaskStep[] {
  const raw = task?.steps
  if (!Array.isArray(raw)) return []
  return raw.filter((s): s is TaskStep => !!s && typeof s.id === 'string' && typeof s.text === 'string').map((s) => ({ id: s.id, text: s.text, done: !!s.done }))
}

export const newStep = (text = ''): TaskStep => ({ id: crypto.randomUUID(), text, done: false })

/** Quita los pasos vacíos y recorta los textos antes de guardar. */
export function cleanSteps(steps: TaskStep[]): TaskStep[] {
  return steps.map((s) => ({ ...s, text: s.text.trim().slice(0, MAX_STEP_LENGTH) })).filter((s) => s.text)
}

export function stepProgress(steps: TaskStep[]) {
  const done = steps.filter((s) => s.done).length
  return { done, total: steps.length, complete: steps.length > 0 && done === steps.length }
}

export const toggleStep = (steps: TaskStep[], id: string): TaskStep[] => steps.map((s) => (s.id === id ? { ...s, done: !s.done } : s))

export function moveStep(steps: TaskStep[], id: string, delta: -1 | 1): TaskStep[] {
  const i = steps.findIndex((s) => s.id === id)
  const j = i + delta
  if (i < 0 || j < 0 || j >= steps.length) return steps
  const next = [...steps]
  ;[next[i], next[j]] = [next[j], next[i]]
  return next
}

/**
 * Estado de la tarea tras cambiar sus pasos: al marcar el último paso queda completada;
 * si estaba completada y se desmarca un paso, vuelve a «En curso». Si no cambia, undefined.
 */
export function statusAfterSteps(current: TaskStatus, steps: TaskStep[]): TaskStatus | undefined {
  const { complete, total } = stepProgress(steps)
  if (!total) return undefined
  if (complete && current !== 'done') return 'done'
  if (!complete && current === 'done') return 'in_progress'
  return undefined
}
