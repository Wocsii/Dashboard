import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderApp } from '@/test/render'
import { buildSampleData } from '@/mocks/sample-data'
import { TaskDialog } from './TaskDialog'
import { TaskRow } from './TaskRow'

it('marca un paso con un clic desde la lista de tareas', async () => {
  const user = userEvent.setup()
  const task = buildSampleData().tasks.find((t) => t.id === 't2')!
  const { repo } = renderApp(<ul><TaskRow task={task} /></ul>)
  expect(screen.getByLabelText('1 de 3 pasos hechos')).toBeInTheDocument()
  await user.click(screen.getByRole('checkbox', { name: 'Marcar como hecho el paso «Comparar tres apartamentos»' }))
  await waitFor(async () => expect((await repo.listTasks()).find((t) => t.id === 't2')?.steps?.[1].done).toBe(true))

})

it('al marcar el último paso la tarea queda completada', async () => {
  const user = userEvent.setup()
  const base = buildSampleData().tasks.find((t) => t.id === 't2')!
  const task = { ...base, steps: base.steps!.map((s) => (s.id === 't2-s3' ? s : { ...s, done: true })) }
  const { repo } = renderApp(<ul><TaskRow task={task} /></ul>)
  await user.click(screen.getByRole('checkbox', { name: 'Marcar como hecho el paso «Pagar la reserva»' }))
  await waitFor(async () => expect((await repo.listTasks()).find((t) => t.id === 't2')).toMatchObject({ status: 'done' }))
})

it('crea una tarea con pasos desde la ventana', async () => {
  const user = userEvent.setup()
  const close = vi.fn()
  const { repo } = renderApp(<TaskDialog open onClose={close} />)
  await user.type(await screen.findByLabelText('Título'), 'Preparar la mudanza')
  await user.type(screen.getByLabelText('Nuevo paso'), 'Pedir cajas{Enter}Contratar furgoneta{Enter}')
  expect(screen.getByLabelText('Paso 2')).toHaveValue('Contratar furgoneta')
  await user.click(screen.getByRole('checkbox', { name: 'Marcar como hecho el paso 1' }))
  await user.click(screen.getByRole('button', { name: 'Crear tarea' }))
  await waitFor(() => expect(close).toHaveBeenCalled())
  const created = (await repo.listTasks()).find((t) => t.title === 'Preparar la mudanza')
  expect(created?.steps?.map((s) => [s.text, s.done])).toEqual([['Pedir cajas', true], ['Contratar furgoneta', false]])
})
