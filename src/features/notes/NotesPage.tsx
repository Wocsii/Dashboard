import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { ListChecks, Pin, Plus, Search } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/PageHeader'
import { EmptyState, ErrorNote, Spinner } from '@/components/ui/States'
import { copy } from '@/config/copy.es'
import { cn } from '@/lib/cn'
import { relativeDay, toISODate } from '@/lib/dates'
import { useCreateNote, useDeleteNote, useNotes } from './hooks'
import { NoteEditor } from './NoteEditor'
import { BoardEditor } from './BoardEditor'
import { notebookBoard, readBoard, type Board } from './board'
import { checklistProgress, readableNote } from './checklist'

// Los cuadernos existentes conservan su formato; las notas nuevas vuelven a ser texto.
function savedBoard(content: string): Board | null {
  try {
    const value = JSON.parse(content)
    return value?.kind === 'kawaii-whiteboard' && value.version === 1 ? readBoard(content) : null
  } catch {
    return null
  }
}

function preview(content: string): string {
  const board = savedBoard(content)
  if (!board) return readableNote(content)
  const pages = notebookBoard(board).pages ?? []
  return pages.flatMap((page) => page.elements.map((element) => element.text ?? '')).filter(Boolean).join(' · ') || 'Cuaderno con dibujos e imágenes'
}

export function NotesPage() {
  const { data: notes, isLoading, error, refetch } = useNotes()
  const create = useCreateNote()
  const remove = useDeleteNote()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(() => params.get('cuaderno'))
  const creating = useRef(false)
  const visibleNotes = useMemo(() => (notes ?? []).filter((note) => !savedBoard(note.content)?.calendarKey), [notes])
  const select = (id: string | null) => {
    setSelectedId(id)
    setParams(id ? { cuaderno: id } : {}, { replace: true })
  }

  const newNote = () =>
    create.mutate(undefined, {
      onSuccess: (n) => select(n.id),
    })
  const newList = () =>
    create.mutate({ title: 'Lista de tareas', content: '- [ ] ' }, {
      onSuccess: (n) => select(n.id),
    })

  // /notas?nueva=1 (acción rápida) → crea una nota y la abre
  useEffect(() => {
    if (params.get('nueva') && !creating.current) {
      creating.current = true
      setParams({}, { replace: true })
      newNote()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = [...visibleNotes].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updated_at.localeCompare(a.updated_at))
    return q ? list.filter((n) => `${n.title} ${preview(n.content)}`.toLowerCase().includes(q)) : list
  }, [visibleNotes, search])

  const selected = visibleNotes.find((n) => n.id === selectedId) ?? (selectedId === null ? filtered[0] : undefined)

  return (
    <>
      <PageHeader
        title="Notas"
        subtitle={`${visibleNotes.length} notas`}
        actions={
          <div className="flex gap-2">
            <Button variant="light" onClick={newList}>
              <ListChecks className="size-4" /> Nueva lista
            </Button>
            <Button onClick={newNote}>
              <Plus className="size-4" /> Nueva nota
            </Button>
          </div>
        }
      />
      {isLoading && <Spinner />}
      {error && <ErrorNote error={error} onRetry={() => void refetch()} />}
      <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
        <Card tone="glass" className="flex h-fit flex-col gap-3 p-3">
          <div className="relative">
            <Search className="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted" aria-hidden />
            <Input aria-label="Buscar notas" className="rounded-full pl-8" placeholder="Buscar en notas…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <ul className="flex max-h-[60vh] flex-col gap-1.5 overflow-y-auto soft-scroll">
            {filtered.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => select(n.id)}
                  aria-current={selected?.id === n.id}
                  className={cn(
                    'w-full rounded-tile px-3.5 py-3 text-left transition-colors',
                    selected?.id === n.id ? 'bg-card shadow-soft' : 'hover:bg-white/60',
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    {n.pinned && <Pin className="size-3 shrink-0 fill-sun text-ink" aria-label="Fijada" />}
                    <span className="truncate text-sm font-semibold">{n.title || 'Sin título'}</span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-xs text-muted">{preview(n.content) || 'Vacía'}</p>
                  <p className="mt-1 flex items-center gap-2 text-[10px] text-muted">
                    {relativeDay(toISODate(new Date(n.updated_at)))}
                    {!savedBoard(n.content) && checklistProgress(n.content).total > 0 && (
                      <span className="inline-flex items-center gap-1 font-semibold text-ink-soft"><ListChecks className="size-3" aria-hidden />{checklistProgress(n.content).done}/{checklistProgress(n.content).total}</span>
                    )}
                  </p>
                </button>
              </li>
            ))}
            {notes && filtered.length === 0 && <EmptyState className="py-4">{search ? 'Sin resultados' : copy.empty.notes}</EmptyState>}
          </ul>
        </Card>
        <Card tone="ivory" className="min-h-[60vh] p-6">
          {selected ? (
            savedBoard(selected.content) ? (
              <BoardEditor key={selected.id} note={selected} onDelete={() => { remove.mutate(selected.id); select(null) }} />
            ) : (
              <NoteEditor key={selected.id} note={selected} onDeleted={() => select(null)} />
            )
          ) : (
            <EmptyState action={<Button size="sm" onClick={newNote}><Plus className="size-3.5" /> Crear nota</Button>}>Elige o crea una nota</EmptyState>
          )}
        </Card>
      </div>
    </>
  )
}
