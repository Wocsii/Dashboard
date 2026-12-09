import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { AlignLeft } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { Project, Task } from '@/types/domain'
import { DueBadge, PriorityChip, ProjectDot } from '../tasks/TaskBits'
import { TaskFocusButton } from '../focus/TaskFocusButton'
import { stepsOf } from '@/lib/steps'
import { StepProgress, TaskStepList } from '../tasks/TaskSteps'

export function KanbanCardView({ task, project, dragging, overlay }: { task: Task; project?: Project; dragging?: boolean; overlay?: boolean }) {
  return (
    <div
      className={cn(
        'group rounded-tile bg-card p-3.5 shadow-soft transition-shadow',
        dragging && 'opacity-40',
        overlay && 'rotate-2 shadow-float',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className={cn('text-sm leading-snug font-medium', task.status === 'done' && 'text-muted line-through')}>{task.title}</p>
        <div className={cn('flex min-h-7 shrink-0 items-center gap-1', !overlay && 'pr-8')}>
          {task.status !== 'done' && <PriorityChip priority={task.priority} />}
        </div>
      </div>
      {task.description && (
        <p className="mt-1.5 flex items-start gap-1 text-xs text-muted">
          <AlignLeft className="mt-0.5 size-3 shrink-0" aria-hidden />
          <span className="line-clamp-2">{task.description}</span>
        </p>
      )}
      {!overlay && <TaskStepList task={task} max={6} className="mt-2.5" />}
      {(task.due_date || project || stepsOf(task).length > 0) && (
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2.5">
          <ProjectDot project={project} />
          <span className="flex items-center gap-3"><StepProgress steps={stepsOf(task)} /><DueBadge task={task} /></span>
        </div>
      )}
    </div>
  )
}

export function KanbanCard({ task, project, onOpen }: { task: Task; project?: Project; onOpen: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id, data: { status: task.status } })
  return (
    <li
      className="group relative list-none"
    >
      <div
        ref={setNodeRef}
        style={{ transform: CSS.Transform.toString(transform), transition }}
        {...attributes}
        {...listeners}
        aria-roledescription="tarjeta arrastrable"
        aria-label={`${task.title}. Pulsa espacio para mover, Enter para editar`}
        onClick={onOpen}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onOpen()
          else listeners?.onKeyDown?.(e)
        }}
        className="cursor-grab touch-none rounded-tile active:cursor-grabbing"
      >
        <KanbanCardView task={task} project={project} dragging={isDragging} />
      </div>
      {!isDragging && <div className="absolute top-3.5 right-3.5"><TaskFocusButton task={task} /></div>}
    </li>
  )
}
