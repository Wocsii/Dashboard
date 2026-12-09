import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderApp } from '@/test/render'
import { NotesPage } from './NotesPage'
import * as samples from '@/mocks/sample-data'
import { emptyBoard, readBoard } from './board'

beforeAll(() => { vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} }) })
afterAll(() => { vi.unstubAllGlobals() })

describe('NotesPage', () => {
  it('autoguarda el contenido mientras escribes', async () => {
    const user = userEvent.setup()
    const { repo } = renderApp(<NotesPage />)
    const content = await screen.findByLabelText('Contenido de la nota')
    await user.type(content, ' Más ideas.')
    expect(screen.getByText('Guardando…')).toBeInTheDocument()
    await waitFor(async () => expect((await repo.listNotes()).find((n) => n.id === 'n1')?.content).toMatch(/Más ideas\.$/), { timeout: 3000 })
    await waitFor(() => expect(screen.getByText('Guardado')).toBeInTheDocument())
  })

  it('busca notas y las fijadas van primero', async () => {
    const user = userEvent.setup()
    renderApp(<NotesPage />)
    const items = await screen.findAllByRole('button', { name: /Ideas para el portfolio|Lisboa|Libros/ })
    expect(items[0]).toHaveTextContent('Ideas para el portfolio')
    await user.type(screen.getByLabelText('Buscar notas'), 'pachinko')
    expect(screen.queryByRole('button', { name: /Lisboa/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Libros pendientes/ })).toBeInTheDocument()
  })

  it('crea una nota nueva', async () => {
    const user = userEvent.setup()
    const { repo } = renderApp(<NotesPage />)
    await screen.findByLabelText('Contenido de la nota')
    await user.click(screen.getByRole('button', { name: /Nueva nota/ }))
    await waitFor(async () => expect(await repo.listNotes()).toHaveLength(4))
    expect(screen.getByLabelText('Contenido de la nota')).toHaveValue('')
  })

  it('conserva los cuadernos existentes sin mostrar ni sobrescribir sus datos como texto', async () => {
    const data = samples.buildSampleData()
    data.notes[0].content = JSON.stringify({ ...emptyBoard(), elements: [{ id: 'recuerdo', kind: 'text', x: 100, y: 100, width: 200, height: 100, rotation: 0, color: '#000000', text: 'Recuerdo del viaje' }] })
    const original = data.notes[0].content
    vi.spyOn(samples, 'buildSampleData').mockReturnValueOnce(data)
    const user = userEvent.setup()
    const { repo } = renderApp(<NotesPage />)
    const text = await screen.findByLabelText('Texto manuscrito')
    expect(text).toHaveValue('Recuerdo del viaje')
    expect(screen.queryByLabelText('Contenido de la nota')).not.toBeInTheDocument()
    expect((await repo.listNotes()).find((n) => n.id === 'n1')?.content).toBe(original)
    await user.clear(text)
    await user.type(text, 'Viaje conservado')
    await waitFor(async () => expect(readBoard((await repo.listNotes()).find((n) => n.id === 'n1')!.content).elements[0].text).toBe('Viaje conservado'), { timeout: 3000 })
  })

  it('oculta las páginas de la agenda en la lista de notas', async () => {
    const data = samples.buildSampleData()
    data.notes[0].content = JSON.stringify({ ...emptyBoard(), calendarKey: '2026-12-08' })
    vi.spyOn(samples, 'buildSampleData').mockReturnValueOnce(data)
    renderApp(<NotesPage />)
    await screen.findByLabelText('Contenido de la nota')
    expect(screen.queryByRole('button', { name: /Ideas para el portfolio/ })).not.toBeInTheDocument()
    expect(screen.getByText('2 notas')).toBeInTheDocument()
  })

  it('crea una lista de tareas y marca cada una con un clic', async () => {
    const user = userEvent.setup()
    const { repo } = renderApp(<NotesPage />)
    await screen.findByLabelText('Contenido de la nota')
    await user.click(screen.getByRole('button', { name: /Nueva lista/ }))
    const first = await screen.findByLabelText('Tarea de la nota')
    await waitFor(() => expect(first).toHaveFocus())
    await user.type(first, 'Comprar billetes{Enter}Llamar a casa')
    expect(screen.getAllByLabelText('Tarea de la nota')).toHaveLength(2)
    await user.click(screen.getByRole('checkbox', { name: 'Marcar como hecha «Comprar billetes»' }))
    expect(screen.getByText(/1\/2 hechas/)).toBeInTheDocument()
    await waitFor(async () => expect((await repo.listNotes()).find((n) => n.title === 'Lista de tareas')?.content).toBe('- [x] Comprar billetes\n- [ ] Llamar a casa'), { timeout: 3000 })
  })

  it('añade una lista debajo del texto de una nota existente', async () => {
    const user = userEvent.setup()
    const { repo } = renderApp(<NotesPage />)
    await screen.findByLabelText('Contenido de la nota')
    await user.click(screen.getByRole('button', { name: 'Añadir lista de tareas' }))
    await user.type(await screen.findByLabelText('Tarea de la nota'), 'Elegir fotos')
    await waitFor(async () => expect((await repo.listNotes()).find((n) => n.id === 'n1')?.content).toMatch(/Usar ilustraciones propias\.\nSección de proyectos con fotos grandes\.\n- \[ \] Elegir fotos$/), { timeout: 3000 })
  })
})
