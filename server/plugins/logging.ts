import { composePostgresLogging } from '@nuxt-layers/logging/nuxt/server'
import { loggingPool } from '../utils/logging-database'
import { fixtureReader, fixtureReaders, fixtureServer, fixtureSettings, fixtureExternal } from '../../fixtures/diagnostics'

export default defineNitroPlugin(async app=>{
 if(process.env.NODE_ENV==='production')throw new Error('Local acceptance fixture only')
 const pool=loggingPool()
 const readers=new Set([fixtureReader.subjectId,...fixtureReaders.values()])
 await composePostgresLogging(app,pool,{
  ...fixtureSettings,
  resolveCaller:async e=>{
   if(e.node.req.headers['x-fixture-deny']==='1')return null
   const reader=e.node.req.headers['x-logging-fixture-reader']
   if(reader===undefined)return fixtureReader
   const subjectId=typeof reader==='string'?fixtureReaders.get(reader):undefined
   return subjectId?{...fixtureReader,subjectId}:null
  },
  resolveProducer:async()=>null,
  // Explicit synthetic server credential. Loopback-only test adapter, never operational authentication.
  resolveHttpProducer:async e=>e.node.req.headers.authorization==='Bearer logging-test-server-fixture'?fixtureServer:null,
  decide:async(caller,action,resource)=>{
   const scoped=resource.tenantId===fixtureReader.tenantId&&caller.tenantId===resource.tenantId&&fixtureSettings.rules.some(rule=>rule.source===resource.source)
   const allowed=scoped&&(caller.subjectId===fixtureServer.subjectId?action==='logging.submit'&&resource.source===fixtureServer.source:caller.subjectId!==null&&readers.has(caller.subjectId)&&action!=='logging.submit')
   return {allowed,reason:allowed?'local-fixture-scoped':'denied'}
  },
  now:()=>({instant:new Date().toISOString(),quality:'verified'}),
  externalSinks:fixtureExternal(),
  reconcileDelivery:async()=>({status:'delivered',evidenceRef:'synthetic-fixture-evidence'}),
  approveLifecycle:async()=>({status:'approved',evidenceRef:'fixture-only',preservation:'clear'}),
 },()=>pool.end())
})
