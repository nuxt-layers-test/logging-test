import { provideLogging,closeLogging } from '@nuxt-layers/logging/nuxt/server'
import type { Producer, Severity } from '@nuxt-layers/logging'

export default defineNitroPlugin(async app=>{
 if(process.env.NODE_ENV==='production')throw new Error('Local acceptance fixture only')
 const caller={tenantId:'fixture-a',subjectId:'fixture-operator',assurance:null,source:'fixture'}
 const sources=[
  {source:'authentication',count:40,codes:['authentication.signin','authentication.challenge','authentication.session']},
  {source:'authorisation',count:30,codes:['authorisation.decision','authorisation.policy']},
  {source:'identity',count:30,codes:['identity.lookup','identity.update']},
  {source:'scheduler',count:40,codes:['scheduler.execute','scheduler.delay','scheduler.complete']},
  {source:'storage',count:40,codes:['storage.read','storage.write','storage.transfer']},
  {source:'mailer',count:30,codes:['mailer.submit','mailer.delivery']},
  {source:'infrastructure',count:40,codes:['infrastructure.health','infrastructure.connection','infrastructure.capacity']}
 ]
 const severities:Severity[]=['debug','info','warn','error','fatal']
 // Only private, server-created fixture contexts may produce records.
 const producers=new WeakMap<object,Producer>()
 const service=provideLogging(app,{
  resolveCaller:async e=>e.node.req.headers['x-fixture-deny']==='1'?null:caller,
  resolveProducer:async e=>producers.get(e)??null,
  decide:async()=>({allowed:true,reason:'local-test-only'}),
  now:()=>({instant:new Date().toISOString(),quality:'unknown'}),
  localSink:{write:async()=> 'delivered'},
  externalSinks:[{id:'fixture-external',maxAttempts:1,sink:{write:async record=>{
   if(record.severity==='error')return 'refused'
   if(record.severity==='fatal')return 'uncertain'
   return 'delivered'
  }}}],
  rules:[
   {source:'fixture',code:'fixture.ok',purpose:'test',attributes:['latency']},
   ...sources.flatMap(({source,codes})=>codes.map(code=>({source,code,purpose:'test',attributes:['latency','attempt','successful'],destinations:['fixture-external']})))
  ],
  policyRevision:'fixture-v1',retentionMs:86400000,
  capacity:1000,
  approveLifecycle:async()=>({status:'approved',evidenceRef:'fixture-only',preservation:'clear'}),
 })
 app.hooks.hook('close',()=>closeLogging(app))
 const started=Date.now()
 const counts:Record<string,number>={}
 for(const {source,count,codes} of sources){
  for(let i=0;i<count;i++){
   // The synthetic execution context is never passed to an HTTP handler.
   const event=Object.create(null) as Parameters<typeof service.submit>[0]
   producers.set(event,{...caller,tenantId:i%5===4?'fixture-b':'fixture-a',source})
   const receipt=await service.submit(event,{
    version:1,code:codes[i%codes.length]!,severity:severities[Math.floor(i/5+i)%severities.length]!,
    occurrenceTime:new Date(started-(count-i)*60000).toISOString(),
    correlation:source+'-sample-'+String(Math.floor(i/3)+1).padStart(3,'0'),
    attributes:{latency:10+i*17,attempt:i%3+1,successful:i%5<3}
   })
   producers.delete(event)
   counts[receipt.status]=(counts[receipt.status]??0)+1
  }
 }
 console.info('[logging-test] Synthetic fixture submission outcomes:',counts)
})
