import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('focus.workspace.mode', 'local'))
  await page.emulateMedia({ reducedMotion: 'reduce' })
})

test('first-run setup saves answers once and hands off to a first idea', async ({ page }) => {
  await page.goto('/')
  const dialog = page.getByRole('dialog', { name: 'Welcome to Focus' })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByText('Step 1 of 3')).toBeVisible()
  expect(
    (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze())
      .violations,
  ).toEqual([])
  await dialog.getByLabel('What should we call you? · optional').fill('Asha')
  await dialog.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('group', { name: 'Theme' }).getByRole('button', { name: 'Light' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.getByRole('button', { name: 'Next' }).click()
  await page
    .getByRole('group', { name: 'Time each day' })
    .getByRole('button', { name: '1 hour' })
    .click()
  await page.getByRole('button', { name: 'Save and continue' }).click()
  await page.getByRole('button', { name: /Write down an idea/ }).click()
  await expect(page.getByLabel('Your thought, idea, or brain dump')).toBeFocused()
  await page.keyboard.press('Escape')
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('focus.workspace.v1')!))
  expect(state.preferences.name).toBe('Asha')
  expect(state.plans[0].available_minutes).toBe(60)
  await page.reload()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('setup can be skipped and does not come back', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Skip setup' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Nothing picked yet' })).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})
