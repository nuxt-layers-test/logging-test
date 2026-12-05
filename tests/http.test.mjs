import {test} from 'node:test'
import assert from 'node:assert/strict'
const base='http://127.0.0.1:3107'
const q={tenantId:'fixture-a',source:'fixture',from:new Date(Date.now()-30000).toISOString(),to:new Date().toISOString(),limit:10}
async function call(operation,input,extra={}){
 return fetch(base+'/api/logging/operation',{method:'POST',headers:{origin:base,'content-type':'application/json','x-logging-request':'1',...extra},body:JSON.stringify({operation,input})})
}
test('HTTP origin and scoped authorisation',async()=>{
 assert.equal((await call('records',q,{origin:'https://invalid.example'})).status,403)
 assert.equal((await call('hostHealth',q)).status,400)
 const denied=await call('records',q,{'x-fixture-deny':'1'})
 assert.equal((await denied.json()).status,'rejected')
 const other=await call('records',{...q,tenantId:'fixture-b'})
 assert.equal((await other.json()).status,'rejected')
 const ok=await call('records',q)
 assert.equal((await ok.json()).status,'completed')
 assert.match(ok.headers.get('cache-control'),/no-store/)
})
for(const route of ['/logging','/logging/records','/logging/records/fixture-id','/logging/delivery','/logging/settings','/logging/data-management'])test('route '+route,async()=>{const r=await fetch(base+route);assert.equal(r.status,200);assert.match(r.headers.get('cache-control'),/no-store/)})

test('protected operations reject anonymous and foreign scope',async()=>{
 const target={tenantId:'fixture-b',source:'fixture',id:'record'}
 for(const operation of ['erase','restrict']){
  const response=await fetch(base+'/api/logging/operation',{method:'POST',headers:{origin:base,'content-type':'application/json','x-logging-request':'1'},body:JSON.stringify({operation,input:target,requestId:'req'})})
  assert.equal((await response.json()).status,'rejected')
 }
 assert.equal((await (await call('policy',{tenantId:'fixture-a',source:'fixture'},{'x-fixture-deny':'1'})).json()).status,'rejected')
})
test('HTTP rejects missing request marker and malformed JSON',async()=>{
 const headers={origin:base,'content-type':'application/json'}
 assert.equal((await fetch(base+'/api/logging/operation',{method:'POST',headers,body:'{}'})).status,403)
 assert.equal((await fetch(base+'/api/logging/operation',{method:'POST',headers:{...headers,'x-logging-request':'1'},body:'{'})).status,400)
})

test('HTTP scoped health excludes deployment-wide metadata',async()=>{
 const result=await (await call('health',q)).json()
 assert.equal(result.status,'completed')
 assert.equal(result.storage,'durable')
 assert.equal(result.timeQuality,'verified')
 assert.equal(typeof result.observedAt,'string')
 assert.equal('intake' in result,false)
 assert.equal('reservations' in result,false)
 assert.equal((await call('journalHealth',q)).status,400)
})

test('recovery HTTP mode is bound to operation and missing records are blocked',async()=>{
 const input={target:{tenantId:'fixture-a',source:'fixture',id:'record'},destination:'local',requestId:'recover-1',mode:'retry'}
 assert.equal((await call('delivery.reconcile',input)).status,400)
 assert.equal((await (await call('delivery.retry',input)).json()).status,'blocked')
 assert.equal((await (await call('delivery.retry',input,{'x-fixture-deny':'1'})).json()).status,'rejected')
 assert.equal((await (await call('delivery.retry',{...input,target:{...input.target,tenantId:'fixture-b'}})).json()).status,'rejected')
 assert.equal((await call('maintainRetirement',{})).status,400)
})

test('normalised diagnostics are available only through authorised scoped reads',async()=>{
 const query={tenantId:'fixture-a',source:'authentication',code:'authentication.normalised',correlation:'normalised-authentication-fixture',from:new Date(Date.now()-7200000).toISOString(),to:new Date(Date.now()+60000).toISOString(),limit:10}
 const response=await call('records',query)
 assert.equal(response.status,200)
 const result=await response.json()
 assert.equal(result.status,'completed')
 assert.ok(result.records.length>0)
 for(const row of result.records){
  assert.equal(row.code,'authentication.normalised')
  assert.equal(row.severity,'warn')
  assert.equal(row.correlation,'normalised-authentication-fixture')
  assert.equal(row.tenantId,'fixture-a')
  for(const field of ['raw','messageKey','retry','outcome','cause','revision'])assert.equal(Object.hasOwn(row,field),false)
 }
 assert.equal(JSON.stringify(result).includes('private synthetic challenge payload'),false)
 assert.equal((await (await call('records',{...query,tenantId:'fixture-b'})).json()).status,'rejected')
 assert.equal((await call('submitNormalised',{})).status,400)
})
