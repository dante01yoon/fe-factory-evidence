import { readFileSync } from 'node:fs'

import { chromium } from '@playwright/test'

async function run() {
  const base = 'http://localhost:8188'
  const workflow = JSON.parse(
    readFileSync('.repro/issue-26157/workflow.json', 'utf8'),
  )
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 2,
    })
    const username = 'factory-connector-repro'
    const users = await (await page.request.get(base + '/api/users')).json()
    const id =
      Object.entries(users.users).find(([, name]) => name === username)?.[0] ??
      (await (
        await page.request.post(base + '/api/users', { data: { username } })
      ).json())
    await page.addInitScript('globalThis.__name = (value) => value')
    await page.goto(base + '/api/users')
    await page.evaluate((id) => localStorage.setItem('Comfy.userId', id), id)
    const withBackground = process.env.REPRO_CASE === 'background'
    if (withBackground) {
      const encoded = await page.evaluate(() => {
        const canvas = document.createElement('canvas')
        canvas.width = 4096
        canvas.height = 3072
        const context = canvas.getContext('2d')!
        context.fillStyle = '#65828f'
        context.fillRect(0, 0, canvas.width, canvas.height)
        return canvas.toDataURL('image/png').split(',')[1]
      })
      const name = 'factory-connector-background.png'
      const upload = await page.request.post(base + '/api/upload/image', {
        multipart: {
          image: {
            name,
            mimeType: 'image/png',
            buffer: Buffer.from(encoded, 'base64'),
          },
          overwrite: 'true',
          type: 'input',
        },
      })
      if (!upload.ok())
        throw new Error(`Input upload failed: ${upload.status()}`)
      for (const node of workflow.nodes.filter(
        (node) => node.type === 'LoadImage',
      )) {
        node.widgets_values[0] = name
      }
    }
    await page.goto(base)
    await page.waitForFunction(() => window.app?.extensionManager)
    if (process.env.REPRO_PALETTE) {
      await page.evaluate(
        (palette) =>
          window.app!.extensionManager.setting.set(
            'Comfy.ColorPalette',
            palette,
          ),
        process.env.REPRO_PALETTE,
      )
    }
    await page.evaluate(
      async ({ workflow, withBackground }) => {
        const app = window.app!
        await app.extensionManager.setting.set('Comfy.VueNodes.Enabled', true)
        await app.loadGraphData(workflow)
        if (withBackground) {
          await app.refreshComboInNodes()
          for (const id of [11, 55]) {
            const node = app.graph.getNodeById(id)!
            const widget = node.widgets?.find(
              (widget) => widget.name === 'image',
            )
            if (!widget) throw new Error('Load Image widget missing')
            widget.value = 'factory-connector-background.png'
            widget.callback?.(widget.value, app.canvas, node, [0, 0])
          }
        }
        app.canvas.centerOnNode(app.graph.getNodeById(49)!)
        app.canvas.setDirty(true, true)
      },
      { workflow, withBackground },
    )
    const dot = page
      .locator('[data-node-id="49"] [data-testid="slot-dot"]')
      .first()
    await dot.waitFor()
    await page.mouse.move(12, 12)
    await page.evaluate(() => document.fonts.ready.then(() => true))
    const measurements = await page.evaluate(async () => {
      const app = window.app!
      const canvas = app.canvas
      const target = app.graph.getNodeById(49)!
      const source = app.graph.getNodeById(33)!
      const render = canvas._renderAllLinkSegments
      let drawn: { start: number[]; end: number[] } | undefined
      canvas._renderAllLinkSegments = function (...args) {
        const [, link, start, end] = args
        if (link.id === 80)
          drawn = { start: Array.from(start), end: Array.from(end) }
        return render.apply(this, args)
      }
      canvas.setDirty(true, true)
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      )
      canvas._renderAllLinkSegments = render
      const bounds = canvas.canvas.getBoundingClientRect()
      function measure(
        nodeId: number,
        direction: 'input' | 'output',
        slot: number,
        endpoint: number[] | undefined,
        fallback: ArrayLike<number>,
      ) {
        const dot = document.querySelector(
          `[data-node-id="${nodeId}"] [data-slot-key="${nodeId}-${direction === 'input' ? 'in' : 'out'}-${slot}"]`,
        )
        const rect = dot?.getBoundingClientRect()
        if (!rect)
          return {
            nodeId,
            direction,
            slot,
            unavailable: true,
            keys: [
              ...document.querySelectorAll(
                `[data-node-id="${nodeId}"] [data-slot-key]`,
              ),
            ].map((el) => el.getAttribute('data-slot-key')),
          }
        const point = canvas.convertOffsetToCanvas(
          Array.from(endpoint ?? fallback) as [number, number],
        )
        const socket = [rect.x + rect.width / 2, rect.y + rect.height / 2]
        const line = [point[0] + bounds.x, point[1] + bounds.y]
        return {
          nodeId,
          direction,
          slot,
          socket,
          line,
          deltaCssPx: [line[0] - socket[0], line[1] - socket[1]],
        }
      }
      const localPreviews = performance
        .getEntriesByType('resource')
        .filter((entry) =>
          entry.name.includes('factory-connector-background.png'),
        ).length
      const imageWidget = app.graph
        .getNodeById(11)
        ?.widgets?.find((widget) => widget.name === 'image')
      return {
        localPreviews,
        imageValue: imageWidget?.value,
        targetInputs: target.inputs.map(({ name, type, widget, link }) => ({
          name,
          type,
          widget,
          link,
        })),
        targetRows: [
          ...document.querySelectorAll('[data-node-id="49"] [data-slot-key]'),
        ].map((el) => ({
          key: el.getAttribute('data-slot-key'),
          text: el
            .closest('[data-slot-type], [data-widget-name]')
            ?.textContent?.trim(),
          y: el.getBoundingClientRect().y,
        })),
        link: 80,
        rendered: Boolean(drawn),
        scale: canvas.ds.scale,
        input: measure(
          49,
          'input',
          app.graph.getLink(80)!.target_slot,
          drawn?.end,
          target.getInputPos(app.graph.getLink(80)!.target_slot),
        ),
        output: measure(33, 'output', 2, drawn?.start, source.getOutputPos(2)),
      }
    })
    await page.screenshot({
      path: `.repro/issue-26157/${process.env.REPRO_BUILD ?? 'main'}.png`,
    })
    console.log(
      JSON.stringify(
        {
          chromium: browser.version(),
          withBackground,
          palette: await page.locator(':root').getAttribute('data-theme'),
          ...measurements,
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
