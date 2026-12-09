import { cleanSteps, moveStep, statusAfterSteps, stepProgress, stepsOf, toggleStep } from './steps'

const steps = [
  { id: 'a', text: 'Uno', done: true },
  { id: 'b', text: 'Dos', done: false },
]

it('lee los pasos aunque la tarea no tenga o vengan mal', () => {
  expect(stepsOf({})).toEqual([])
  expect(stepsOf({ steps: [{ id: 'x', text: 'Hola', done: 1 } as never, null as never] })).toEqual([{ id: 'x', text: 'Hola', done: true }])
})

it('marca, cuenta, ordena y limpia pasos', () => {
  expect(stepProgress(steps)).toEqual({ done: 1, total: 2, complete: false })
  expect(stepProgress(toggleStep(steps, 'b')).complete).toBe(true)
  expect(moveStep(steps, 'b', -1).map((s) => s.id)).toEqual(['b', 'a'])
  expect(moveStep(steps, 'a', -1)).toBe(steps)
  expect(cleanSteps([{ id: 'c', text: '  ', done: false }, { id: 'd', text: ' Hecho ', done: false }])).toEqual([{ id: 'd', text: 'Hecho', done: false }])
})

it('completa la tarea al terminar el último paso y la reabre si se desmarca', () => {
  expect(statusAfterSteps('todo', toggleStep(steps, 'b'))).toBe('done')
  expect(statusAfterSteps('done', steps)).toBe('in_progress')
  expect(statusAfterSteps('todo', steps)).toBeUndefined()
  expect(statusAfterSteps('todo', [])).toBeUndefined()
})
