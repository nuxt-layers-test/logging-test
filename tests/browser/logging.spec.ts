import {test as base,expect} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

// Surface transport admission failures explicitly instead of timing out on a missing table.
const test=base.extend<{admissionEvidence:void}>({
 admissionEvidence:[async({page},use)=>{
  const throttled:string[]=[]
  const observe=(response:import('@playwright/test').Response)=>{
   if(response.url().endsWith('/api/logging/operation')&&response.status()===429)
    throttled.push(response.request().postDataJSON()?.operation??'unknown')
  }
  page.on('response',observe)
  try{await use()}finally{
   page.off('response',observe)
   expect(throttled,'Unexpected Logging HTTP rate admission refusal').toEqual([])
  }
 },{auto:true}]
})
const routes=[
 ['/logging','Logging overview'],
 ['/logging/records','Diagnostic records'],
 ['/logging/records/fixture-id','Diagnostic detail'],
 ['/logging/delivery','Delivery and sinks'],
 ['/logging/settings','Settings and retention'],
 ['/logging/data-management','Exports and data management']
] as const
async function openReady(page:import('@playwright/test').Page,route:string,mode:string){
 await page.goto(route)
 await expect(page.locator('html')).toHaveAttribute('data-test-ready','true')
 if(mode==='dark')await expect(page.locator('html')).toHaveClass(/\bdark\b/)
 else await expect(page.locator('html')).not.toHaveClass(/\bdark\b/)
 await expect.poll(()=>page.locator('html').evaluate(el=>getComputedStyle(el).colorScheme)).toBe(mode)
}
for(const [route,title] of routes)test(route+' renders and passes automated accessibility checks',async({page},info)=>{
 await openReady(page,route,info.project.name)
 const panel=page.locator('.logging-panel')
 await expect(panel.getByRole('heading',{name:title,exact:true})).toBeVisible()
 await expect(panel.getByLabel('Tenant identifier')).toBeVisible()
 await expect(panel.getByLabel('Source identifier')).toBeVisible()
 const colours=await panel.evaluate(el=>({background:getComputedStyle(el).backgroundColor,text:getComputedStyle(el).color}))
 expect(colours.background).not.toBe('rgba(0, 0, 0, 0)')
 expect(colours.background).not.toBe(colours.text)
 const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze()
 expect(result.violations.filter(v=>v.impact==='serious'||v.impact==='critical'),JSON.stringify(result.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)})))).toEqual([])
})
test('scoped records form succeeds and clears on scope edit',async({page},info)=>{
 await openReady(page,'/logging/records',info.project.name)
 const panel=page.locator('.logging-panel')
 await panel.getByLabel('Tenant identifier').fill('fixture-a')
 await expect(panel.getByLabel('Source identifier')).toBeEnabled()
 await panel.getByLabel('Source identifier').selectOption('fixture')
 await panel.getByLabel('From (local time)').fill('2026-11-26T00:00')
 await panel.getByLabel('To (local time)').fill('2026-11-26T01:00')
 await panel.getByRole('button',{name:'Load',exact:true}).click()
 await expect(panel.locator('pre')).toContainText('"status": "completed"')
 await panel.getByLabel('Tenant identifier').fill('fixture-b')
 await expect(panel.locator('pre')).toHaveCount(0)
 await panel.getByRole('button',{name:'Load',exact:true}).click()
 await expect(panel.locator('pre')).toContainText('"status": "rejected"')
})
test('keyboard navigation and protected command confirmation',async({page},info)=>{
 await openReady(page,'/logging/data-management',info.project.name)
 const panel=page.locator('.logging-panel')
 const tenant=panel.getByLabel('Tenant identifier')
 const source=panel.getByLabel('Source identifier')
 // The host supplies a default scope and automatically loads its records.
 await expect(tenant).toHaveValue('fixture-a')
 await expect(panel.locator('pre')).toContainText('"status": "completed"')
 await tenant.clear()
 await expect(source).toBeDisabled()
 await tenant.fill('fixture-a')
 await expect(source).toBeEnabled()
 await tenant.focus()
 const unfocused=await source.evaluate(el=>getComputedStyle(el).boxShadow)
 await page.keyboard.press('Tab')
 await expect(source).toBeFocused()
 const focus=await source.evaluate(el=>({style:getComputedStyle(el).outlineStyle,width:parseFloat(getComputedStyle(el).outlineWidth),shadow:getComputedStyle(el).boxShadow,visible:el.matches(':focus-visible')}))
 expect(focus.visible).toBe(true)
 expect((focus.style!=='none'&&focus.width>0)||(focus.shadow!=='none'&&focus.shadow!==unfocused)).toBe(true)
 // Native select: options are semantically exposed without an artificial popup.
 await expect(source.locator('option[value="fixture"]')).toHaveText('fixture')
 await source.press('End')
 const lastOption=await source.locator('option').last().getAttribute('value')
 await expect(source).toHaveValue(lastOption!)
 await source.press('Tab')
 await expect(source).not.toBeFocused()
 await source.selectOption('fixture')
 await panel.getByLabel('Request identifier').fill('fixture-request')
 await expect(panel.getByRole('button',{name:'Erase',exact:true})).toBeDisabled()
 await panel.getByLabel('Record identifier').fill('fixture-id')
 await panel.getByLabel('Operation to confirm').selectOption('erase')
 await panel.getByLabel('I confirm this scoped request').check()
 await expect(panel.getByRole('button',{name:'Erase',exact:true})).toBeEnabled()
 await expect(panel.getByRole('button',{name:'Restrict',exact:true})).toBeDisabled()
 await panel.getByLabel('Request identifier').fill('changed-request')
 await expect(panel.getByRole('button',{name:'Erase',exact:true})).toBeDisabled()
 await panel.getByLabel('I confirm this scoped request').check()
 await panel.getByLabel('Tenant identifier').fill('fixture-b')
 await expect(panel.getByRole('button',{name:'Erase',exact:true})).toBeDisabled()
})
test('mobile panel fits viewport',async({page},info)=>{
 await page.setViewportSize({width:390,height:844})
 await openReady(page,'/logging/data-management',info.project.name)
 const panel=page.locator('.logging-panel')
 await expect(panel).toBeVisible()
 // Verify reflow after the automatically loaded records table is present.
 await expect(panel.getByRole('table')).toBeVisible()
 await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391)
})

test('host appearance controls change and persist colour mode',async({page},info)=>{
 const initial=info.project.name
 const opposite=initial==='light'?'dark':'light'
 await openReady(page,'/logging',initial)
 const menu=page.getByRole('button',{name:'Appearance'})
 await menu.click()
 await expect(menu).toHaveAttribute('aria-expanded','true')
 await page.getByRole('button',{name:opposite,exact:true}).click()
 if(opposite==='dark')await expect(page.locator('html')).toHaveClass(/\bdark\b/)
 else await expect(page.locator('html')).not.toHaveClass(/\bdark\b/)
 await page.keyboard.press('Escape')
 await expect(menu).toHaveAttribute('aria-expanded','false')
 await expect(menu).toBeFocused()
 await openReady(page,'/logging/records',opposite)
 await menu.click()
 await expect(menu).toHaveAttribute('aria-expanded','true')
 await page.getByRole('button',{name:'system',exact:true}).click()
 await page.keyboard.press('Escape')
 await openReady(page,'/logging',initial)
})

test('scope ABA invalidates delayed record responses',async({page},info)=>{
 await openReady(page,'/logging/records',info.project.name)
 const panel=page.locator('.logging-panel')
 const tenant=panel.getByLabel('Tenant identifier')
 await tenant.fill('fixture-a')
 await expect(panel.getByLabel('Source identifier')).toBeEnabled()
 await panel.getByLabel('Source identifier').selectOption('fixture')
 await panel.getByLabel('From (local time)').fill('2026-11-26T00:00')
 await panel.getByLabel('To (local time)').fill('2026-11-26T01:00')
 await panel.getByLabel('Diagnostic code').fill('fixture.ok')
 let release!:()=>void, entered!:()=>void
 const gate=new Promise<void>(r=>{release=r}), ready=new Promise<void>(r=>{entered=r})
 await page.route('**/api/logging/operation',async route=>{
  if(route.request().postDataJSON().operation==='sources'){await route.continue();return}
  entered()
  await gate
  await route.fulfill({json:{status:'completed',records:[],coverage:'delayed fixture'}})
 })
 await panel.getByRole('button',{name:'Load',exact:true}).click()
 await ready
 try {
  await tenant.fill('fixture-b')
  await tenant.fill('fixture-a')
 }finally{release()}
 await expect(panel.getByRole('button',{name:'Load',exact:true})).toBeEnabled()
 await expect(panel.locator('pre')).toHaveCount(0)
})

test('delivery recovery confirmation is bound to scope and intent',async({page},info)=>{
 await openReady(page,'/logging/delivery',info.project.name)
 const panel=page.locator('.logging-panel')
 // Let the initial automatic read settle before preparing a protected operation.
 // Its completion deliberately clears confirmation; do not race it with operator input.
 await expect(panel.locator('pre')).toContainText('"status": "completed"')
 await expect(panel.getByRole('button',{name:'Load',exact:true})).toBeEnabled()
 await expect(panel.getByLabel('Tenant identifier')).toHaveValue('fixture-a')
 const source=panel.getByLabel('Source identifier')
 await expect(source).toBeEnabled()
 await source.selectOption('fixture')
 await expect(source).toHaveValue('fixture')
 await panel.getByLabel('Record identifier').fill('fixture-id')
 await panel.getByLabel('Request identifier').fill('recovery-1')
 await panel.getByLabel('Destination identifier').fill('local')
 await panel.getByLabel('Operation to confirm').selectOption('delivery.retry')
 const submit=panel.getByRole('button',{name:'Submit recovery request'})
 await expect(submit).toBeDisabled()
 await panel.getByLabel('I confirm this scoped request').check()
 await expect(panel.getByLabel('I confirm this scoped request')).toBeChecked()
 await expect(submit).toBeEnabled()
 await panel.getByLabel('Destination identifier').fill('changed')
 await expect(submit).toBeDisabled()
 await panel.getByLabel('Operation to confirm').selectOption('delivery.reconcile')
 await panel.getByLabel('I confirm this scoped request').check()
 await submit.click()
 await expect(panel.getByRole('status')).toContainText(/Operation unavailable|Request rejected|Blocked by applicable controls/)
})

test('normalised diagnostic is visible in the real scoped records table',async({page},info)=>{
 await openReady(page,'/logging/records',info.project.name)
 const panel=page.locator('.logging-panel')
 const localMinute=(date:Date)=>new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16)
 await panel.getByLabel('Tenant identifier').fill('fixture-a')
 await expect(panel.getByLabel('Source identifier')).toBeEnabled()
 await panel.getByLabel('Source identifier').selectOption('authentication')
 await panel.getByLabel('From (local time)').fill(localMinute(new Date(Date.now()-7200000)))
 await panel.getByLabel('To (local time)').fill(localMinute(new Date(Date.now()+120000)))
 await panel.getByLabel('Diagnostic code').fill('authentication.normalised')
 await panel.getByLabel('Correlation identifier').fill('normalised-authentication-fixture')
 await panel.getByRole('button',{name:'Load',exact:true}).click()
 const row=panel.getByRole('row').filter({hasText:'authentication.normalised'}).first()
 await expect(row).toBeVisible()
 await expect(row).toContainText('Warning')
 await expect(row).toContainText('normalised-authentication-fixture')
 await expect(panel).not.toContainText('private synthetic challenge payload')
})

// Consumer-owned evidence: the reusable components render the effective Theme Manager tokens.
// Probe computed colours instead of assuming the default palette or copying token values.
test('first-party controls, table and badge consume Theme Manager in the actual records journey',async({page},info)=>{
 await openReady(page,'/logging/records',info.project.name)
 const panel=page.locator('.logging-panel')
 const source=panel.getByLabel('Source identifier')
 await expect(source).toBeEnabled()
 await source.selectOption('authentication')
 await panel.getByRole('button',{name:'Load',exact:true}).click()
 const table=panel.getByRole('table',{name:'Diagnostic records'})
 await expect(table).toBeVisible()
 await expect(table.getByRole('columnheader',{name:'Diagnostic code'})).toBeVisible()
 const button=panel.getByRole('button',{name:'Load',exact:true})
 await expect(button).toHaveJSProperty('tagName','BUTTON')
 await expect(source).toHaveJSProperty('tagName','SELECT')
 // Measure the default state, not the hover/focus state left by the Load click.
 await expect(button).toBeEnabled()
 await page.mouse.move(0,0)
 await button.evaluate(el=>el.blur())
 const badge=table.locator('tbody td span').first()
 const badgeRoles:Record<string,string>={Debug:'base',Information:'info',Warning:'warning',Error:'error',Fatal:'error'}
 const badgeRole=badgeRoles[(await badge.textContent())?.trim()??'']
 expect(badgeRole).toBeTruthy()
 for(const [element,role] of [[button,'primary'],[source,'input'],[table,'base'],[badge,badgeRole]] as const){
  await expect(element).toBeVisible()
  const evidence=await element.evaluate((el,semanticRole)=>{
   const probe=document.createElement('span')
   const actual=getComputedStyle(el)
   probe.style.backgroundColor=actual.getPropertyValue('--api-fill-'+semanticRole+'-default').trim()
   probe.style.color=actual.getPropertyValue('--api-pen-'+semanticRole+'-default').trim()
   document.body.appendChild(probe)
   const expected=getComputedStyle(probe)
   const result={background:actual.backgroundColor,expectedBackground:expected.backgroundColor,foreground:actual.color,expectedForeground:expected.color}
   probe.remove();return result
  },role)
  expect(evidence.background).not.toBe('rgba(0, 0, 0, 0)')
  expect(evidence.background).toBe(evidence.expectedBackground)
  expect(evidence.foreground).toBe(evidence.expectedForeground)
 }
})

test('Logging navigation preserves fixture state and shell geometry',async({page},info)=>{
 await page.setViewportSize({width:1280,height:800})
 let fixtureReads=0
 page.on('request',request=>{
  if(request.method()!=='POST'||!request.url().endsWith('/api/logging/operation'))return
  const body=request.postDataJSON()
  if(body?.operation==='records'&&body.input?.limit===100)fixtureReads++
 })
 await openReady(page,'/logging',info.project.name)
 const fixture=page.getByRole('region',{name:'Local synthetic diagnostics'})
 const status=fixture.getByRole('status')
 await expect(status).toHaveText(/^completed — \d+ records$/)
 const source=fixture.getByLabel('Fixture source')
 // Choose a non-default source: a remount would reset it and issue a new read.
 await source.selectOption('scheduler')
 await expect(status).toHaveText(/^completed — \d+ records$/)
 await expect(fixture.getByRole('button',{name:'Refresh fixture records'})).toBeEnabled()
 const reads=fixtureReads
 const initialStatus=await status.textContent()
 const header=page.getByRole('button',{name:'Appearance'})
 const auth=page.getByRole('status',{name:'Authentication status'})
 const panel=page.locator('.logging-panel')
 const navigation=panel.getByRole('navigation')
 await expect(page.locator('html')).toHaveCSS('scrollbar-gutter','stable')
 const geometry=async()=>({
  headerX:(await header.boundingBox())!.x,
  authX:(await auth.boundingBox())!.x,
  navTop:await navigation.evaluate(el=>el.getBoundingClientRect().top+window.scrollY)
 })
 const baseline=await geometry()
 for(const [path,title] of [routes[1],routes[3],routes[4],routes[5],routes[0]]){
  await navigation.getByRole('link',{name:title,exact:true}).click()
  await expect(page).toHaveURL('http://127.0.0.1:3107'+path)
  await expect(panel.getByRole('heading',{name:title,exact:true})).toBeVisible()
  await expect(panel.locator('pre')).toContainText('"status": "completed"')
  await expect(source).toHaveValue('scheduler')
  await expect(status).toHaveText(initialStatus!)
  expect(fixtureReads).toBe(reads)
  const current=await geometry()
  for(const key of ['headerX','authX','navTop'] as const)
   expect(Math.abs(current[key]-baseline[key]),key+' shifted on '+path).toBeLessThanOrEqual(1)
 }
})


test('Logging presentation adapts to available width and distinguishes confirmed empty results',async({page},info)=>{
 await openReady(page,'/logging/records',info.project.name)
 const panel=page.locator('.logging-panel')
 const navigation=panel.getByRole('navigation',{name:'Logging navigation'})
 const code=panel.getByRole('searchbox',{name:'Diagnostic code'})
 const load=panel.getByRole('button',{name:'Load',exact:true})
 await expect(panel.getByRole('table',{name:'Diagnostic records'})).toBeVisible()
 await expect(code).toBeVisible()
 await expect(navigation.getByRole('link',{name:'Diagnostic records'})).toHaveAttribute('aria-current','page')
 for(const [width,height] of [[320,640],[390,844],[768,1024],[1024,768],[1440,900],[1920,1080]] as const){
  await page.setViewportSize({width,height})
  await expect(navigation.getByRole('link')).toHaveCount(5)
  for(const target of [...await navigation.getByRole('link').all(),code,load]){
   const box=await target.boundingBox()
   expect(box&&box.width>=44&&box.height>=44).toBeTruthy()
  }
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
 }
 await panel.evaluate(el=>{(el as HTMLElement).style.maxWidth='390px'})
 await expect.poll(()=>panel.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1)
 await panel.getByRole('searchbox',{name:'Correlation identifier'}).fill('presentation-empty-fixture-6dec2026')
 await load.click()
 await expect(panel.getByText('No matching diagnostic records.',{exact:true})).toBeVisible()
 await expect(panel.getByRole('table',{name:'Diagnostic records'})).toHaveCount(0)
 await panel.getByRole('searchbox',{name:'Correlation identifier'}).clear()
 await expect(panel.getByText('No matching diagnostic records.',{exact:true})).toHaveCount(0)
})
