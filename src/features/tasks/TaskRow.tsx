import { useToast } from '@/components/ui/Toast'
import { useHabitProgress } from '../projects/useHabitProgress'
import { useExerciseLogs, useExerciseMutations } from '../projects/exercise-hooks'
import { todayISO } from '@/lib/dates'
import { useState } from 'react'
import { ChevronDown, Star } from 'lucide-react'
import { stepsOf } from '@/lib/steps'
import { StepProgress, TaskStepList } from './TaskSteps'
import { RoundCheck } from '@/components/ui/Checkbox'
import { Chip } from '@/components/ui/Chip'
import { copy } from '@/config/copy.es'
import { cn } from '@/lib/cn'
import type { Project, Task } from '@/types/domain'
import { useQuickActions } from '../quick-actions'
import { useUpdateTask } from './hooks'
import { DueBadge, PriorityChip, ProjectDot } from './TaskBits'
import { TaskFocusButton } from '../focus/TaskFocusButton'

export function TaskRow({ task, project, compact }: { task: Task; project?: Project; compact?: boolean }) {
  const update = useUpdateTask()
  const { editTask } = useQuickActions()
  const habit = !!project?.exercise_config
  const progress = useHabitProgress(project)
  const toast = useToast()
  const { data: logs = [] } = useExerciseLogs(habit)
  const { save, remove } = useExerciseMutations()
  const entry = logs.find((l) => l.project_id === project?.id && l.date === todayISO())
  const steps = stepsOf(task)
  const [open, setOpen] = useState(!compact)
  const done = habit ? entry?.status === 'exercise' && (!project?.exercise_config?.timeGoal?.required || progress.reached) : task.status === 'done'
  return (
    <li className="group flex items-start gap-3 rounded-tile px-3 py-2.5 transition-colors hover:bg-sky-50/80">
      <div className="pt-0.5">
        <RoundCheck
          checked={done}
          label={done ? `Marcar "${task.title}" como pendiente` : `Completar "${task.title}"`}
          onChange={(v) => {
            if (!habit) { update.mutate({ id: task.id, patch: { status: v ? 'done' : 'todo' } }); return }
            if (project!.status !== 'active' || save.isPending || remove.isPending) return
            if (v && project!.exercise_config?.timeGoal?.required && !progress.reached) { toast('Alcanza la meta de tiempo para completar el hábito.'); return }
            if (!v && entry) remove.mutate(entry.id)
            else save.mutate({ project_id: project!.id, date: todayISO(), status: 'exercise', values: entry?.values ?? {} })
          }}
        />
      </div>
      <div className="min-w-0 flex-1">
      <button type="button" onClick={() => editTask(task)} className="w-full text-left">
        <div className="flex items-center gap-2">
          {task.is_focus && <Star className="size-3.5 shrink-0 fill-sun text-sun" aria-label="Prioritaria" />}
          <span className={cn('truncate text-sm font-medium', done && 'text-muted line-through')}>{task.title}</span>
        </div>
        {!compact && task.description && <p className="mt-0.5 line-clamp-1 text-xs text-muted">{task.description}</p>}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          {!done && <PriorityChip priority={task.priority} />}
          {task.status === 'in_progress' || task.status === 'blocked' ? (
            <Chip tone={task.status === 'blocked' ? 'blush' : 'sky'}>{copy.status[task.status]}</Chip>
          ) : null}
          <DueBadge task={task} />
          <StepProgress steps={steps} />
          <ProjectDot project={project} />
          {!compact && task.tags.map((t) => <span key={t} className="text-[11px] text-muted">#{t}</span>)}
        </div>
      </button>
        {steps.length > 0 && (
          <>
            <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-muted hover:text-ink">
              <ChevronDown className={cn('size-3 transition-transform', !open && '-rotate-90')} aria-hidden />
              {open ? 'Ocultar pasos' : 'Ver pasos'}
            </button>
            {open && <TaskStepList task={task} className="mt-1.5 pl-1" />}
          </>
        )}
      </div>
      <TaskFocusButton task={task} visible={habit} />
    </li>
  )
}
