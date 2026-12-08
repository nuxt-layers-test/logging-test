import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createLogging} from '@nuxt-layers/logging'
const stamp='2026-11-26T00:00:00Z'
const caller={tenantId:'a',subjectId:'operator',assurance:null,source:'fixture'}
test('independent consumer uses only package root and denies cross-tenant reads',async()=>{
 const service=createLogging({fixtureMode:true,resolveCaller:async(e:typeof caller)=>e,resolveProducer:async e=>e,decide:async()=>({allowed:true,reason:'fixture'}),now:()=>({instant:stamp,quality:'verified'}),localSink:{write:async()=> 'delivered'},rules:[{source:'fixture',code:'fixture.ok',purpose:'test',attributes:[]}],policyRevision:'v1',retentionMs:1000})
 try{
  assert.equal((await service.submit(caller,{version:1,code:'fixture.ok',severity:'info',occurrenceTime:stamp})).status,'accepted')
  const q={tenantId:'a',source:'fixture',from:stamp,to:stamp,limit:10}
  assert.equal((await service.readDiagnostics(caller,q)).records.length,1)
  assert.equal((await service.readDiagnostics({...caller,tenantId:'b'},q)).status,'rejected')
 }finally{service.close()}
})
