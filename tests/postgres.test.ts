import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {createPostgresDiagnosticStore} from '@nuxt-layers/logging/postgres'
import {loggingPool} from '../server/utils/logging-database.ts'
test('real provider persists diagnostic and lifecycle marker across adapter recreation',async()=>{
 const pool=loggingPool()
 try{
  let store=await createPostgresDiagnosticStore(pool)
  const stamp=new Date().toISOString(),tenantId='accept-'+randomUUID(),source='fixture',id=randomUUID()
  const target={tenantId,source,id}
  assert.equal(await store.save({record:{...target,code:'fixture.ok',severity:'info',occurrenceTime:stamp,receiptTime:stamp,timeQuality:'verified',attributes:{},policyRevision:'v1',purpose:'test',category:'technical',classification:'technical'},delivery:[]},10000),'stored')
  store=await createPostgresDiagnosticStore(pool)
  assert.equal((await store.load(tenantId,source,10))[0]?.record.id,id)
  assert.deepEqual(await store.load('other-'+tenantId,source,10),[])
  assert.equal(await store.commit({action:'erase',target,requestId:randomUUID(),subjectId:'operator',evidenceRef:'acceptance',committedAt:stamp}),'committed')
  assert.equal(await store.retentionRecord(target),null)
  assert.equal(await store.visibility(target),'erased')
  const c=await pool.connect()
  try{
   await c.query('BEGIN')
   const r=await c.query('SELECT count(*)::integer AS n FROM logging.logging_lifecycle')
   assert.equal(r.rows[0].n,0,'unscoped runtime query must not expose records')
   await c.query('ROLLBACK')
  }finally{c.release()}
 }finally{await pool.end()}
})
