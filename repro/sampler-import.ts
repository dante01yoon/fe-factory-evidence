import { execFileSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { crc32, deflateSync } from 'node:zlib'

import { chromium } from '@playwright/test'

const origin = 'http://localhost:8188'
const output = new URL('./', import.meta.url)
const username = 'factory-triage-25014'

function pngChunk(type: string, data: Buffer) {
  const chunk = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const checksum = Buffer.alloc(4)
  checksum.writeUInt32BE(crc32(chunk))
  return Buffer.concat([length, chunk, checksum])
}

function makePng(parameters: string) {
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    pngChunk('IHDR', Buffer.from('00000001000000010802000000', 'hex')),
    pngChunk('tEXt', Buffer.from('parameters\0' + parameters, 'latin1')),
    pngChunk('IDAT', deflateSync(Buffer.from([0, 120, 120, 120]))),
    pngChunk('IEND', Buffer.alloc(0)),
  ]).toString('base64')
}

const fixtures = [
  {
    name: 'parsed-summary',
    parameters: JSON.stringify(
      {
        prompt: 'A gray square',
        negative_prompt: '',
        Sampler: 'DPM++ 2M',
        'Schedule type': 'Karras',
        'CFG scale': '5',
        Size: '896x1152',
        Version: 'v1.10.1',
      },
      null,
      2,
    ),
  },
  {
    name: 'classic-infotext',
    parameters:
      'A gray square\nNegative prompt: \nSteps: 20, Sampler: DPM++ 2M, Schedule type: Karras, CFG scale: 5, Seed: 100, Size: 896x1152, Version: v1.10.1',
  },
  ...['DPM++ 2M SDE GPU', 'DPM++ 3M SDE GPU'].map((sampler, index) => ({
    name: index === 0 ? 'infotext-2m-sde-gpu' : 'infotext-3m-sde-gpu',
    parameters:
      'A gray square\nNegative prompt: \nSteps: 20, Sampler: ' +
      sampler +
      ', Schedule type: Karras, CFG scale: 5, Seed: 100, Size: 896x1152, Version: v1.10.1',
  })),
]

const browser = await chromium.launch()
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  })
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  const usersResponse = await page.request.get(origin + '/api/users')
  if (!usersResponse.ok()) throw new Error('Could not retrieve local users')
  const { users } = await usersResponse.json()
  let userId = Object.entries(users).find(([, name]) => name === username)?.[0]
  if (!userId) {
    const created = await page.request.post(origin + '/api/users', {
      data: { username },
    })
    if (!created.ok())
      throw new Error('Could not create the local reproduction user')
    userId = await created.json()
  }
  await page.goto(origin + '/api/users')
  await page.evaluate(
    (id) => localStorage.setItem('Comfy.userId', String(id)),
    userId,
  )
  await page.goto(origin + '/')
  await page
    .waitForFunction(
      () =>
        window.app?.extensionManager &&
        window.LiteGraph?.registered_node_types.KSampler,
      null,
      { timeout: 60000 },
    )
    .catch(async (error) => {
      console.error(await page.locator('body').innerText(), errors)
      throw error
    })

  const snapshot = () =>
    page.evaluate(() => ({
      nodeCount: window.app.rootGraph.nodes.length,
      samplers: window.app.rootGraph.nodes
        .filter((node) => node.type === 'KSampler')
        .map((node) => ({
          value: node.widgets?.find((widget) => widget.name === 'sampler_name')
            ?.value,
          steps: node.widgets?.find((widget) => widget.name === 'steps')?.value,
        })),
    }))
  const clearGraph = () =>
    page.evaluate(() =>
      window.app.loadGraphData({
        version: 0.4,
        last_node_id: 0,
        last_link_id: 0,
        nodes: [],
        links: [],
        groups: [],
        config: {},
        extra: {},
      }),
    )
  const results = []
  for (const { name, parameters } of fixtures) {
    await clearGraph()
    const before = await snapshot()
    await page.evaluate(
      async ({ name, bytes }) => {
        const buffer = Uint8Array.from(atob(bytes), (character) =>
          character.charCodeAt(0),
        )
        await window.app.handleFile(
          new File([buffer], name + '.png', { type: 'image/png' }),
        )
      },
      { name, bytes: makePng(parameters) },
    )
    const result = { before, after: await snapshot() }
    const toast = page
      .getByText('Unable to find workflow in parsed-summary.png', {
        exact: true,
      })
      .first()
    const toastText =
      name === 'parsed-summary'
        ? await toast.innerText({ timeout: 1500 }).catch(() => null)
        : null
    results.push({ name, ...result, toastText })
    await page.screenshot({ path: new URL(name + '.png', output).pathname })
  }

  const response = await fetch(
    'https://github.com/user-attachments/files/36464729/3m_SDE_GPU_Error.json',
  )
  if (!response.ok)
    throw new Error('Could not retrieve the previously attached workflow JSON')
  const workflow = await response.json()
  const saved = workflow.nodes
    .filter((node) => node.type === 'KSampler')
    .map((node) => ({
      id: node.id,
      sampler:
        node.widgets_values_named?.sampler_name ?? node.widgets_values[4],
    }))
  const loaded = await page.evaluate(async (workflow) => {
    await window.app.loadGraphData(workflow)
    return {
      links: window.app.rootGraph.links.size,
      samplers: window.app.rootGraph.nodes
        .filter((node) => node.type === 'KSampler')
        .map((node) => ({
          id: node.id,
          sampler: node.widgets?.find(
            (widget) => widget.name === 'sampler_name',
          )?.value,
        })),
    }
  }, workflow)

  const info = await (
    await page.request.get(origin + '/api/object_info')
  ).json()
  const extensions: string[] = await (
    await page.request.get(origin + '/api/extensions')
  ).json()
  const stats = await (
    await page.request.get(origin + '/api/system_stats')
  ).json()
  const measurements = {
    frontendCommit: execFileSync('git', ['rev-parse', 'HEAD'], {
      encoding: 'utf8',
    }).trim(),
    frontendVersion: JSON.parse(await readFile('package.json', 'utf8')).version,
    backendVersion: stats.system.comfyui_version,
    backendSamplerOptions: info.KSampler.input.required.sampler_name[0].filter(
      (value: string) =>
        value.includes('dpmpp_2m') || value.includes('dpmpp_3m'),
    ),
    browser: browser.version(),
    extensionAssets: Object.fromEntries(
      ['rgthree-comfy', 'ComfyUI-Custom-Scripts', 'ComfyUI_devtools'].map(
        (pack) => [
          pack,
          extensions.filter((path) =>
            path.startsWith('/extensions/' + pack + '/'),
          ).length,
        ],
      ),
    ),
    smzNodes: Object.keys(info).filter((name) => name.startsWith('smZ')),
    results,
    earlierWorkflow: {
      savedLinks: workflow.links.length,
      savedSamplers: saved,
      loaded,
    },
    errors,
  }
  const json = JSON.stringify(measurements, null, 2)
  await writeFile(new URL('sampler-import.json', output), json + '\n')
  console.log(json)
} finally {
  await browser.close()
}
