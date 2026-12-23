import { chromium, expect } from '@playwright/test'
import type { WebSocketRoute } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'

const base = 'http://localhost:8188'
const label = process.env.REPRO_LABEL ?? 'main'
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } })
  await page.addInitScript('window.__name = (fn) => fn')
  const username = 'factory-25945'
  const { users } = await (await page.request.get(base + '/api/users')).json()
  const userId = Object.keys(users ?? {}).find((id) => users[id] === username)
    ?? await (await page.request.post(base + '/api/users', { data: { username } })).json()
  const settings = await page.request.post(base + '/api/devtools/set_settings', {
    data: { 'Comfy.userId': userId, 'Comfy.TutorialCompleted': true, 'Comfy.VueNodes.Enabled': true },
  })
  expect(settings.ok()).toBe(true)
  const { system } = await (await page.request.get(base + '/api/system_stats')).json()
  const upload = await page.request.post(base + '/api/upload/image', {
    headers: { 'Comfy-User': userId },
    multipart: {
      image: {
        name: `factory-25945-${Date.now()}.glb`,
        mimeType: 'model/gltf-binary',
        buffer: await readFile('browser_tests/assets/animated_triangle.glb'),
      },
      subfolder: '3d',
      overwrite: 'true',
    },
  })
  expect(upload.ok(), await upload.text()).toBe(true)
  const { name, subfolder } = await upload.json()

  const executed: { prompt_id: string; node: string; output: { '3d'?: { filename: string }[] } }[] = []
  const clientIds: string[] = []
  const loads: { filename: string; status: number }[] = []
  const buffered: (string | Buffer)[] = []
  let browserSocket: WebSocketRoute | undefined
  let bufferExecution = true
  await page.routeWebSocket((url) => url.pathname === '/ws', (socket) => {
    browserSocket = socket
    const server = socket.connectToServer()
    server.onMessage((message) => {
      if (typeof message === 'string') {
        const { type, data } = JSON.parse(message)
        if (type === 'status' && data.sid) clientIds.push(data.sid)
        if (type === 'executed') executed.push(data)
        if (bufferExecution && data?.prompt_id) {
          buffered.push(message)
          return
        }
      }
      socket.send(message)
    })
  })
  page.on('response', (response) => {
    const url = new URL(response.url())
    const filename = url.searchParams.get('filename')
    if (url.pathname.endsWith('/view') && filename?.startsWith('preview3d_advanced_'))
      loads.push({ filename, status: response.status() })
  })
  await page.goto(base + '/api/users')
  await page.evaluate((id) => localStorage.setItem('Comfy.userId', id), userId)
  await page.goto(base)
  await page.waitForFunction(() => window.app?.canvas && window.LiteGraph?.registered_node_types?.Preview3DAdvanced)
  await page.getByTestId('app-loading-overlay').waitFor({ state: 'hidden' })
  await expect.poll(() => clientIds.length).toBeGreaterThan(0)

  const before = await page.evaluate(() => window.app.extensions.some((extension) => extension.name === 'Comfy.Preview3DAdvanced'))
  expect(before).toBe(false)
  await page.evaluate(async () => {
    const start = window.app.rootGraph.serialize()
    await window.app.loadGraphData({
      ...start, links: [], groups: [], definitions: undefined,
      nodes: [{ id: 1, type: 'Preview3DAdvanced', pos: [200, 120], size: [400, 550], flags: {}, order: 0, mode: 0, properties: {} }],
    })
  })
  const state = () => page.evaluate(() => {
    const node = window.app.rootGraph.getNodeById(1)
    return {
      graphNodes: window.app.rootGraph.nodes.map(({ type }) => type),
      registered: window.app.extensions.some(({ name }) => name === 'Comfy.Preview3DAdvanced'),
      handler: typeof node?.onExecuted,
      model: node?.properties['Last Time Model File'] ?? null,
    }
  })
  const afterLoad = await state()
  expect(afterLoad.graphNodes).toEqual(['Preview3DAdvanced'])

  await page.route('**/api/prompt', async (route) => {
    if (route.request().method() !== 'POST') return route.fallback()
    const data = route.request().postDataJSON()
    const preview = data.prompt['1']
    if (preview.class_type !== 'Preview3DAdvanced') throw new Error('Unexpected prompt')
    preview.inputs.model_3d = ['2', 0]
    data.prompt['2'] = {
      class_type: 'Load3DAdvanced',
      inputs: { model_file: subfolder + '/' + name, viewport_state: {}, width: 512, height: 512 },
    }
    await route.continue({ postData: data })
  })
  const submission = page.waitForResponse((response) =>
    new URL(response.url()).pathname === '/api/prompt' && response.request().method() === 'POST')
  await page.evaluate(() => window.app.queuePrompt(0, 1))
  const prompt = await submission
  expect(prompt.ok(), await prompt.text()).toBe(true)
  const { prompt_id } = await prompt.json()
  bufferExecution = false
  for (const frame of buffered) browserSocket?.send(frame)
  const execution = () => executed.find((item) => item.prompt_id === prompt_id && item.node === '1')
  await expect.poll(() => execution()?.output['3d']?.length).toBe(1)
  const output = execution()?.output['3d']?.[0]
  if (afterLoad.registered) {
    await expect.poll(() => loads.some(({ filename, status }) => filename === output?.filename && status === 200), { timeout: 15000 }).toBe(true)
  } else {
    await page.evaluate(() => new Promise<void>((done) => {
      const end = performance.now() + 1500
      const frame = () => performance.now() >= end ? done() : requestAnimationFrame(frame)
      requestAnimationFrame(frame)
    }))
  }
  const result = {
    commit: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    frontend: JSON.parse(await readFile('package.json', 'utf8')).version,
    backend: system.comfyui_version,
    browser: browser.version(),
    platform: process.platform,
    before, afterLoad, output, loads,
    afterExecution: await state(),
  }
  const json = JSON.stringify(result, null, 2) + '\n'
  await writeFile(new URL(label + '-measurements.json', import.meta.url), json)
  await page.screenshot({ path: new URL(label + '.png', import.meta.url).pathname })
  console.log(json)
} finally {
  await browser.close()
}
