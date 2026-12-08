import {test} from 'node:test'
import assert from 'node:assert/strict'
const base='http://127.0.0.1:3107'
const mode=process.env.LOGGING_TEST_MODE
test('presentation selection leaves independent authorised HTTP service operational',async()=>{
 assert.ok(mode==='api-only'||mode==='remapped','Start the matching isolated development mode')
 const absent=await fetch(base+'/logging',{redirect:'manual'})
 assert.equal(absent.status,404)
 const api=await fetch(base+'/api/logging/operation',{method:'POST',headers:{origin:base,'content-type':'application/json','x-logging-request':'1'},body:JSON.stringify({operation:'sources',input:{tenantId:'fixture-a'}})})
 assert.equal(api.status,200)
 assert.equal((await api.json()).status,'completed')
 if(mode==='remapped'){
  for(const suffix of ['','/records','/records/fixture-id','/delivery','/settings','/data-management']){
   const route=await fetch(base+'/operations/logging'+suffix)
   assert.equal(route.status,200)
   assert.match(route.headers.get('cache-control'),/no-store/)
  }
 }
})
