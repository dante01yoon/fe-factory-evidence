import { chromium } from '@playwright/test'
import { writeFile } from 'node:fs/promises'

const base = 'http://localhost:8188'
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
const users = await (await page.request.get(`${base}/api/users`)).json()
const userId = Object.entries(users.users).find(([, name]) => name === 'factory-25221')?.[0] ?? await (await page.request.post(`${base}/api/users`, { data: { username: 'factory-25221' } })).json()
await page.request.post(`${base}/api/settings`, { headers: { 'Comfy-User': userId }, data: { 'Comfy.TutorialCompleted': true, 'Comfy.VueNodes.Enabled': true, 'Comfy.ColorPalette': 'dark', 'Comfy.EnableTooltips': true } })
await page.goto(`${base}/api/users`)
await page.evaluate((id) => localStorage.setItem('Comfy.userId', id), userId)
await page.goto(base)
await page.waitForFunction(() => window.app?.graph && window.LiteGraph)
await page.evaluate(async () => {
  const app = window.app!
  await app.loadGraphData({ nodes: [], links: [], version: 0.4 })
  const node = window.LiteGraph!.createNode('UNETLoader')!
  app.graph.add(node)
  node.pos = [150, 150]
  node.size = [270, 110]
  node.widgets!.find((w) => w.name === 'unet_name')!.value = 'long_test_diffusion_model_filename_for_hidden_label.safetensors'
  app.canvas.ds.scale = 1
  app.canvas.ds.offset = [0, 0]
})
const label = page.getByTestId('widget-layout-field-label').filter({ hasText: 'unet_name' })
await label.waitFor({ state: 'attached' })
const scope = label.locator('xpath=..')
await scope.hover()
const dimensions = await label.evaluate((el) => {
  const range = document.createRange()
  range.selectNodeContents(el)
  const style = getComputedStyle(el)
  return { label: el.textContent, width: el.getBoundingClientRect().width, textWidth: range.getBoundingClientRect().width, padding: parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) }
})
await page.getByRole('tooltip').waitFor()
const output = { browser: browser.version(), dimensions, tooltip: await page.getByRole('tooltip').allTextContents() }
await page.screenshot({ path: new URL('labels-main.png', import.meta.url).pathname })
await writeFile(new URL('measured.json', import.meta.url), JSON.stringify(output, null, 2))
console.log(JSON.stringify(output, null, 2))
await browser.close()
