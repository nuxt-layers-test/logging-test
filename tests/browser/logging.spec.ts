import {test,expect} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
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
 await panel.getByLabel('Source identifier').click()
 await page.getByRole('option',{name:'fixture',exact:true}).click()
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
 await page.keyboard.press('Enter')
 await expect(page.getByRole('option',{name:'fixture',exact:true})).toBeVisible()
 await page.keyboard.press('Escape')
 await expect(source).toBeFocused()
 await source.click()
 await page.getByRole('option',{name:'fixture',exact:true}).click()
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
 await expect(page.locator('.logging-panel')).toBeVisible()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391)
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
 await panel.getByLabel('Source identifier').click()
 await page.getByRole('option',{name:'fixture',exact:true}).click()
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
 await panel.getByLabel('Tenant identifier').fill('fixture-a')
 await panel.getByLabel('Source identifier').click()
 await page.getByRole('option',{name:'fixture',exact:true}).click()
 await panel.getByLabel('Record identifier').fill('fixture-id')
 await panel.getByLabel('Request identifier').fill('recovery-1')
 await panel.getByLabel('Destination identifier').fill('local')
 await panel.getByLabel('Operation to confirm').selectOption('delivery.retry')
 const submit=panel.getByRole('button',{name:'Submit recovery request'})
 await expect(submit).toBeDisabled()
 await panel.getByLabel('I confirm this scoped request').check()
 await expect(submit).toBeEnabled()
 await panel.getByLabel('Destination identifier').fill('changed')
 await expect(submit).toBeDisabled()
 await panel.getByLabel('Operation to confirm').selectOption('delivery.reconcile')
 await panel.getByLabel('I confirm this scoped request').check()
 await submit.click()
 await expect(panel.getByRole('status')).toContainText(/Operation unavailable|Request rejected|Blocked by applicable controls/)
})
