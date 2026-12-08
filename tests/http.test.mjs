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
 assert.equal(denied.status,401)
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
 assert.equal((await call('policy',{tenantId:'fixture-a',source:'fixture'},{'x-fixture-deny':'1'})).status,401)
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
 assert.equal((await call('delivery.retry',input,{'x-fixture-deny':'1'})).status,401)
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


test('fixture principals have independent bounded admission; unknown fixture identity fails closed',async()=>{
 assert.equal((await call('sources',{tenantId:'fixture-a'},{'x-logging-fixture-reader':'unregistered'})).status,401)
 const probe={'x-logging-fixture-reader':'rate-probe'}
 let refused=false
 // Up to 241 requests allows one wall-clock minute boundary during the burst.
 // An invalid operation is rejected after admission, without touching diagnostic data.
 for(let attempt=0;attempt<241;attempt++){
  const response=await call('not-an-operation',{},probe)
  await response.text()
  if(response.status===429){refused=true;break}
  assert.equal(response.status,400)
 }
 assert.equal(refused,true,'The per-principal admission limit must remain effective')
 const own=await call('sources',{tenantId:'fixture-a'})
 assert.equal(own.status,200)
 assert.equal((await own.json()).status,'completed')
 const foreign=await call('sources',{tenantId:'fixture-b'})
 assert.deepEqual(await foreign.json(),{status:'rejected',sources:[]})
})


test('independently authenticated server producer HTTP intake persists real scoped records',async()=>{
 const input={version:1,code:'fixture.ok',severity:'info',occurrenceTime:new Date().toISOString(),correlation:'http-producer-'+crypto.randomUUID(),attributes:{latency:2}}
 const submit=(body,extra={})=>fetch(base+'/api/logging/diagnostic',{method:'POST',headers:{'content-type':'application/json','x-logging-request':'1',...extra},body:JSON.stringify(body)})
 const credential={authorization:'Bearer logging-test-server-fixture'}
 assert.equal((await submit(input)).status,401)
 assert.equal((await submit(input, {authorization:'Bearer invalid'})).status,401)
 assert.equal((await submit(input,{...credential,origin:base})).status,403)
 assert.equal((await submit(input,{...credential,'sec-fetch-site':'same-origin'})).status,403)
 assert.equal((await (await submit({...input,tenantId:'fixture-b'},credential)).json()).status,'rejected')
 const accepted=await submit(input,credential)
 assert.equal(accepted.status,200)
 const receipt=await accepted.json()
 assert.equal(receipt.status,'accepted')
 const query={tenantId:'fixture-a',source:'fixture',from:input.occurrenceTime,to:new Date().toISOString(),id:receipt.id,limit:10}
 const result=await (await call('records',query)).json()
 assert.equal(result.status,'completed')
 assert.equal(result.records[0]?.id,receipt.id)
 assert.equal(result.records[0]?.correlation,input.correlation)
 assert.equal((await (await call('records',{...query,tenantId:'fixture-b'})).json()).status,'rejected')
})
