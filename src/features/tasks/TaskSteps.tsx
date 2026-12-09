import { useRef, useState, type KeyboardEvent } from 'react'
import { ArrowDown, ArrowUp, Check, ListChecks, Plus, X } from 'lucide-react'
import { IconButton } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { MAX_STEP_LENGTH, moveStep, newStep, stepProgress, stepsOf, toggleStep } from '@/lib/steps'
import type { Task, TaskStep } from '@/types/domain'
import { useSaveTaskSteps } from './hooks'

/** Casilla cuadrada pequeña para un paso. */
function StepBox({ checked, label, onToggle }: { checked: boolean; label: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => { e.stopPropagation(); onToggle() }}
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      className={cn(
        'mt-px grid size-4 shrink-0 place-items-center rounded-[5px] border-[1.5px] transition-colors',
        checked ? 'border-mint-strong-accessible bg-mint-strong-accessible text-on-accent' : 'border-ink/25 bg-card hover:border-ink/60',
      )}
    >
      {checked && <Check className="size-2.5" strokeWidth={3.5} />}
    </button>
  )
}

/** «2/5» con una barrita de progreso. */
export function StepProgress({ steps, className }: { steps: TaskStep[]; className?: string }) {
  const { done, total, complete } = stepProgress(steps)
  if (!total) return null
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-[11px] font-medium', complete ? 'text-mint-strong-accessible' : 'text-muted', className)} aria-label={`${done} de ${total} pasos hechos`}>
      <ListChecks className="size-3" aria-hidden />
      {done}/{total}
      <span className="h-1 w-8 overflow-hidden rounded-full bg-ink/10" aria-hidden>
        <span className="block h-full rounded-full bg-mint-strong-accessible" style={{ width: `${(done / total) * 100}%` }} />
      </span>
    </span>
  )
}

/** Pasos de una tarea, cada uno con su casilla para marcarlo con un clic (sin abrir la tarea). */
export function TaskStepList({ task, max, className }: { task: Task; max?: number; className?: string }) {
  const save = useSaveTaskSteps()
  const steps = stepsOf(task)
  if (!steps.length) return null
  const shown = max ? steps.slice(0, max) : steps
  return (
    <ul className={cn('flex flex-col gap-1', className)} aria-label={`Pasos de «${task.title}»`}>
      {shown.map((s) => (
        <li key={s.id} className="flex items-start gap-2 text-xs">
          <StepBox checked={s.done} label={s.done ? `Desmarcar el paso «${s.text}»` : `Marcar como hecho el paso «${s.text}»`} onToggle={() => save(task, toggleStep(steps, s.id))} />
          <span className={cn('min-w-0 break-words leading-snug', s.done ? 'text-muted line-through' : 'text-ink-soft')}>{s.text}</span>
        </li>
      ))}
      {max && steps.length > max && <li className="pl-6 text-[11px] text-muted">+{steps.length - max} pasos más</li>}
    </ul>
  )
}

/** Editor de pasos dentro de la ventana de la tarea: añadir, escribir, marcar, ordenar y quitar. */
export function StepsEditor({ steps, onChange }: { steps: TaskStep[]; onChange: (steps: TaskStep[]) => void }) {
  const [draft, setDraft] = useState('')
  const draftRef = useRef<HTMLInputElement>(null)
  const add = () => {
    const text = draft.trim()
    if (!text) return
    onChange([...steps, newStep(text.slice(0, MAX_STEP_LENGTH))])
    setDraft('')
    draftRef.current?.focus()
  }
  const onDraftKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); add() }
  }
  const { done, total } = stepProgress(steps)
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1.5 flex w-full items-center justify-between text-xs font-semibold text-ink-soft">
        <span>Pasos</span>
        {total > 0 && <span className="font-medium text-muted">{done}/{total} hechos</span>}
      </legend>
      {steps.length > 0 && (
        <ul className="flex flex-col gap-1">
          {steps.map((s, i) => (
            <li key={s.id} className="group flex items-center gap-2 rounded-tile px-1 py-0.5 hover:bg-sky-50/80">
              <StepBox checked={s.done} label={s.done ? `Desmarcar el paso ${i + 1}` : `Marcar como hecho el paso ${i + 1}`} onToggle={() => onChange(toggleStep(steps, s.id))} />
              <input
                aria-label={`Paso ${i + 1}`}
                value={s.text}
                maxLength={MAX_STEP_LENGTH}
                onChange={(e) => onChange(steps.map((x) => (x.id === s.id ? { ...x, text: e.target.value } : x)))}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); draftRef.current?.focus() } }}
                className={cn('min-w-0 flex-1 bg-transparent text-sm outline-none', s.done && 'text-muted line-through')}
              />
              <span className="flex opacity-60 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                <IconButton size="sm" label={`Subir el paso ${i + 1}`} disabled={i === 0} onClick={() => onChange(moveStep(steps, s.id, -1))}><ArrowUp className="size-3.5" /></IconButton>
                <IconButton size="sm" label={`Bajar el paso ${i + 1}`} disabled={i === steps.length - 1} onClick={() => onChange(moveStep(steps, s.id, 1))}><ArrowDown className="size-3.5" /></IconButton>
                <IconButton size="sm" variant="danger" label={`Quitar el paso ${i + 1}`} onClick={() => onChange(steps.filter((x) => x.id !== s.id))}><X className="size-3.5" /></IconButton>
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center gap-2 rounded-tile border border-dashed border-ink/20 px-2 py-1.5">
        <Plus className="size-3.5 shrink-0 text-muted" aria-hidden />
        <input
          ref={draftRef}
          aria-label="Nuevo paso"
          value={draft}
          maxLength={MAX_STEP_LENGTH}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onDraftKey}
          onBlur={add}
          placeholder="Añadir un paso y pulsar Intro"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted/70"
        />
      </div>
    </fieldset>
  )
}
