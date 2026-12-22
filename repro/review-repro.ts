import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(fileURLToPath(import.meta.url))
const phase = process.argv[2] ?? 'main'
const users = await (await fetch('http://localhost:8188/api/users')).json()
const userId = Object.entries(users.users).find(([, name]) => name === 'factory-triage')?.[0]
if (!userId) throw new Error('Create factory-triage through /api/users first')
const browser = await chromium.launch({ headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } })
  await page.goto('http://localhost:8188/api/users')
  await page.evaluate((id) => localStorage.setItem('Comfy.userId', id), userId)
  await page.goto('http://localhost:8188/')
  await page.waitForFunction(() => window.app?.graph && window.LiteGraph && document.querySelector('#graph-canvas'))
  const expected = JSON.parse(await readFile(path.join(root, 'workflow.json'), 'utf8'))
  const results = []
  for (const name of ['control.png', 'legacy.webp', 'ausboss-v2.27-layout.webp', 'object.webp', 'deep-workflow.webp', 'deep-prompt.webp']) {
    await page.evaluate(async () => {
      await window.app.loadGraphData({ nodes: [], links: [], groups: [], config: {}, extra: {}, version: 0.4 })
    })
    const bytes = await readFile(path.join(root, name))
    await page.evaluate(async ({ data, name }) => {
      const file = new File([new Uint8Array(data)], name, { type: name.endsWith('.png') ? 'image/png' : 'image/webp' })
      await window.app.handleFile(file, 'file_drop')
      window.app.canvas.draw(true, true)
    }, { data: [...bytes], name })
    const state = await page.evaluate(() => ({
      nodes: window.app.graph._nodes.map((node) => ({ type: node.type, pos: [...node.pos] })),
      groups: window.app.graph._groups.length
    }))
    const preserved = state.groups === expected.groups.length && JSON.stringify(state.nodes.map((n) => n.pos)) === JSON.stringify(expected.nodes.map((n) => n.pos))
    results.push({ file: name, preserved, ...state })
    if (name === 'ausboss-v2.27-layout.webp') await page.screenshot({ path: path.join(root, `${phase}.png`) })
  }
  const output = { browser: browser.version(), os: process.platform, results }
  await writeFile(path.join(root, `${phase}.json`), JSON.stringify(output, null, 2))
  console.log(JSON.stringify(output, null, 2))
} finally {
  await browser.close()
}
