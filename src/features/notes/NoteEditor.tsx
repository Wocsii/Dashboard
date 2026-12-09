import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Check, ListChecks, Pin, PinOff, Plus, Trash2, X } from 'lucide-react'
import { IconButton } from '@/components/ui/Button'
import { ConfirmButton } from '@/components/ui/ConfirmButton'
import { cn } from '@/lib/cn'
import { useDebouncedCallback } from '@/lib/useDebouncedCallback'
import type { Note, NoteInput } from '@/types/domain'
import { checkBlock, hasChecklist, parseNote, serializeNote, textBlock, type NoteBlock } from './checklist'
import { useDeleteNote, useSaveNote } from './hooks'

export const AUTOSAVE_MS = 700

export function NoteEditor({ note, onDeleted }: { note: Note; onDeleted: () => void }) {
  const save = useSaveNote()
  const remove = useDeleteNote()
  const [title, setTitle] = useState(note.title)
  const [content, setContent] = useState(note.content)
  // Con casillas, la nota se edita por bloques (texto y tareas); si no, como texto libre de siempre.
  const [blocks, setBlocks] = useState<NoteBlock[] | null>(() => (hasChecklist(note.content) ? parseNote(note.content) : null))
  // Una lista recién creada (una sola tarea vacía) abre con el cursor en ella.
  const [focusId, setFocusId] = useState<string | null>(() => (blocks?.length === 1 && blocks[0].kind === 'check' && !blocks[0].text ? blocks[0].id : null))
  const [state, setState] = useState<'saved' | 'dirty'>('saved')

  const [schedule] = useDebouncedCallback((patch: Partial<NoteInput>) => {
    save.mutate({ id: note.id, patch }, { onSuccess: () => setState('saved') })
  }, AUTOSAVE_MS)

  const change = (patch: { title?: string; content?: string }) => {
    const next = { title: patch.title ?? title, content: patch.content ?? content }
    if (patch.title !== undefined) setTitle(patch.title)
    if (patch.content !== undefined) setContent(patch.content)
    setState('dirty')
    schedule(next)
  }
  const changeBlocks = (next: NoteBlock[], focus?: string) => {
    setBlocks(next)
    if (focus) setFocusId(focus)
    change({ content: serializeNote(next) })
  }

  /** Pasa a modo lista: lo escrito se queda arriba y debajo aparece la primera tarea. */
  const addChecklist = () => {
    const current = blocks ?? (content.trim() ? [textBlock(content.replace(/\s+$/, ''))] : [])
    const item = checkBlock()
    changeBlocks([...current, item], item.id)
  }

  const done = blocks?.filter((b) => b.kind === 'check' && b.done).length ?? 0
  const total = blocks?.filter((b) => b.kind === 'check').length ?? 0

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
        <span className="text-[11px] text-muted" aria-live="polite">
          {state === 'dirty' || save.isPending ? 'Guardando…' : 'Guardado'}
          {total > 0 && <span className="ml-2 font-medium text-ink-soft">· {done}/{total} hechas</span>}
        </span>
        <div className="flex items-center gap-1">
          <IconButton label="Añadir lista de tareas" onClick={addChecklist}>
            <ListChecks className="size-4" />
          </IconButton>
          <IconButton
            label={note.pinned ? 'Desfijar nota' : 'Fijar nota'}
            onClick={() => save.mutate({ id: note.id, patch: { pinned: !note.pinned } })}
            className={note.pinned ? 'text-ink' : undefined}
          >
            {note.pinned ? <PinOff className="size-4" /> : <Pin className="size-4" />}
          </IconButton>
          <ConfirmButton
            onConfirm={() => {
              remove.mutate(note.id)
              onDeleted()
            }}
          >
            <Trash2 className="size-3.5" /> Borrar
          </ConfirmButton>
        </div>
      </div>
      <input
        aria-label="Título de la nota"
        value={title}
        onChange={(e) => change({ title: e.target.value })}
        placeholder="Sin título"
        className="mt-4 w-full bg-transparent font-display text-4xl leading-tight outline-none placeholder:text-muted/60"
      />
      {blocks ? (
        <NoteBlocks blocks={blocks} onChange={changeBlocks} focusId={focusId} onFocused={() => setFocusId(null)} />
      ) : (
        <textarea
          aria-label="Contenido de la nota"
          value={content}
          onChange={(e) => change({ content: e.target.value })}
          placeholder="Escribe aquí… se guarda solo."
          className="soft-scroll mt-3 min-h-[50vh] w-full flex-1 resize-none bg-transparent text-[15px] leading-relaxed text-ink-soft outline-none"
        />
      )}
    </div>
  )
}

/** Nota con tareas: bloques de texto y casillas que se marcan con un clic. Intro crea otra tarea; Intro en una vacía vuelve a texto. */
function NoteBlocks({ blocks, onChange, focusId, onFocused }: { blocks: NoteBlock[]; onChange: (b: NoteBlock[], focus?: string) => void; focusId: string | null; onFocused: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!focusId) return
    const el = root.current?.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[data-block="${focusId}"]`)
    if (el) { el.focus(); const end = el.value.length; el.setSelectionRange(end, end) }
    onFocused()
  }, [focusId, onFocused])

  const patch = (id: string, p: Partial<NoteBlock>) => onChange(blocks.map((b) => (b.id === id ? ({ ...b, ...p } as NoteBlock) : b)))
  const insertAfter = (id: string, block: NoteBlock) => {
    const i = blocks.findIndex((b) => b.id === id)
    onChange([...blocks.slice(0, i + 1), block, ...blocks.slice(i + 1)], block.id)
  }
  const removeBlock = (id: string) => {
    const i = blocks.findIndex((b) => b.id === id)
    onChange(blocks.filter((b) => b.id !== id), blocks[i - 1]?.id ?? blocks[i + 1]?.id)
  }
  const onCheckKey = (e: KeyboardEvent<HTMLInputElement>, b: Extract<NoteBlock, { kind: 'check' }>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      if (b.text.trim()) insertAfter(b.id, checkBlock())
      else { const t = textBlock(); onChange(blocks.map((x) => (x.id === b.id ? t : x)), t.id) } // tarea vacía + Intro → salir de la lista
    } else if (e.key === 'Backspace' && !b.text) {
      e.preventDefault()
      removeBlock(b.id)
    }
  }
  const last = blocks[blocks.length - 1]

  return (
    <div ref={root} className="soft-scroll mt-3 flex min-h-[50vh] flex-1 flex-col gap-0.5 text-[15px] leading-relaxed text-ink-soft">
      {blocks.map((b) =>
        b.kind === 'text' ? (
          <textarea
            key={b.id}
            data-block={b.id}
            aria-label="Texto de la nota"
            value={b.text}
            rows={1}
            onChange={(e) => patch(b.id, { text: e.target.value })}
            onKeyDown={(e) => { if (e.key === 'Backspace' && !b.text && blocks.length > 1) { e.preventDefault(); removeBlock(b.id) } }}
            placeholder="Escribe aquí…"
            className="w-full resize-none bg-transparent outline-none [field-sizing:content] placeholder:text-muted/50"
          />
        ) : (
          <div key={b.id} className="group flex items-center gap-2.5 rounded-tile py-0.5 pr-1 hover:bg-white/50">
            <button
              type="button"
              role="checkbox"
              aria-checked={b.done}
              aria-label={b.done ? `Desmarcar «${b.text || 'tarea'}»` : `Marcar como hecha «${b.text || 'tarea'}»`}
              onClick={() => patch(b.id, { done: !b.done })}
              className={cn(
                'grid size-[18px] shrink-0 place-items-center rounded-[6px] border-[1.5px] transition-colors',
                b.done ? 'border-mint-strong-accessible bg-mint-strong-accessible text-on-accent' : 'border-ink/30 bg-card hover:border-ink/60',
              )}
            >
              {b.done && <Check className="size-3" strokeWidth={3.5} />}
            </button>
            <input
              data-block={b.id}
              aria-label="Tarea de la nota"
              value={b.text}
              onChange={(e) => patch(b.id, { text: e.target.value })}
              onKeyDown={(e) => onCheckKey(e, b)}
              placeholder="Tarea o cosa a tener en cuenta"
              className={cn('min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted/50', b.done && 'text-muted line-through')}
            />
            <IconButton size="sm" variant="danger" label={`Quitar «${b.text || 'tarea'}»`} onClick={() => removeBlock(b.id)} className="opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
              <X className="size-3.5" />
            </IconButton>
          </div>
        ),
      )}
      <div className="mt-1 flex gap-3 text-xs font-medium text-muted">
        <button type="button" className="inline-flex items-center gap-1 hover:text-ink" onClick={() => { const c = checkBlock(); if (last) insertAfter(last.id, c); else onChange([c], c.id) }}>
          <Plus className="size-3.5" aria-hidden /> Añadir tarea
        </button>
        <button type="button" className="inline-flex items-center gap-1 hover:text-ink" onClick={() => { const t = textBlock(); if (last) insertAfter(last.id, t); else onChange([t], t.id) }}>
          <Plus className="size-3.5" aria-hidden /> Añadir texto
        </button>
      </div>
    </div>
  )
}
