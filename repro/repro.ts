import { chromium, type Locator } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'

const base = 'http://localhost:8188'
const username = 'factory-25221'
const browser = await chromium.launch()

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const usersResponse = await page.request.get(`${base}/api/users`)
  if (!usersResponse.ok()) throw new Error(`GET users: ${usersResponse.status()}`)
  const { users } = await usersResponse.json()
  let userId = Object.entries(users).find(([, name]) => name === username)?.[0]
  if (!userId) {
    const response = await page.request.post(`${base}/api/users`, {
      data: { username },
    })
    if (!response.ok()) throw new Error(`POST users: ${response.status()}`)
    userId = await response.json()
  }
  if (!userId) throw new Error('Missing local user ID')
  const settings = await page.request.post(`${base}/api/settings`, {
    headers: { 'Comfy-User': userId },
    data: {
      'Comfy.TutorialCompleted': true,
      'Comfy.VueNodes.Enabled': true,
      'Comfy.ColorPalette': 'dark',
      'Comfy.EnableTooltips': true,
    },
  })
  if (!settings.ok()) throw new Error(`POST settings: ${settings.status()}`)
  await page.goto(`${base}/api/users`)
  await page.evaluate((id) => localStorage.setItem('Comfy.userId', id), userId)
  await page.goto(base)
  await page.waitForFunction(() => window.app?.graph && window.LiteGraph)
  await page.evaluate(async () => {
    const app = window.app!
    await app.loadGraphData({ nodes: [], links: [], version: 0.4 })
    app.canvas.ds.scale = 1
    app.canvas.ds.offset = [0, 0]
    const cases = [
      [270, 'long_test_diffusion_model_filename_for_hidden_label.safetensors'],
      [270, 'short.safetensors'],
      [680, 'long_test_diffusion_model_filename_for_hidden_label.safetensors'],
    ] as const
    cases.forEach(([width, filename], index) => {
      const node = window.LiteGraph!.createNode('UNETLoader')!
      app.graph.add(node)
      node.pos = [130, 180 + 160 * index]
      node.setSize([width, 110])
      node.widgets!.find((widget) => widget.name === 'unet_name')!.value = filename
    })
  })
  const labels = page.getByTestId('widget-layout-field-label').filter({
    hasText: 'unet_name',
  })
  await labels.nth(2).waitFor({ state: 'attached' })
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  const rows = await measure(labels)
  await page.screenshot({ path: new URL('labels-main.png', import.meta.url).pathname })
  await labels.first().locator('..').hover()
  const tooltip = page.getByRole('tooltip')
  await tooltip.waitFor()
  await page.screenshot({ path: new URL('labels-hover.png', import.meta.url).pathname })
  const tooltipText = await tooltip.innerText()
  await page.mouse.move(10, 10)
  const workflow = JSON.parse(await readFile(
    'browser_tests/assets/missing/missing_model_promoted_widget.json', 'utf8',
  ))
  delete workflow.models
  const host = workflow.nodes[0]
  workflow.nodes = [
    [270, 'long_test_model_filename_that_uses_the_whole_widget_row.safetensors'],
    [270, 'short.safetensors'],
    [680, 'long_test_model_filename_that_uses_the_whole_widget_row.safetensors'],
  ].map(([width, filename], index) => ({
    ...host,
    id: index + 2,
    pos: [130, 180 + index * 160],
    size: [width, 100],
    widgets_values: [filename],
  }))
  workflow.last_node_id = 4
  await page.evaluate(async (graph) => {
    const app = window.app!
    await app.loadGraphData(graph)
    app.canvas.ds.scale = 1
    app.canvas.ds.offset = [0, 0]
  }, workflow)
  const promotedLabels = page.getByTestId('widget-layout-field-label').filter({
    hasText: 'ckpt_name',
  })
  await promotedLabels.nth(2).waitFor({ state: 'attached' })
  const subgraphRows = await measure(promotedLabels)
  await page.screenshot({ path: new URL('labels-subgraph.png', import.meta.url).pathname })
  const stats = await (await page.request.get(`${base}/api/system_stats`)).json()
  const output = {
    browser: browser.version(),
    backend: stats.system.comfyui_version,
    os: stats.system.os,
    rows,
    tooltip: tooltipText,
    subgraphRows,
  }
  const json = JSON.stringify(output, null, 2)
  await writeFile(new URL('measured.json', import.meta.url), json + '\n')
  console.log(json)
} finally {
  await browser.close()
}

async function measure(labels: Locator) {
  return labels.evaluateAll((elements) =>
    elements.map((label) => {
      const field = label.closest('[data-part="widget-field"]')!
      const value = field.querySelector<HTMLElement>('[data-value]')!
      const node = label.closest('[data-node-id]')!
      const range = document.createRange()
      range.selectNodeContents(label)
      const style = getComputedStyle(label)
      const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)
      const labelWidth = label.getBoundingClientRect().width
      return {
        nodeWidth: node.getBoundingClientRect().width,
        filename: value.dataset.value,
        label: label.textContent?.trim(),
        labelWidth,
        padding,
        labelContentWidth: labelWidth - padding,
        labelTextWidth: range.getBoundingClientRect().width,
      }
    }),
  )
}
