import { chromium } from '@playwright/test'

const base = 'http://localhost:8188'
const usersUrl = base + '/api/users'
const username = 'factory-repro-26132'
const usersResponse = await fetch(usersUrl)
if (!usersResponse.ok) throw new Error('Could not list local users')
const { users } = await usersResponse.json()
let userId = Object.entries(users).find(([, name]) => name === username)?.[0]
if (!userId) {
  const created = await fetch(usersUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username }),
  })
  if (!created.ok) throw new Error('Could not create local user')
  userId = await created.json()
}

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1350, height: 950 } })
  await page.goto(usersUrl)
  await page.evaluate(id => localStorage.setItem('Comfy.userId', id), userId!)
  await page.goto(base)
  await page.waitForFunction(() => window.app?.extensionManager)
  await page.getByTestId('app-loading-overlay').waitFor({ state: 'hidden' })

  const cases = []
  for (const operation of ['same', 'switch']) {
    await page.evaluate(() => {
      const { app, LiteGraph } = window
      app.graph.clear()
      const target = LiteGraph.createNode('ByteDance2ReferenceNodeV2')
      if (!target) throw new Error('ByteDance2ReferenceNodeV2 unavailable')
      target.pos = [590, 140]
      app.graph.add(target)
    })

    for (let i = 1; i <= 4; i++) {
      const name = 'model.reference_images.image_' + i
      await page.waitForFunction(name => window.app.graph.findNodesByType('ByteDance2ReferenceNodeV2')[0].inputs.some(slot => slot.name === name), name)
      await page.evaluate(({ name, i }) => {
        const { app, LiteGraph } = window
        const target = app.graph.findNodesByType('ByteDance2ReferenceNodeV2')[0]
        const source = LiteGraph.createNode('LoadImage')
        if (!source) throw new Error('LoadImage unavailable')
        source.pos = [150, 75 + (i - 1) * 190]
        app.graph.add(source)
        const slot = target.inputs.findIndex(input => input.name === name)
        if (!source.connect(0, target, slot)) throw new Error('Could not connect ' + name)
      }, { name, i })
    }
    cases.push(await page.evaluate(operation => {
      const target = window.app.graph.findNodesByType('ByteDance2ReferenceNodeV2')[0]
      const model = target.widgets?.find(w => w.name === 'model')
      if (!model) throw new Error('No model widget')
      const snapshot = { linked() { return target.inputs
        .filter(input => input.name.startsWith('model.reference_images.') && input.link != null)
        .map(input => ({ name: input.name, link: input.link })) } }
      const before = snapshot.linked()
      const source = model.value
      const variant = ['Seedance 2.6 Flash', 'Seedance 2.5 Flash']
        .find(option => model.options?.values?.includes(option))
      if (operation === 'switch' && !variant) throw new Error('No Flash variant')
      model.value = operation === 'same' ? model.value : variant
      return { operation, source, destination: model.value, before, after: snapshot.linked() }
    }, operation))
  }
  await page.screenshot({ path: process.env.REPRO_SCREENSHOT ?? '.repro/issue-26132/result.png' })
  const { system } = await (await fetch(base + '/api/system_stats')).json()
  console.log(JSON.stringify({ browser: browser.version(), backend: system.comfyui_version, cases }, null, 2))
} finally {
  await browser.close()
}
