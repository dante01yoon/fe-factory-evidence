import { chromium } from '@playwright/test'
import { writeFileSync } from 'node:fs'
const browser = await chromium.launch({headless:true})
const page = await browser.newPage({viewport:{width:1440,height:1000}})
const errors:string[]=[]
page.on('console', m=>{if(m.type()==='error') errors.push(m.text())})
page.on('pageerror', e=>errors.push(e.message))
const label=process.env.REPRO_LABEL ?? 'main'
const base='http://localhost:8188'
const users=await (await page.request.get(base+'/api/users')).json()
let id=Object.entries(users.users).find(([,v])=>v==='triage-25521')?.[0]
if(!id) id=await (await page.request.post(base+'/api/users',{data:{username:'triage-25521'}})).json()
await page.goto(base+'/api/users')
await page.evaluate(id=>localStorage.setItem('Comfy.userId',String(id)),id)
await page.goto(base)
await page.waitForFunction(()=>window.app?.graph && window.LiteGraph?.registered_node_types?.SaveVideo)
await page.locator('#graph-canvas').waitFor()
await page.evaluate(async()=>{await window.app.loadGraphData({last_node_id:0,last_link_id:0,nodes:[],links:[],groups:[],config:{},extra:{},version:0.4})})
const results=[]
for(const codec of ['auto','h264','no-SaveVideo']) {
 errors.length=0
 const result=await page.evaluate(async codec=>{
  const app=window.app
  app.graph.clear()
  let video
  if(codec!=='no-SaveVideo') {
   video=window.LiteGraph.createNode('SaveVideo')
   app.graph.add(video)
   video.pos=[100,150]
   if(codec==='h264') video.widgets.find(w=>w.name==='format.codec').value='h264'
  }
  const clip=window.LiteGraph.createNode('CLIPLoader')
  app.graph.add(clip)
  clip.pos=[650,150]
  app.canvas.selectNodes([clip])
  app.canvas.copyToClipboard()
  app.canvas.graph_mouse=[1000,400]
  const before=app.graph.nodes.length
  let thrown=null
  try {await app.canvas.pasteFromClipboard()} catch(e) {thrown=String(e)}
  return {codec,before,after:app.graph.nodes.length,thrown,widgets:video?.widgets.map(w=>({name:w.name,value:w.value})),combos:video && Object.keys(video.comfyDynamic.dynamicCombo)}
 },codec)
 await page.screenshot({path:new URL(`./${label}-${codec}.png`,import.meta.url).pathname})
 results.push({...result,errors:[...errors]})
}
const output={browser:browser.version(),results}
writeFileSync(new URL(`./${label}.json`,import.meta.url),JSON.stringify(output,null,2))
console.log(JSON.stringify(output,null,2))
await browser.close()
