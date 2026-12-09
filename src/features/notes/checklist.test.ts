import { checklistProgress, hasChecklist, parseNote, readableNote, serializeNote } from './checklist'

const content = 'Para el viaje\n- [x] Pasaporte\n- [ ] Cargador\nA tener en cuenta: llueve\n- [ ] Paraguas'

it('convierte el texto en bloques y vuelve al mismo texto', () => {
  const blocks = parseNote(content)
  expect(blocks.map((b) => b.kind)).toEqual(['text', 'check', 'check', 'text', 'check'])
  expect(blocks[1]).toMatchObject({ kind: 'check', done: true, text: 'Pasaporte' })
  expect(serializeNote(blocks)).toBe(content)
})

it('cuenta las casillas hechas y las enseña legibles', () => {
  expect(hasChecklist(content)).toBe(true)
  expect(hasChecklist('- Un guion normal')).toBe(false)
  expect(checklistProgress(content)).toEqual({ done: 1, total: 3 })
  expect(readableNote('- [x] Hecho\n- [ ] Falta')).toBe('☑ Hecho\n☐ Falta')
})

it('una casilla vacía se conserva', () => {
  expect(serializeNote(parseNote('- [ ] '))).toBe('- [ ] ')
})
