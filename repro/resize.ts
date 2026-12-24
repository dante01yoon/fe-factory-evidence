import { writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

async function main() {
  const url = 'http://localhost:8188'
  const output = '.repro/issue-23311'
  const userName = 'factory-resize-23311'
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
    page.setDefaultTimeout(20_000)
    const users = await (await page.request.get(`${url}/api/users`)).json()
    const existing = Object.entries(users.users ?? {}).find(([, name]) => name === userName)
    const userId = existing?.[0] ?? await (await page.request.post(`${url}/api/users`, {
      data: { username: userName },
    })).json()
    if (typeof userId !== 'string') throw new Error('Unable to create local test user')
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto(`${url}/api/users`)
    await page.evaluate((id) => localStorage.setItem('Comfy.userId', id), userId)
    await page.goto(url)
    await page.waitForFunction(() => window.app?.extensionManager)
    await page.getByTestId('app-loading-overlay').waitFor({ state: 'hidden' })
    await page.evaluate(async () => {
      const { app, LiteGraph } = window
      await app.extensionManager.setting.set('Comfy.VueNodes.Enabled', true)
      await app.extensionManager.setting.set('Comfy.Minimap.Visible', false)
      app.graph.clear()
      app.canvas.ds.scale = 1
      app.canvas.ds.offset[0] = 0
      app.canvas.ds.offset[1] = 0
      for (const [type, x] of [['PrimitiveStringMultiline', 100], ['LoadImage', 545], ['KSampler', 880]] as const) {
        const node = LiteGraph.createNode(type)
        if (!node) throw new Error(`Missing core node ${type}`)
        node.pos = [x, 180]
        app.graph.add(node)
      }
      app.canvas.setDirty(true, true)
    })
    const nodes = []
    const settle = () => page.evaluate(() => new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    }))
    for (const type of ['PrimitiveStringMultiline', 'LoadImage', 'KSampler']) {
      const node = page.locator(`[data-node-type="${type}"]`)
      const handle = node.locator('[data-corner="SE"]')
      await handle.waitFor()
      await settle()
      const size = async () => {
        const bounds = await node.boundingBox()
        if (!bounds) throw new Error(`No bounds for ${type}`)
        return { width: bounds.width, height: bounds.height }
      }
      const drag = async (dy: number) => {
        await handle.hover()
        const bounds = await handle.boundingBox()
        if (!bounds) throw new Error(`No resize handle bounds for ${type}`)
        const x = bounds.x + bounds.width / 2
        const y = bounds.y + bounds.height / 2
        await page.mouse.move(x, y)
        await page.mouse.down()
        await page.mouse.move(x, y + dy, { steps: 8 })
        await page.mouse.up()
        await settle()
      }
      const initial = await size()
      await drag(240)
      const expanded = await size()
      await page.screenshot({ path: `${output}/${type}-expanded.png` })
      await drag(-160)
      const shrunk = await size()
      await page.screenshot({ path: `${output}/${type}-shrunk.png` })
      nodes.push({ type, initial, expanded, shrunk })
    }
    const result = { chromium: browser.version(), nodes, pageErrors: errors.length }
    const json = JSON.stringify(result, null, 2)
    await writeFile(`${output}/measurements.json`, json + '\n')
    console.log(json)
  } finally {
    await browser.close()
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1 })
