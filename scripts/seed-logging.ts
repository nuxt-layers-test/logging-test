import { createPostgresLogging } from '@nuxt-layers/logging/postgres'
import { normaliseError } from '@nuxt-layers/error-normalisation'
import { loggingPool } from '../server/utils/logging-database.ts'
import { fixtureSources, fixtureSettings, fixtureExternal, normalisedCatalogue, severities } from '../fixtures/diagnostics.ts'

// Real PostgreSQL; synthetic source events and local qualification are fixture evidence only.
// The seed is a separate headless public consumer. No direct diagnostic-store reads.
if(process.env.NODE_ENV==='production')throw new Error('Local acceptance fixture only')
type Tenant='fixture-a'|'fixture-b'
const pool=loggingPool()
let service:Awaited<ReturnType<typeof createPostgresLogging<Tenant>>>|undefined
try {
 service=await createPostgresLogging<Tenant>(pool,{
  ...fixtureSettings,
  resolveCaller:async tenantId=>({tenantId,subjectId:'fixture-seeder',assurance:null}),
  resolveProducer:async()=>null,
  decide:async(caller,_action,resource)=>({allowed:caller.subjectId==='fixture-seeder'&&caller.tenantId===resource.tenantId,reason:'synthetic-fixture'}),
  now:()=>({instant:new Date().toISOString(),quality:'verified'}),
  externalSinks:fixtureExternal(),
 })
 const logging=service
 const started=Date.now()
 const counts:Record<string,number>={}
 const recordOutcome=(receipt:{status:string;code:string})=>{
  counts[receipt.status]=(counts[receipt.status]??0)+1
  if(receipt.status!=='accepted')throw new Error('Synthetic fixture intake failed: '+receipt.code)
 }
 const recent=async(tenantId:Tenant,source:string,age:number,code?:string,correlation?:string)=>{
  const result=await logging.readDiagnostics(tenantId,{tenantId,source,from:new Date(started-age).toISOString(),to:new Date().toISOString(),limit:1,...(code?{code}:{}),...(correlation?{correlation}:{})})
  if(result.status!=='completed')throw new Error('Synthetic fixture query failed: '+result.status)
  return result.records.length>0
 }
 const bind=(source:string)=>logging.bindProducer(source,async(tenantId:Tenant)=>({tenantId,source,subjectId:'fixture-seeder',assurance:null}))
 if(!await recent('fixture-a','authentication',3600000,'authentication.normalised','normalised-authentication-fixture')){
  const result=normaliseError(new Error('private synthetic challenge payload'),'CHALLENGE_DELAY',normalisedCatalogue,{outcome:'uncertain',correlation:'normalised-authentication-fixture'},{diagnostic:true,correlation:true})
  recordOutcome(await bind('authentication').submitNormalised('fixture-a',result.diagnostic,new Date(started).toISOString()))
 }
 for(const {source,count,codes} of fixtureSources){
  const publisher=bind(source)
  const existing=new Set<Tenant>()
  for(const tenant of ['fixture-a','fixture-b'] as const)if(await recent(tenant,source,22*3600000))existing.add(tenant)
  for(let i=0;i<count;i++){
   const tenant=i%5===4?'fixture-b':'fixture-a'
   if(existing.has(tenant))continue
   recordOutcome(await publisher.submit(tenant,{
    version:1,code:codes[i%codes.length]!,severity:severities[Math.floor(i/5+i)%severities.length]!,
    occurrenceTime:new Date(started-(count-i)*60000).toISOString(),correlation:source+'-sample-'+String(Math.floor(i/3)+1).padStart(3,'0'),
    attributes:{latency:10+i*17,attempt:i%3+1,successful:i%5<3},
   }))
  }
 }
 console.info('[logging-test] Synthetic fixture submission outcomes:',counts)
}finally{
 await service?.shutdown()
 await pool.end()
}
