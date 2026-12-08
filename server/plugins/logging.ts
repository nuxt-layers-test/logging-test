import { composePostgresLogging } from '@nuxt-layers/logging/nuxt/server'
import {createPostgresDiagnosticStore} from '@nuxt-layers/logging/postgres'
import {loggingPool} from '../utils/logging-database'
import type { Producer, Severity } from '@nuxt-layers/logging'
import {normaliseError,type Catalogue} from '@nuxt-layers/error-normalisation'

export default defineNitroPlugin(async app=>{
 if(process.env.NODE_ENV==='production')throw new Error('Local acceptance fixture only')
 const caller={tenantId:'fixture-a',subjectId:'fixture-operator',assurance:null,source:'fixture'}
 // Explicitly bounded, synthetic local acceptance principals. Separate independent
 // browser projects and the HTTP rate probe without weakening Logging's admission policy.
 const readers=new Map([
  ['light','fixture-browser-light'],['dark','fixture-browser-dark'],['rate-probe','fixture-rate-probe'],
 ])
 const permittedSubjects=new Set([caller.subjectId,...readers.values()])
 const sources=[
  {source:'authentication',count:40,codes:['authentication.signin','authentication.challenge','authentication.session']},
  {source:'authorisation',count:30,codes:['authorisation.decision','authorisation.policy']},
  {source:'identity',count:30,codes:['identity.lookup','identity.update']},
  {source:'scheduler',count:40,codes:['scheduler.execute','scheduler.delay','scheduler.complete']},
  {source:'storage',count:40,codes:['storage.read','storage.write','storage.transfer']},
  {source:'mailer',count:30,codes:['mailer.submit','mailer.delivery']},
  {source:'infrastructure',count:40,codes:['infrastructure.health','infrastructure.connection','infrastructure.capacity']}
 ]
 const normalisedCatalogue:Catalogue={schemaVersion:1,source:'authentication',revision:'fixture-1',definitions:[
  {inputCode:'CHALLENGE_DELAY',code:'authentication.normalised',category:'unavailable',messageKey:'authentication.challenge',retry:'conditional',severity:'warning'}
 ]}
 const severities:Severity[]=['debug','info','warn','error','fatal']
 const pool=loggingPool()
 try {
 const store=await createPostgresDiagnosticStore(pool)
 const attempts=new Set<string>()
 const service=await composePostgresLogging(app,pool,{
  resolveCaller:async e=>{
   if(e.node.req.headers['x-fixture-deny']==='1')return null
   const reader=e.node.req.headers['x-logging-fixture-reader']
   if(reader===undefined)return caller
   const subjectId=typeof reader==='string'?readers.get(reader):undefined
   return subjectId?{...caller,subjectId}:null
  },
  resolveProducer:async()=>null,
  decide:async(subject,action,resource)=>{
   const declared=resource.source==='fixture'||sources.some(entry=>entry.source===resource.source)
   const scoped=declared&&resource.tenantId===subject.tenantId&&subject.subjectId!==null&&permittedSubjects.has(subject.subjectId)
   const allowed=scoped&&(action==='logging.submit'||subject.tenantId===caller.tenantId)
   return {allowed,reason:allowed?'local-fixture-scoped':'denied'}
  },
  now:()=>({instant:new Date().toISOString(),quality:'verified'}),
  externalSinks:[{id:'fixture-external',maxAttempts:1,sink:{write:async record=>{
   if(record.severity==='error'&&!attempts.has(record.id)){attempts.add(record.id);return 'refused'}
   if(record.severity==='fatal')return 'uncertain'
   return 'delivered'
  }}}],
  reconcileDelivery:async()=>({status:'delivered',evidenceRef:'synthetic-fixture-evidence'}),
  rules:[
   {source:'fixture',code:'fixture.ok',purpose:'test',attributes:['latency']},
   {source:'authentication',code:'authentication.normalised',purpose:'test',attributes:[]},
   ...sources.flatMap(({source,codes})=>codes.map(code=>({source,code,purpose:'test',attributes:['latency','attempt','successful'],destinations:['fixture-external']})))
  ],
  policyRevision:'fixture-v1',retentionMs:86400000,
  // Shared durable development store: allow repeated acceptance runs without clearing history.
  capacity:10000,
  approveLifecycle:async()=>({status:'approved',evidenceRef:'fixture-only',preservation:'clear'}),
 })
 app.hooks.hook('close', async()=>{await pool.end()})
 // Fixture contexts are generated entirely on the server, not taken from requests.
 const bind=(source:string)=>service.bindProducer(source,async(tenantId:'fixture-a'|'fixture-b'):Promise<Producer>=>({...caller,tenantId,source}))
 const started=Date.now()
 const counts:Record<string,number>={}
 // Exercise the actual published Error Normalisation contract, separately from native synthetic intake.
 const recentNormalised=(await store.load('fixture-a','authentication',1000)).some(entry=>
  entry.record.code==='authentication.normalised'&&entry.record.correlation==='normalised-authentication-fixture'&&Date.parse(entry.record.receiptTime)>=started-3600000)
 if(!recentNormalised){
  const publisher=bind('authentication')
  {
   const result=normaliseError(new Error('private synthetic challenge payload'),'CHALLENGE_DELAY',normalisedCatalogue,{outcome:'uncertain',correlation:'normalised-authentication-fixture'},{diagnostic:true,correlation:true})
   const receipt=await publisher.submitNormalised('fixture-a',result.diagnostic,new Date(started).toISOString())
   counts[receipt.status]=(counts[receipt.status]??0)+1
   if(receipt.status!=='accepted')throw new Error('Normalised acceptance fixture intake failed: '+receipt.code)
  }
 }
 // Reuse retained bulk diagnostics while they still have at least two hours of visibility.
 for(const {source,count,codes} of sources){
  const publisher=bind(source)
  const recent=new Set<string>()
  for(const tenant of ['fixture-a','fixture-b']){
   const entries=await store.load(tenant,source,1000)
   if(entries.some(r=>Date.parse(r.record.receiptTime)>=started-(22*3600000)))recent.add(tenant)
  }
  for(let i=0;i<count;i++){
   if(recent.has(i%5===4?'fixture-b':'fixture-a'))continue
   const receipt=await publisher.submit(i%5===4?'fixture-b':'fixture-a',{
    version:1,code:codes[i%codes.length]!,severity:severities[Math.floor(i/5+i)%severities.length]!,
    occurrenceTime:new Date(started-(count-i)*60000).toISOString(),
    correlation:source+'-sample-'+String(Math.floor(i/3)+1).padStart(3,'0'),
    attributes:{latency:10+i*17,attempt:i%3+1,successful:i%5<3}
   })
   counts[receipt.status]=(counts[receipt.status]??0)+1
   if(receipt.status!=='accepted')throw new Error('Synthetic acceptance fixture intake failed: '+receipt.code)
  }
 }
 console.info('[logging-test] Synthetic fixture submission outcomes:',counts)
 }catch(error){await pool.end();throw error}
})
