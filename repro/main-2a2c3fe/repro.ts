import { chromium } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const output = join(dirname(fileURLToPath(import.meta.url)), process.env.REPRO_BUILD ?? 'main')
await mkdir(output, { recursive: true })
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
await page.addInitScript('globalThis.__name = (value) => value')
const errors: string[] = []
page.on('pageerror', error => errors.push(error.message))
const users = await (await page.request.get('http://localhost:8188/api/users')).json()
let userId = Object.entries(users.users ?? {}).find(([, name]) => name === 'factory-app-upload')?.[0]
if (!userId) userId = await (await page.request.post('http://localhost:8188/api/users', { data: { username: 'factory-app-upload' } })).json()
await page.goto('http://localhost:8188/api/users')
await page.evaluate(id => localStorage.setItem('Comfy.userId', id), userId)
await page.goto('http://localhost:8188/')
await page.waitForFunction(() => window.app?.canvas && window.LiteGraph?.registered_node_types.LoadImage)
await page.evaluate(async () => {
  const app = window.app
  await app.loadGraphData({ version: 0.4, nodes: [], links: [], groups: [], config: {}, extra: {}, last_node_id: 0, last_link_id: 0 })
  const node = window.LiteGraph.createNode('LoadImage')!
  app.rootGraph.add(node)
  node.pos = [100, 200]
  node.widgets!.find(widget => widget.name === 'image')!.value = ''
  const save = window.LiteGraph.createNode('SaveImage')!
  app.rootGraph.add(save)
  node.connect(0, save, 0)
  const workflow = app.rootGraph.serialize()
  workflow.extra = { ...workflow.extra, linearData: { inputs: [[String(node.id), 'image']], outputs: [String(save.id)] }, linearMode: true }
  await app.loadGraphData(workflow)
})
const skip = page.getByRole('button', { name: 'Skip', exact: true })
if (await skip.waitFor({ state: 'visible', timeout: 3000 }).then(() => true).catch(() => false)) await skip.click()
await page.getByText('image', { exact: true }).first().waitFor()
await page.screenshot({ path: join(output, 'initial.png') })
const selected = []
for (const [entry, trigger] of [
  ['preview', page.getByTestId('drop-zone-indicator')],
  ['upload-control', page.locator('[data-part="dropdown-upload"]')],
] as const) {
  const filename = `factory-app-${entry}.png`
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), trigger.click()])
  const [response] = await Promise.all([
    page.waitForResponse((response) => new URL(response.url()).pathname.endsWith('/upload/image')),
    chooser.setFiles({ name: filename, mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAeElEQVR4nO3PQQkAMAzAwIqdpumtiD2OQSACLjPn/p0XNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWvDWAudAoOKSjLUFAAAAAElFTkSuQmCC', 'base64') }),
  ])
  await page.waitForFunction((expected) => {
    const preview = document.querySelector<HTMLImageElement>('[data-testid="drop-zone-indicator"] img')
    return preview?.src.includes(expected) && preview.complete && preview.naturalWidth > 0
  }, filename, { timeout: 10000 }).catch(() => undefined)
  const state = await page.evaluate(() => {
    const node = window.app.rootGraph.nodes.find((node) => node.type === 'LoadImage')
    const preview = document.querySelector<HTMLImageElement>('[data-testid="drop-zone-indicator"] img')
    return {
      widgetValue: node?.widgets?.find((widget) => widget.name === 'image')?.value,
      previewWidth: preview?.naturalWidth ?? 0,
      previewUrl: preview?.getAttribute('src') ?? null,
    }
  })
  selected.push({ entry, status: response.status(), expectedFilename: filename, ...state })
  await page.screenshot({ path: join(output, `${entry}.png`) })
}
const result = { browser: browser.version(), selected, errors }
console.log(JSON.stringify(result, null, 2))
await writeFile(join(output, 'measurements.json'), JSON.stringify(result, null, 2) + '\n')
await browser.close()
