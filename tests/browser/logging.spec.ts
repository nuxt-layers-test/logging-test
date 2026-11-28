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
test.beforeEach(async({page},info)=>{
 await page.goto('/logging')
 await page.getByRole('button',{name:'Appearance'}).click()
 await page.getByRole('button',{name:info.project.name,exact:true}).click()
 await expect(page.locator('html')).toHaveClass(info.project.name==='dark'?/\bdark\b/:/^(?!.*\bdark\b).*$/)
 await page.keyboard.press('Escape')
})
for(const [route,title] of routes)test(route+' renders and passes automated accessibility checks',async({page})=>{
 await page.goto(route)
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
test('scoped records form succeeds and clears on scope edit',async({page})=>{
 await page.goto('/logging/records')
 const panel=page.locator('.logging-panel')
 await panel.getByLabel('Tenant identifier').fill('fixture-a')
 await panel.getByLabel('Source identifier').fill('fixture')
 await panel.getByLabel('From (local time)').fill('2026-11-26T00:00')
 await panel.getByLabel('To (local time)').fill('2026-11-26T01:00')
 await panel.getByRole('button',{name:'Load',exact:true}).click()
 await expect(panel.locator('pre')).toContainText('"status": "completed"')
 await panel.getByLabel('Tenant identifier').fill('fixture-b')
 await expect(panel.locator('pre')).toHaveCount(0)
 await panel.getByRole('button',{name:'Load',exact:true}).click()
 await expect(panel.locator('pre')).toContainText('"status": "rejected"')
})
test('keyboard navigation and protected command confirmation',async({page})=>{
 await page.goto('/logging/data-management')
 const panel=page.locator('.logging-panel')
 const tenant=panel.getByLabel('Tenant identifier')
 await tenant.focus()
 await page.keyboard.press('Tab')
 await expect(panel.getByLabel('Source identifier')).toBeFocused()
 const outline=await panel.getByLabel('Source identifier').evaluate(el=>({style:getComputedStyle(el).outlineStyle,width:parseFloat(getComputedStyle(el).outlineWidth)}))
 expect(outline.style).not.toBe('none');expect(outline.width).toBeGreaterThan(0)
 await panel.getByLabel('Request identifier').fill('fixture-request')
 await expect(panel.getByRole('button',{name:'Erase',exact:true})).toBeDisabled()
 await panel.getByLabel('Record identifier').fill('fixture-id')
 await panel.getByLabel('I confirm this scoped request').check()
 await expect(panel.getByRole('button',{name:'Erase',exact:true})).toBeEnabled()
 await panel.getByLabel('Tenant identifier').fill('fixture-b')
 await expect(panel.getByRole('button',{name:'Erase',exact:true})).toBeDisabled()
})
test('mobile panel fits viewport',async({page})=>{
 await page.setViewportSize({width:390,height:844})
 await page.goto('/logging/data-management')
 await expect(page.locator('.logging-panel')).toBeVisible()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391)
})
