import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/notas')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
})

test('Notas recupera la lista, la búsqueda y el editor de texto original', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Notas', exact: true })).toBeVisible()
  await expect(page.getByLabel('Contenido de la nota')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Nuevo cuaderno', exact: true })).toHaveCount(0)
  await page.getByLabel('Buscar notas').fill('pachinko')
  await expect(page.getByRole('button', { name: /Libros pendientes/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Ideas para el portfolio/ })).toHaveCount(0)
  await page.screenshot({ path: test.info().outputPath('notas-originales.png'), fullPage: true })
})

test('crea y autoguarda una nota de texto que persiste al recargar', async ({ page }) => {
  await page.getByRole('button', { name: 'Nueva nota', exact: true }).click()
  await expect(page.getByText('4 notas', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Título de la nota')).toHaveValue('')
  await page.getByLabel('Título de la nota').fill('Nuestra lista')
  await page.getByLabel('Contenido de la nota').fill('Planes para el fin de semana')
  await expect(page.getByText('Guardado', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Título de la nota')).toHaveValue('Nuestra lista')
  await expect(page.getByLabel('Contenido de la nota')).toHaveValue('Planes para el fin de semana')
})

test('la acción rápida crea una nota de texto y solo la borra tras confirmar', async ({ page }) => {
  await page.goto('/notas?nueva=1')
  await expect(page.getByLabel('Contenido de la nota')).toHaveValue('')
  await page.getByLabel('Título de la nota').fill('Nota temporal')
  await expect(page.getByText('Guardado', { exact: true })).toBeVisible()
  await expect(page.getByText('4 notas', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Borrar', exact: true }).click()
  await expect(page.getByLabel('Título de la nota')).toHaveValue('Nota temporal')
  await page.getByRole('button', { name: '¿Seguro? Borrar', exact: true }).click()
  await expect(page.getByText('3 notas', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /Nota temporal/ })).toHaveCount(0)
})
