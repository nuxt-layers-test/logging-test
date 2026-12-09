import { provideLogging, closeLogging } from '@nuxt-layers/logging/nuxt/server'
import { createPostgresDiagnosticStore } from '@nuxt-layers/logging/postgres'
import { loggingPool } from '../utils/logging-database'
import { resolveCaller, resolveProducer, decide, delegated, producers } from '../utils/test-identity'

export default defineNitroPlugin(async app=>{
 if(process.env.NODE_ENV==='production')throw new Error('Local acceptance fixture only')
 const pool=loggingPool()
 try{
 const service=provideLogging(app,{
  diagnosticStore:await createPostgresDiagnosticStore(pool),resolveCaller,resolveProducer,decide,decideDelegatedRead:delegated,
  now:()=>({instant:new Date().toISOString(),quality:'verified'}),
  localSink:{write:async()=> 'delivered'},
  rules:[{source:'authentication',code:'authentication.signin',purpose:'test',attributes:['successful']}],
  policyRevision:'fixture-v2',retentionMs:86400000,capacity:10000,
  approveLifecycle:async()=>({status:'approved',evidenceRef:'fixture-only',preservation:'clear'}),
  retentionAuthority:{resolvePreservation:async()=> 'clear'}
 })
 app.hooks.hook('close',async()=>{await service.shutdown();closeLogging(app);await pool.end()})
 for(const tenantId of ['fixture-a','fixture-b','fixture-c']){
  const event=Object.create(null) as Parameters<typeof service.submit>[0]
  producers.set(event,{tenantId,subjectId:'fixture-producer',assurance:{fixture:true},source:'authentication'})
  try{
   const receipt=await service.submit(event,{version:1,code:'authentication.signin',severity:'info',occurrenceTime:new Date().toISOString(),attributes:{successful:true}})
   if(receipt.status!=='accepted')throw new Error('Fixture intake failed: '+receipt.code)
  }finally{producers.delete(event)}
 }
 }catch(error){await pool.end();throw error}
})
