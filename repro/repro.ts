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
    const fromGallery = process.env.REPRO_CASE === 'gallery'
    await page.goto(base)
    await page.waitForFunction(() => window.app?.canvas)
    await page.evaluate(async () => {
      const settings = window.app!.extensionManager.setting
      await settings.set('Comfy.ColorPalette', 'dark')
      await settings.set('Comfy.VueNodes.Enabled', true)
      await settings.set('Comfy.TutorialCompleted', true)
    })
    if (fromGallery) {
      await page.locator('.templates-tab-button').click()
      const search = page.getByRole('dialog').getByPlaceholder(/^Search/)
      await search.fill('FLUX 3 Image Klein Distilled')
      await page
        .getByTestId('template-workflow-image_flux3_klein_distilled_image_edit')
        .click()
      const open = page.getByTestId('template-workflow-detail').getByRole(
        'button',
        { name: /^(Just open|Open)$/ },
      )
      const templateLoaded = page.waitForFunction(
        () => window.app?.graph.getNodeById(49)?.type === 'Flux3LayoutPrompt',
      )
      if (
        await Promise.race([
          templateLoaded.then(() => false),
          open.waitFor().then(() => true),
        ])
      ) {
        await open.click()
        await templateLoaded
      }
    } else {
      await page.evaluate(
        (workflow) => window.app!.loadGraphData(workflow),
        workflow,
      )
    }
    await page.evaluate((actualSize) => {
      const app = window.app!
      if (actualSize) app.canvas.setZoom(1, [960, 540])
      app.canvas.centerOnNode(app.graph.getNodeById(49)!)
      app.canvas.setDirty(true, true)
    }, process.env.REPRO_ZOOM === '100')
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
      const inputIndex = target.inputs.findIndex(
        (input) => input.name === 'element',
      )
      const linkId = target.inputs[inputIndex]?.link
      const link = linkId == null ? null : app.graph.getLink(linkId)
      if (
        !link ||
        link.origin_id !== source.id ||
        source.outputs[link.origin_slot]?.name !== 'elements'
      )
        throw new Error('Expected elements → element link missing')
      const render = canvas._renderAllLinkSegments
      let drawn: { start: number[]; end: number[] } | undefined
      canvas._renderAllLinkSegments = function (...args) {
        const [, link, start, end] = args
        if (link.id === linkId)
          drawn = { start: Array.from(start), end: Array.from(end) }
        return render.apply(this, args)
      }
      canvas.setDirty(true, true)
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      )
      canvas._renderAllLinkSegments = render
      if (!drawn) throw new Error('The expected link was not drawn')
      const bounds = canvas.canvas.getBoundingClientRect()
      function measure(
        nodeId: number,
        direction: 'input' | 'output',
        slot: number,
        endpoint: number[],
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
        const point = canvas.convertOffsetToCanvas([endpoint[0], endpoint[1]])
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
      const imageSelections = app.graph.nodes
        .filter((node) => node.type === 'LoadImage')
        .map((node) => ({
          value: node.widgets?.find((widget) => widget.name === 'image')?.value,
          loadedPreviewCount:
            node.imgs?.filter(
              (image) => image.complete && image.naturalWidth > 0,
            ).length ?? 0,
        }))
      return {
        imageSelections,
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
        link: linkId,
        rendered: Boolean(drawn),
        scale: canvas.ds.scale,
        input: measure(49, 'input', link.target_slot, drawn.end),
        output: measure(33, 'output', link.origin_slot, drawn.start),
      }
    })
    const build = process.env.REPRO_BUILD ?? 'main'
    await page.screenshot({ path: `.repro/issue-26157/${build}.png` })
    if (process.env.REPRO_ZOOM === '100' && measurements.input.socket && measurements.output.socket) {
      const [inputX, inputY] = measurements.input.socket
      const [outputX, outputY] = measurements.output.socket
      const x = Math.max(0, Math.floor(Math.min(inputX, outputX)) - 220)
      const y = Math.max(0, Math.floor(Math.min(inputY, outputY)) - 60)
      await page.screenshot({
        path: `.repro/issue-26157/${build}-detail.png`,
        clip: {
          x,
          y,
          width: Math.min(1920, Math.ceil(Math.max(inputX, outputX)) + 240) - x,
          height: Math.min(1080, Math.ceil(Math.max(inputY, outputY)) + 150) - y,
        },
      })
    }
    console.log(
      JSON.stringify(
        {
          chromium: browser.version(),
          fromGallery,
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
