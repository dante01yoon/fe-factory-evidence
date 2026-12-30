import { chromium, expect } from '@playwright/test'

async function run() {
  const base = 'http://localhost:8188'
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
    const username = 'factory-keyboard-repro'
    const { users } = await (await page.request.get(base + '/api/users')).json()
    const id = Object.entries(users).find(([, name]) => name === username)?.[0] ??
      await (await page.request.post(base + '/api/users', { data: { username } })).json()
    await page.goto(base + '/api/users')
    await page.evaluate((id) => localStorage.setItem('Comfy.userId', id), id)
    await page.goto(base)
    await page.waitForFunction(() => window.app?.extensionManager)
    await page.evaluate(() =>
      window.app.extensionManager.command.execute('Comfy.ShowSettingsDialog'),
    )
    const settings = page.getByTestId('settings-dialog')
    const items = settings.locator('[data-nav-id]')
    await items.first().waitFor()
    const search = settings.getByPlaceholder(/Search Settings/i)
    const selected = () => items.and(settings.locator('[aria-current="true"]')).getAttribute('data-nav-id')
    const initial = await selected()
    await search.focus()
    const focusOrder: (string | null)[] = []
    for (let index = 0; index < await items.count(); index++) {
      await page.keyboard.press('Tab')
      focusOrder.push(await page.evaluate(() => document.activeElement?.getAttribute('data-nav-id') ?? null))
    }
    const states: { key: string; focused: string | null; selected: string | null }[] = []
    for (const key of ['Enter', 'Space']) {
      await search.focus()
      const current = await selected()
      const targetIndex = focusOrder.findIndex((id) => id && id !== current)
      for (let index = 0; index <= Math.max(targetIndex, 0); index++) {
        await page.keyboard.press('Tab')
      }
      const focused = await page.evaluate(() => document.activeElement?.getAttribute('data-nav-id') ?? null)
      if (focused) {
        await page.keyboard.press(key)
        await expect(items.and(settings.locator('[aria-current="true"]'))).toHaveAttribute('data-nav-id', focused)
      }
      states.push({ key, focused, selected: await selected() })
    }
    await page.screenshot({ path: `.repro/issue-26215/${process.env.REPRO_BUILD ?? 'main'}.png` })
    const mouseTarget = items.and(settings.locator(':not([aria-current="true"])')).first()
    const mouseTargetId = await mouseTarget.getAttribute('data-nav-id')
    await mouseTarget.click()
    await expect(items.and(settings.locator('[aria-current="true"]'))).toHaveAttribute('data-nav-id', mouseTargetId!)
    console.log(JSON.stringify({
      chromium: browser.version(), itemCount: await items.count(), initial,
      focusOrder, keyboard: states, mouseSelected: await selected(),
    }, null, 2))
  } finally {
    await browser.close()
  }
}

void run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
