import { chromium, request } from '@playwright/test'
import { join } from 'node:path'

const origin = 'http://localhost:8188'
const api = await request.newContext({ baseURL: origin })
const username = 'factory-issue-26064'
const usersResponse = await api.get('/api/users')
if (!usersResponse.ok()) throw new Error('Could not list local users')
const { users } = await usersResponse.json()
let userId = Object.keys(users).find((id) => users[id] === username)
if (!userId) {
  const response = await api.post('/api/users', { data: { username } })
  if (!response.ok()) throw new Error('Could not create local test user')
  userId = await response.json()
}
const versionResponse = await api.get('/api/system_stats')
const { system } = await versionResponse.json()
await api.dispose()

const browser = await chromium.launch()
const results = []
try {
  for (const waitBeforeDrop of [0, 1200]) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 920 } })
    const pageErrors: string[] = []
    await page.addInitScript("globalThis.__name = (value) => value")
    page.on('pageerror', (error) => pageErrors.push(error.message))
    await page.goto(origin + '/api/users')
    await page.evaluate((id) => localStorage.setItem('Comfy.userId', id!), userId)
    await page.goto(origin)
    await page.waitForFunction(() =>
      window.app?.extensionManager?.workflow?.activeWorkflow &&
      window.LiteGraph?.registered_node_types.Note &&
      document.querySelector('#graph-canvas'),
    )
    await page.evaluate(async () => {
      const { app, LiteGraph } = window
      await app.extensionManager.command.execute('Comfy.NewBlankWorkflow', {
        metadata: { source: 'commandPalette' },
      })
      const note = LiteGraph.createNode('Note')
      note.pos = [260, 150]
      app.graph.add(note)
      note.widgets[0].value = 'Original note'
      app.extensionManager.workflow.activeWorkflow.changeTracker.checkState()
    })
    await page.mouse.click(950, 620)
    await page.waitForTimeout(2000)
    const measurement = await page.evaluate(async (waitBeforeDrop) => {
      const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
      const { app } = window
      const original = app.extensionManager.workflow.activeWorkflow
      const [note] = app.graph.nodes
      if (!original.isTemporary || app.graph.nodes.length !== 1 ||
          note.type !== 'Note' || note.widgets[0].value !== 'Original note') {
        throw new Error('Expected a temporary workflow with one original Note')
      }
      const dbName = 'comfy-workflow-drafts'
      if (!(await indexedDB.databases()).some(({ name }) => name === dbName)) {
        throw new Error('Expected the workflow draft IndexedDB database')
      }
      const run = crypto.randomUUID()
      const editedText = 'Edited original note ' + run
      const importedText = 'Imported note ' + run
      const originalGraphId = app.graph.id
      const importedGraphId = crypto.randomUUID()
      const imported = {
        id: importedGraphId, version: 0.4, last_node_id: 2, last_link_id: 0,
        links: [], groups: [], config: {}, extra: {},
        nodes: [1, 2].map((id) => ({
          id, type: 'Note', pos: [260, 180 * id], size: [300, 150],
          flags: {}, order: id - 1, mode: 0, inputs: [], outputs: [],
          properties: {}, widgets_values: [importedText],
          widgets_values_named: { text: importedText },
        })),
      }
      let duringImport: { originalTabActive: boolean; rootIsOriginal: boolean; rootNodeCount: number } | undefined
      app.registerExtension({
        name: 'factory.draftTiming.' + run,
        async afterConfigureGraph() {
          if (duringImport) return
          duringImport = {
            originalTabActive: app.extensionManager.workflow.activeWorkflow === original,
            rootIsOriginal: app.rootGraph.id === originalGraphId,
            rootNodeCount: app.rootGraph.nodes.length,
          }
          await delay(920)
        },
      })
      const transfer = new DataTransfer()
      transfer.items.add(new File(
        [JSON.stringify(imported)], 'Imported notes.json', { type: 'application/json' },
      ))
      note.widgets[0].value = editedText
      original.changeTracker.checkState()
      if (waitBeforeDrop) await delay(waitBeforeDrop)
      document.querySelector('#graph-canvas')!.dispatchEvent(new DragEvent('drop', {
        dataTransfer: transfer, bubbles: true, cancelable: true, clientX: 420, clientY: 380,
      }))
      await delay(2500)
      const active = app.extensionManager.workflow.activeWorkflow
      if (!duringImport || active === original || app.graph.nodes.length !== 2) {
        throw new Error('Expected the delayed import to open a second workflow')
      }
      const read = <T,>(operation: IDBRequest<T>) => new Promise<T>((resolve, reject) => {
        operation.onsuccess = () => resolve(operation.result)
        operation.onerror = () => reject(operation.error)
      })
      const db = await read(indexedDB.open(dbName))
      try {
        const drafts: { data: string }[] = await read(
          db.transaction('payloads', 'readonly').objectStore('payloads').getAll(),
        )
        return {
          duringImport, originalTab: original.key, importedTab: active.key,
          originalEditDrafts: drafts.filter(({ data }) => data.includes(editedText)).length,
          importedNoteDrafts: drafts.filter(({ data }) => data.includes(importedText)).length,
          importedGraphDrafts: drafts.filter(({ data }) => JSON.parse(data).id === importedGraphId).length,
        }
      } finally {
        db.close()
      }
    }, waitBeforeDrop)
    await page.screenshot({ path: join(import.meta.dirname, waitBeforeDrop ? 'control.png' : 'immediate.png') })
    results.push({ waitBeforeDrop, ...measurement, pageErrors })
    await page.context().close()
  }
  console.log(JSON.stringify({ backend: system.comfyui_version, browser: browser.version(), results }, null, 2))
} finally {
  await browser.close()
}
