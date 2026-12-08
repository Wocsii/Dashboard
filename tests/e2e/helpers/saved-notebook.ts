import { expect, type Page } from '@playwright/test'

/** Simula un cuaderno ya guardado antes de restaurar las notas de texto. */
export async function openSavedNotebook(page: Page, title: string) {
  await page.goto('/notas')
  await page.getByRole('button', { name: 'Nueva nota', exact: true }).click()
  await expect(page.getByText('4 notas', { exact: true })).toBeVisible()
  const id = await page.evaluate((notebookTitle) => {
    const key = 'mi-espacio:demo-data:v1'
    const data = JSON.parse(localStorage.getItem(key)!)
    const note = {
      ...data.notes[0],
      title: notebookTitle,
      content: JSON.stringify({ kind: 'kawaii-whiteboard', version: 1, background: 'dots', elements: [] }),
    }
    data.notes = [note]
    localStorage.setItem(key, JSON.stringify(data))
    return note.id as string
  }, title)
  await page.goto(`/notas?cuaderno=${id}`)
  await expect(page.getByLabel('Título de la pizarra')).toHaveValue(title)
}
