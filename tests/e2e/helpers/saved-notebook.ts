import { expect, type Page } from '@playwright/test'
import { buildSampleData } from '../../../src/mocks/sample-data'
import { emptyBoard } from '../../../src/features/notes/board'

/** Simula un cuaderno ya guardado antes de restaurar las notas de texto. */
export async function openSavedNotebook(page: Page, title: string) {
  const data = buildSampleData()
  const note = { ...data.notes[0], title, content: JSON.stringify(emptyBoard()) }
  data.notes = [note]
  await page.goto('/notas')
  await page.evaluate((sample) => localStorage.setItem('mi-espacio:demo-data:v1', JSON.stringify(sample)), data)
  await page.goto(`/notas?cuaderno=${note.id}`)
  await expect(page.getByLabel('Título de la pizarra')).toHaveValue(title)
}
