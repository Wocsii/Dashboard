// Listas de tareas dentro de una nota de texto. Se guardan en el propio texto, una por línea,
// con el formato de casillas de Markdown: «- [ ] pendiente» y «- [x] hecha». No hace falta tocar la base de datos.

export type NoteBlock =
  | { id: string; kind: 'check'; done: boolean; text: string }
  | { id: string; kind: 'text'; text: string }

const CHECK_LINE = /^\s*[-*] \[( |x|X)\] ?(.*)$/
let seq = 0
const blockId = () => `b${Date.now().toString(36)}${(seq++).toString(36)}`

export const checkBlock = (text = '', done = false): NoteBlock => ({ id: blockId(), kind: 'check', done, text })
export const textBlock = (text = ''): NoteBlock => ({ id: blockId(), kind: 'text', text })

export const hasChecklist = (content: string) => content.split('\n').some((line) => CHECK_LINE.test(line))

/** Texto → bloques: cada casilla es un bloque; las líneas normales seguidas forman un bloque de texto. */
export function parseNote(content: string): NoteBlock[] {
  const blocks: NoteBlock[] = []
  let text: string[] | null = null
  for (const line of content.split('\n')) {
    const m = CHECK_LINE.exec(line)
    if (m) {
      if (text) { blocks.push(textBlock(text.join('\n'))); text = null }
      blocks.push(checkBlock(m[2], m[1] !== ' '))
    } else (text ??= []).push(line)
  }
  if (text) blocks.push(textBlock(text.join('\n')))
  return blocks
}

export function serializeNote(blocks: NoteBlock[]): string {
  return blocks.map((b) => (b.kind === 'check' ? `- [${b.done ? 'x' : ' '}] ${b.text}` : b.text)).join('\n')
}

export function checklistProgress(content: string) {
  const items = content.split('\n').map((line) => CHECK_LINE.exec(line)).filter((m): m is RegExpExecArray => !!m)
  return { done: items.filter((m) => m[1] !== ' ').length, total: items.length }
}

/** Para el listado de notas: casillas como ☐ / ☑ en vez de «- [ ]». */
export const readableNote = (content: string) => content.split('\n').map((line) => {
  const m = CHECK_LINE.exec(line)
  return m ? `${m[1] === ' ' ? '☐' : '☑'} ${m[2]}` : line
}).join('\n')
