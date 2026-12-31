import { chromium, expect } from '@playwright/test'

async function run() {
  const base = 'http://localhost:8188'
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    })
    const username = 'factory-legacy-widget-repro'
    const users = await (await page.request.get(base + '/api/users')).json()
    const id =
      Object.entries(users.users).find(([, name]) => name === username)?.[0] ??
      (await (
        await page.request.post(base + '/api/users', { data: { username } })
      ).json())
    await page.addInitScript('globalThis.__name = (value) => value')
    await page.goto(base + '/api/users')
    await page.evaluate((id) => localStorage.setItem('Comfy.userId', id), id)
    await page.goto(base)
    const type = 'Power Lora Loader (rgthree)'
    await page.waitForFunction(
      (type) =>
        window.app?.canvas && window.LiteGraph?.registered_node_types[type],
      type,
    )
    const nodeId = await page.evaluate(async (type) => {
      const app = window.app!
      await app.extensionManager.setting.set('Comfy.VueNodes.Enabled', true)
      await app.extensionManager.setting.set('Comfy.TutorialCompleted', true)
      app.graph.clear()
      const node = window.LiteGraph.createNode(type)!
      app.graph.add(node)
      node.configure({
        id: node.id,
        type,
        pos: [100, 100],
        size: [420, 180],
        widgets_values: [
          { lora: 'synthetic-a.safetensors', on: true, strength: 0.85 },
          { lora: 'synthetic-b.safetensors', on: true, strength: 1 },
        ],
      })
      app.canvas.centerOnNode(node)
      return node.id
    }, type)
    const row = page
      .locator(`[data-node-id="${nodeId}"] [data-widget-name="lora_1"]`)
      .getByTestId('legacy-widget-canvas')
    await expect(row).toBeVisible()
    const canvases = page.getByTestId('legacy-widget-canvas')
    const panelToggle = page.getByRole('button', {
      name: 'Toggle properties panel',
    })
    const initialCanvases = await canvases.count()
    const measure = async () => {
      const value = await page.evaluate((id) => {
        const node = window.app!.graph.getNodeById(id)!
        const widget = node.widgets!.find((widget) => widget.name === 'lora_1')!
        return widget.value
      }, nodeId)
      const pixels = await row.evaluate((canvas: HTMLCanvasElement) => {
        const rgba = canvas
          .getContext('2d')!
          .getImageData(0, 0, canvas.width, canvas.height).data
        return (
          rgba.reduce(
            (hash, byte) => Math.imul(hash ^ byte, 16777619),
            2166136261,
          ) >>> 0
        )
      })
      return { value, pixels, canvases: await canvases.count() }
    }
    const clickRow = async (x: number) => {
      const bounds = await row.boundingBox()
      if (!bounds) throw new Error('LoRA row is missing')
      await row.click({ position: { x, y: bounds.height / 2 } })
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      )
    }
    const label = process.env.REPRO_BUILD ?? 'main'
    const dragStrength = async () => {
      const x = await page.evaluate((id) => {
        const widget = window
          .app!.graph.getNodeById(id)!
          .widgets!.find((widget) => widget.name === 'lora_1')
        if (!widget || !('hitAreas' in widget))
          throw new Error('Missing LoRA controls')
        const areas = widget.hitAreas as {
          strengthVal: { bounds: [number, number] }
        }
        const [left, width] = areas.strengthVal.bounds
        return left + width / 2
      }, nodeId)
      const bounds = await row.boundingBox()
      if (!bounds) throw new Error('LoRA row is missing')
      const scale = await row.evaluate(
        (canvas) =>
          canvas.getBoundingClientRect().width /
          (canvas as HTMLCanvasElement).clientWidth,
      )
      const start = bounds.x + x * scale
      const y = bounds.y + bounds.height / 2
      await page.mouse.move(start, y)
      await page.mouse.down()
      await page.mouse.move(start - 8 * scale, y, { steps: 4 })
      await page.mouse.up()
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      )
    }
    const initial = await measure()
    await clickRow(18)
    const closed = await measure()
    await panelToggle.click()
    await page.evaluate((id) => {
      const app = window.app!
      app.canvas.selectNode(app.graph.getNodeById(id)!)
    }, nodeId)
    await expect.poll(() => canvases.count()).toBeGreaterThan(initialCanvases)
    const selectedBefore = await measure()
    await clickRow(18)
    const selectedAfter = await measure()
    await dragStrength()
    const selectedStrength = await measure()
    await page.screenshot({ path: `.repro/issue-26271/${label}-selected.png` })
    await page.evaluate(() => window.app!.canvas.deselectAll())
    await expect(canvases).toHaveCount(initialCanvases)
    await panelToggle.click()
    const deselectedBefore = await measure()
    await clickRow(18)
    const deselectedAfter = await measure()
    await dragStrength()
    const deselectedStrength = await measure()
    await page.screenshot({ path: `.repro/issue-26271/${label}.png` })
    console.log(
      JSON.stringify(
        {
          chromium: browser.version(),
          initial,
          closed,
          selectedBefore,
          selectedAfter,
          selectedStrength,
          deselectedBefore,
          deselectedAfter,
          deselectedStrength,
        },
        null,
        2,
      ),
    )
  } finally {
    await browser.close()
  }
}

void run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
