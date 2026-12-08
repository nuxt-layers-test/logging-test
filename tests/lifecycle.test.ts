import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createLogging,type Options,type Policy,type LifecycleDecision,type ProviderLifecycleResult} from '@nuxt-layers/logging'
import {createSqliteLifecycleJournal} from '@nuxt-layers/logging/sqlite'
const stamp='2026-11-26T00:00:00Z'
const caller={tenantId:'a',source:'fixture',subjectId:'operator',assurance:null}
const rule={source:'fixture',code:'fixture.ok',purpose:'test',attributes:['latency']}
const q={tenantId:'a',source:'fixture',from:stamp,to:stamp,limit:10}
const diagnostic={version:1 as const,code:'fixture.ok',severity:'info' as const,occurrenceTime:stamp,attributes:{latency:1}}
const approval:LifecycleDecision={status:'approved',evidenceRef:'fixture-evidence',preservation:'clear'}
function options(extra:Partial<Options<typeof caller>>={}):Options<typeof caller>{
 return {fixtureMode:true,resolveCaller:async e=>e,resolveProducer:async e=>e,decide:async()=>({allowed:true,reason:'fixture'}),now:()=>({instant:stamp,quality:'verified'}),localSink:{write:async()=> 'delivered'},rules:[rule],policyRevision:'v1',retentionMs:1000,approveLifecycle:async()=>approval,...extra}
}
test('durable independent consumption: recovery, scoped visibility, outbox replay and erasure',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'logging-acceptance-'))
 const path=join(dir,'logging.sqlite')
 let store=createSqliteLifecycleJournal(path)
 let writes=0
 const compose=()=>createLogging(options({diagnosticStore:store,localSink:{write:async()=>{writes++;return 'delivered'}}}))
 let service=compose()
 try{
  const receipt=await service.submit(caller,diagnostic)
  assert.equal(receipt.status,'accepted')
  assert.ok(receipt.id)
  const target={tenantId:'a',source:'fixture',id:receipt.id!}
  service.close();store.close()
  store=createSqliteLifecycleJournal(path);service=compose()
  assert.equal((await service.readDiagnostics(caller,q)).records.length,1)
  assert.equal((await service.readDiagnostics({...caller,tenantId:'b'},{...q,tenantId:'b'})).records.length,0)
  assert.equal(writes,1)
  assert.equal((await service.restrictDiagnostic(caller,target,'req-1')).status,'committed')
  assert.equal((await service.readDiagnostics(caller,q)).records.length,0)
  let attempted=''
  assert.equal((await service.relayLifecycle(async event=>{attempted=event.id;return 'uncertain'})).status,'uncertain')
  assert.ok(attempted)
  service.close();store.close()
  store=createSqliteLifecycleJournal(path);service=compose()
  assert.equal((await service.readDiagnostics(caller,q)).records.length,0)
  const replay=await service.relayLifecycle(async event=>{assert.equal(event.id,attempted);return 'delivered'})
  assert.equal(replay.published,1)
  assert.equal((await service.eraseDiagnostic(caller,target,'req-2')).status,'committed')
  assert.equal(await store.retentionRecord(target),null)
  assert.equal(await store.visibility(target),'erased')
  assert.equal(writes,1)
 }finally{service.close();store.close();rmSync(dir,{recursive:true,force:true})}
})
test('provider permission, preservation, destination and recovery gates precede invocation',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'logging-provider-'))
 const store=createSqliteLifecycleJournal(join(dir,'logging.sqlite'))
 let denied='',preservation:'clear'|'held'|'unknown'='held',calls=0
 let providerResult:ProviderLifecycleResult={status:'confirmed',evidenceRef:'provider-proof'}
 const service=createLogging(options({diagnosticStore:store,decide:async(_,action)=>({allowed:action!==denied,reason:'fixture'}),approveLifecycle:async()=>({status:'approved',evidenceRef:'fixture-evidence',preservation}),providerLifecycle:async()=>{calls++;return providerResult}}))
 try{
  const receipt=await service.submit(caller,diagnostic);assert.ok(receipt.id)
  const target={tenantId:'a',source:'fixture',id:receipt.id!}
  const request={action:'erase' as const,target,destination:'local',requestId:'req-1'}
  assert.equal((await service.runProviderLifecycle(caller,request)).status,'blocked')
  preservation='unknown'
  assert.equal((await service.runProviderLifecycle(caller,request)).status,'unavailable')
  preservation='clear';denied='logging.provider.erase'
  assert.equal((await service.runProviderLifecycle(caller,request)).status,'rejected')
  denied=''
  assert.equal((await service.runProviderLifecycle(caller,{...request,destination:'unconfigured'})).status,'rejected')
  assert.equal((await service.runProviderLifecycle({...caller,tenantId:'b'},request)).status,'rejected')
  assert.equal(calls,0)
  providerResult={status:'uncertain'}
  assert.equal((await service.runProviderLifecycle(caller,request)).status,'uncertain')
  assert.equal(calls,1)
  assert.equal((await service.restrictDiagnostic(caller,target,'req-2')).status,'committed')
  assert.equal((await service.runProviderLifecycle(caller,{...request,action:'recover',requestId:'req-3'})).status,'blocked')
  assert.equal(calls,1)
 }finally{service.close();store.close();rmSync(dir,{recursive:true,force:true})}
})
test('policy changes enforce scope, approval, immutable ceiling and compare-and-set',async()=>{
 let current:Policy={revision:'v1',rules:[rule]},calls=0,deny=false,approve=true
 const service=createLogging(options({resolvePolicy:async()=>current,decide:async(_,action)=>({allowed:!(deny&&action==='logging.policy.change'),reason:'fixture'}),approveLifecycle:async()=>approve?approval:{status:'blocked'},commitPolicy:async(change,_,ref)=>{calls++;assert.equal(ref,'fixture-evidence');if(current.revision!==change.expectedRevision)return {status:'conflict'};current=change.policy;return {status:'committed',revision:current.revision,evidenceRef:'policy-proof'}}}))
 try{
  const change={tenantId:'a',source:'fixture',expectedRevision:'v1',requestId:'req-1',policy:{revision:'v2',rules:[{...rule,attributes:[]}]}}
  assert.equal((await service.changePolicy({...caller,tenantId:'b'},change)).status,'rejected')
  deny=true;assert.equal((await service.changePolicy(caller,change)).status,'rejected');deny=false
  approve=false;assert.equal((await service.changePolicy(caller,change)).status,'blocked');approve=true
  assert.equal((await service.changePolicy(caller,{...change,policy:{revision:'v2',rules:[{...rule,attributes:['other']}]}})).status,'rejected')
  assert.equal((await service.changePolicy(caller,{...change,expectedRevision:'stale'})).status,'conflict')
  assert.equal(calls,0)
  assert.equal((await service.changePolicy(caller,change)).status,'committed')
  assert.equal(calls,1)
  assert.equal((await service.changePolicy(caller,change)).status,'conflict')
  const effective=await service.readEffectivePolicy(caller,{tenantId:'a',source:'fixture'})
  assert.equal(effective.status,'completed')
  if(effective.status==='completed')assert.equal(effective.policy.revision,'v2')
 }finally{service.close()}
})
test('missing provider and policy ports fail closed',async()=>{
 const service=createLogging(options())
 try{
  assert.equal((await service.runProviderLifecycle(caller,{action:'erase',target:{tenantId:'a',source:'fixture',id:'record'},destination:'local',requestId:'req'})).status,'unavailable')
  assert.equal((await service.changePolicy(caller,{tenantId:'a',source:'fixture',expectedRevision:'v1',requestId:'req',policy:{revision:'v2',rules:[rule]}})).status,'unavailable')
 }finally{service.close()}
})

test('packaged journal capacity and durable external reservation survive recomposition',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'logging-bounded-acceptance-'))
 const path=join(dir,'logging.sqlite')
 let store=createSqliteLifecycleJournal(path,1),calls=0
 const compose=()=>createLogging(options({diagnosticStore:store,providerLifecycle:async()=>{calls++;return {status:'uncertain'}}}))
 let service=compose()
 const target={tenantId:'a',source:'fixture',id:'record'}
 const request={action:'erase' as const,target,destination:'local',requestId:'req'}
 try{
  assert.equal((await service.runProviderLifecycle(caller,request)).status,'uncertain')
  assert.equal(calls,1)
  service.close();store.close();store=createSqliteLifecycleJournal(path,1);service=compose()
  assert.equal((await service.runProviderLifecycle(caller,request)).status,'uncertain')
  assert.equal(calls,1)
  assert.equal((await service.restrictDiagnostic(caller,target,'another')).status,'unavailable')
  const h=await service.journalHealth()
  assert.equal(h.status,'completed')
  if(h.status==='completed'){assert.equal(h.capacity,1);assert.equal(h.reservations,1);assert.equal(h.pending,0);assert.equal(h.oldestPendingAgeMs,null)}
 }finally{service.close();store.close();rmSync(dir,{recursive:true,force:true})}
})
test('packaged health distinguishes retained observations from host receipt counts',async()=>{
 const service=createLogging(options())
 try{
  await service.submit(caller,diagnostic)
  assert.equal(service.hostHealth().intake.accepted,1)
  assert.equal(service.hostHealth().activeIntake,0)
  const health=await service.readPipelineHealth(caller,q)
  assert.equal(health.status,'completed')
  if(health.status==='completed'){assert.equal(health.storage,'process-local');assert.equal(health.timeQuality,'verified');assert.equal(health.records,1)}
  assert.equal((await service.readPipelineHealth({...caller,tenantId:'b'},q)).status,'rejected')
 }finally{service.close()}
})

test('packaged recovery and qualified scoped health are independently consumable',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'logging-final-acceptance-'))
 const store=createSqliteLifecycleJournal(join(dir,'logging.sqlite'))
 let writes=0
 const service=createLogging(options({diagnosticStore:store,rules:[{...rule,destinations:['remote']}],externalSinks:[{id:'remote',sink:{write:async()=>{writes++;return writes===1?'refused':'delivered'}}}]}))
 try{
  const receipt=await service.submit(caller,diagnostic)
  assert.equal(receipt.status,'accepted')
  const before=await service.readPipelineHealth(caller,q)
  assert.equal(before.status,'completed')
  if(before.status==='completed'){
   assert.equal(before.backlogRecords,1)
   assert.equal(before.severityDistribution.info,1)
   assert.equal(before.scopeIntake?.accepted,1)
  }
  const request={target:{tenantId:'a',source:'fixture',id:receipt.id!},destination:'remote',requestId:'retry',mode:'retry' as const}
  assert.equal((await service.recoverDelivery({...caller,tenantId:'b'},request)).status,'rejected')
  assert.equal((await service.recoverDelivery(caller,request)).status,'delivered')
  assert.equal((await service.recoverDelivery(caller,request)).status,'blocked')
  assert.equal(writes,2)
  const after=await service.readPipelineHealth(caller,q)
  if(after.status==='completed')assert.equal(after.backlogRecords,0)
  assert.equal((await service.maintainRetirement()).status,'unavailable')
 }finally{service.close();store.close();rmSync(dir,{recursive:true,force:true})}
})
