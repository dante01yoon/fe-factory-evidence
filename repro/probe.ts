import { chromium } from '@playwright/test'
import { writeFileSync } from 'node:fs'
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
page.setDefaultTimeout(15000)
page.on('dialog', dialog => dialog.accept())
const users = await (await page.request.get('http://localhost:8188/api/users')).json()
const userId = Object.entries(users.users).find(([, name]) => name === 'factory-triage')?.[0] ?? await (await page.request.post('http://localhost:8188/api/users', { data: { username: 'factory-triage' } })).json()
await page.goto('http://localhost:8188/api/users')
await page.evaluate(id => localStorage.setItem('Comfy.userId', id), userId)
await page.goto('http://localhost:8188/')
await page.waitForFunction(() => Boolean(window.app?.canvas), { timeout: 60000 })
const label = process.env.REPRO_LABEL ?? 'main'
const loaded = await (await page.request.get('http://localhost:8188/extensions')).json()
await page.evaluate(async () => {
  const { RgthreeConfigDialog } = await import('/extensions/rgthree-comfy/config.js')
  new RgthreeConfigDialog().show()
})
await page.locator('dialog.rgthree-dialog[open]').waitFor()
const geometry = await page.locator('dialog.rgthree-dialog[open]').evaluate(element => {
  const rect = element.getBoundingClientRect()
  const style = getComputedStyle(element)
  const footer = element.querySelector('footer')?.getBoundingClientRect()
  return { x: rect.x, y: rect.y, width: rect.width, height: rect.height, viewportWidth: innerWidth, viewportHeight: innerHeight, margin: style.margin, position: style.position, footer: footer?.toJSON(), scrollHeight: element.scrollHeight, clientHeight: element.clientHeight }
})
await page.screenshot({ path: `.repro/issue-25014/${label}-rgthree.png` })
await page.locator('dialog.rgthree-dialog[open]').getByRole('button', { name: 'Close', exact: true }).click()
await page.locator('dialog.rgthree-dialog[open]').waitFor({ state: 'detached' })
await page.evaluate(() => window.app.extensionManager.command.execute('Comfy.ShowSettingsDialog'))
console.log('SETTINGS', await page.getByText('pysssss', { exact: true }).evaluateAll(elements => elements.map(e => e.outerHTML)))
await page.screenshot({ path: `.repro/issue-25014/${label}-before-settings.png` })
await page.getByText('pysssss', { exact: true }).click()
console.log('AFTER CLICK', await page.locator('body').innerText())
await page.getByRole('button', { name: 'Manage Custom Words', exact: true }).waitFor()
await page.screenshot({ path: `.repro/issue-25014/${label}-pysssss-settings.png` })
const setting = await page.getByRole('button', { name: 'Manage Custom Words', exact: true }).evaluate(button => {
  const row = button.closest('tr')
  return { text: row?.textContent, display: row && getComputedStyle(row).display, width: row?.getBoundingClientRect().width }
})
await page.getByRole('button', { name: 'Manage Custom Words', exact: true }).click()
await page.getByRole('heading', { name: 'Custom Autocomplete Words', exact: true }).waitFor()
await page.screenshot({ path: `.repro/issue-25014/${label}-pysssss-words.png` })
const words = await page.getByRole('heading', { name: 'Custom Autocomplete Words', exact: true }).evaluate(heading => {
  const element = heading.closest('.comfy-modal')
  return { rect: element?.getBoundingClientRect().toJSON(), display: element && getComputedStyle(element).display, position: element && getComputedStyle(element).position }
})
const result = { setting, words, frontendCommit: process.env.FRONTEND_COMMIT, browser: browser.version(), backend: (await (await page.request.get('http://localhost:8188/system_stats')).json()).system.comfyui_version, geometry, loaded }
writeFileSync(`.repro/issue-25014/${label}.json`, JSON.stringify(result, null, 2))
await page.screenshot({ path: `.repro/issue-25014/${label}.png` })
console.log(JSON.stringify(result, null, 2))
await browser.close()
