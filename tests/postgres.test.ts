import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {normaliseError, type Catalogue} from '@nuxt-layers/error-normalisation'
import {composeLogging,migrateLogging} from '@nuxt-layers/logging/postgres'
import {loggingPool} from '../server/utils/logging-database.ts'
test('real provider persists diagnostic and lifecycle state across public service recreation',async()=>{
 const pool=loggingPool(),tenantId='accept-'+randomUUID(),source='fixture'
 const compose=()=>composeLogging<string>({
  pool,resolveCaller:async subjectId=>({tenantId,subjectId,assurance:null}),
  decide:async(caller,action,resource)=>({allowed:caller.subjectId==='operator'&&resource.tenantId===tenantId&&resource.source===source&&['logging.submit','logging.read','logging.erase'].includes(action),reason:'isolated fixture'}),
  now:()=>({instant:new Date().toISOString(),quality:'verified'}),
  rules:[{source,code:'fixture.ok',purpose:'test',attributes:[]}],
  policyRevision:'v1',retentionMs:86400000,capacity:10000,
  approveLifecycle:async()=>({status:'approved',evidenceRef:'fixture-only',preservation:'clear'}),
 })
 let service:Awaited<ReturnType<typeof compose>>|undefined
 try{
  service=await compose()
  const stamp=new Date().toISOString()
  const receipt=await service.bindProducer<string>(source,async subjectId=>({tenantId,subjectId,source,assurance:null})).submit('operator',{version:1,code:'fixture.ok',severity:'info',occurrenceTime:stamp})
  assert.equal(receipt.status,'accepted')
  assert.ok(receipt.id)
  const target={tenantId,source,id:receipt.id}
  const query={...target,from:stamp,to:new Date().toISOString(),limit:10}
  assert.equal((await service.shutdown()).status,'completed')
  service=await compose()
  assert.equal((await service.readDiagnostics('operator',query)).records[0]?.id,receipt.id)
  assert.equal((await service.readDiagnostics('operator',{...query,tenantId:'other-'+tenantId})).status,'rejected')
  assert.equal((await service.eraseDiagnostic('operator',target,randomUUID())).status,'committed')
  await service.shutdown()
  service=await compose()
  assert.deepEqual((await service.readDiagnostics('operator',query)).records,[])
  const c=await pool.connect()
  try{
   await c.query('BEGIN')
   const answer=await c.query('SELECT count(*)::integer AS n FROM logging.logging_lifecycle')
   assert.equal(answer.rows[0].n,0,'unscoped runtime query must not expose records')
   await c.query('ROLLBACK')
  }finally{c.release()}
 }finally{await service?.shutdown();await pool.end()}
})

test('published Error Normalisation projection survives Logging recomposition on real PostgreSQL', async () => {
 const pool=loggingPool()
 const tenantId='normalised-'+randomUUID(),source='acceptance.normalised'
 const catalogue:Catalogue={schemaVersion:1,source,revision:'1',definitions:[
  {inputCode:'PROVIDER_DELAY',code:'provider.delay',category:'unavailable',messageKey:'provider.delay',retry:'conditional',severity:'warning'}
 ]}
 const raw=new Error('private provider payload must not enter diagnostics')
 const normalised=normaliseError(raw,'PROVIDER_DELAY',catalogue,{outcome:'uncertain',correlation:'opaque-acceptance'},{diagnostic:true,correlation:true})
 const stamp=new Date().toISOString()
 type Event='producer'|'reader'|'outsider'
 const compose=async()=>composeLogging<Event>({
  pool,
  resolveCaller:async event=>event==='producer'?null:{tenantId:event==='reader'?tenantId:'other-'+tenantId,subjectId:'reader',assurance:null},
  resolveProducer:async event=>event==='producer'?{tenantId,source,subjectId:'producer',assurance:null}:null,
  decide:async(caller,action,resource)=>({allowed:resource.tenantId===caller.tenantId&&resource.source===source&&((action==='logging.submit'&&caller.subjectId==='producer')||(action==='logging.read'&&caller.subjectId==='reader')),reason:'isolated acceptance'}),
  now:()=>({instant:new Date().toISOString(),quality:'unknown'}),
  catalogues:[{catalogue,purpose:'diagnostics'}],
  policyRevision:'acceptance-1',capacity:10000,retentionMs:86400000,
 })
 let service:Awaited<ReturnType<typeof compose>>|undefined
 try{
  service=await compose()
  assert.equal((await service.submitNormalised('reader',normalised.diagnostic,stamp)).code,'LOG_DENIED')
  assert.equal((await service.submitNormalised('producer',{...normalised.diagnostic,source:'different-source'},stamp)).code,'LOG_INVALID')
  assert.equal((await service.submitNormalised('producer',normalised,stamp)).code,'LOG_INVALID')
  const publisher=service.bindProducer(source,async (event:Event)=>event==='producer'?{tenantId,source,subjectId:'producer',assurance:null}:null)
  const receipt=await publisher.submitNormalised('producer',normalised.diagnostic,stamp)
  assert.equal(receipt.status,'accepted')
  assert.ok(receipt.id)
  assert.equal((await service.shutdown()).status,'completed')
  service=await compose()
  const query={tenantId,source,from:stamp,to:new Date().toISOString(),limit:10,id:receipt.id}
  const read=await service.readDiagnostics('reader',query)
  assert.equal(read.status,'completed')
  assert.equal(read.records.length,1)
  const record=read.records[0]
  assert.ok(record)
  assert.equal(record.id,receipt.id)
  assert.equal(record.code,'provider.delay')
  assert.equal(record.severity,'warn')
  assert.equal(record.source,source)
  assert.equal(record.correlation,'opaque-acceptance')
  assert.equal(record.timeQuality,'unknown')
  assert.equal(record.policyRevision,'acceptance-1')
  assert.deepEqual(Object.keys(record.attributes),[])
  assert.equal(JSON.stringify(record).includes('private provider payload'),false)
  for(const field of ['revision','outcome','retry','messageKey','cause','raw'])assert.equal(Object.hasOwn(record,field),false)
  assert.equal((await service.readDiagnostics('outsider',query)).status,'rejected')
  assert.equal((await migrateLogging(pool).then(()=>null, e=>e.message)), 'LOG_DATABASE_INCOMPATIBLE')
  assert.equal(normalised.diagnostic.outcome,'uncertain')
 }finally{
  await service?.shutdown()
  await pool.end()
 }
})


test('real PostgreSQL accepts a bounded concurrent burst through the published producer port',async()=>{
 const pool=loggingPool(),tenantId='burst-'+randomUUID(),source='acceptance.burst'
 let service:Awaited<ReturnType<typeof composeLogging<string>>>|undefined
 try{
  service=await composeLogging<string>({
   pool,
   resolveCaller:async subjectId=>({tenantId,subjectId,assurance:null}),resolveProducer:async()=>null,
   decide:async(caller,action,resource)=>({allowed:caller.subjectId==='producer'&&resource.tenantId===tenantId&&resource.source===source&&['logging.submit','logging.read'].includes(action),reason:'isolated fixture'}),
   now:()=>({instant:new Date().toISOString(),quality:'unknown'}),rules:[{source,code:'burst.ok',purpose:'test',attributes:['sequence']}],
   policyRevision:'burst-v1',retentionMs:86400000,capacity:10000,pendingCapacity:16,pendingTimeoutMs:10000,
  })
  const publisher=service.bindProducer<string>(source,async subjectId=>({tenantId,subjectId,assurance:null,source}))
  const from=new Date().toISOString()
  const receipts=await Promise.all(Array.from({length:8},(_,sequence)=>publisher.submit('producer',{version:1,code:'burst.ok',severity:'info',occurrenceTime:from,attributes:{sequence}})))
  assert.ok(receipts.every(receipt=>receipt.status==='accepted'))
  assert.equal(new Set(receipts.map(receipt=>receipt.id)).size,8)
  const result=await service.readDiagnostics('producer',{tenantId,source,from,to:new Date().toISOString(),limit:20})
  assert.equal(result.status,'completed')
  assert.equal(result.records.length,8)
  assert.deepEqual(result.records.map(r=>r.attributes.sequence).sort(),[0,1,2,3,4,5,6,7])
 }finally{await service?.shutdown();await pool.end()}
})
