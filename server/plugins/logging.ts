import { provideLogging,closeLogging } from '@nuxt-layers/logging/nuxt/server'
import {createPostgresDiagnosticStore} from '@nuxt-layers/logging/postgres'
import {loggingPool} from '../utils/logging-database'
export default defineNitroPlugin(async app=>{
 if(process.env.NODE_ENV==='production')throw new Error('Local acceptance fixture only')
 const caller={tenantId:'fixture-a',subjectId:'fixture-operator',assurance:null,source:'fixture'}
 const pool=loggingPool()
 try{
 const store=await createPostgresDiagnosticStore(pool)
 const refused=new Set<string>()
 const service=provideLogging(app,{
  diagnosticStore:store,
  resolveCaller:async e=>e?.node?.req?.headers['x-fixture-deny']==='1'?null:caller,
  resolveProducer:async()=>caller,
  decide:async()=>({allowed:true,reason:'local-test-only'}),
  now:()=>({instant:new Date().toISOString(),quality:'verified'}),
  localSink:{write:async()=> 'delivered'},
  externalSinks:[{id:'remote',sink:{write:async r=>{if(r.code==='fixture.failure'&&!refused.has(r.id)){refused.add(r.id);return 'refused'}return 'delivered'}}}],
  rules:[{source:'fixture',code:'fixture.ok',purpose:'test',attributes:['latency']},{source:'fixture',code:'fixture.failure',purpose:'test',attributes:['latency'],destinations:['remote']}],
  policyRevision:'fixture-v1',retentionMs:86400000,
  approveLifecycle:async()=>({status:'approved',evidenceRef:'fixture-only',preservation:'clear'}),
 })
 app.hooks.hook('close',async()=>{await service.shutdown();closeLogging(app);await pool.end()})
 // Seed by public intake, not direct database inserts.
 const to=new Date().toISOString(),from=new Date(Date.now()-3600000).toISOString()
 const existing=await store.load(caller.tenantId,caller.source,1000)
 if(!existing.some(r=>r.record.receiptTime>=from&&r.record.receiptTime<=to)){
  for(const [i,severity] of (['debug','info','warn','error','fatal'] as const).entries()){
   const receipt=await service.submit({} as Parameters<typeof service.submit>[0],{version:1,code:i>=3?'fixture.failure':'fixture.ok',severity,occurrenceTime:new Date().toISOString(),attributes:{latency:i*15}})
   if(receipt.status!=='accepted')throw new Error('Logging seed failed: '+receipt.code)
  }
 }
 }catch(error){await pool.end();throw error}
})
