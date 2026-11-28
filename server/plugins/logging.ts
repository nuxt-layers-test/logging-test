import { provideLogging,closeLogging } from '@nuxt-layers/logging/nuxt/server'
export default defineNitroPlugin(app=>{
 if(process.env.NODE_ENV==='production')throw new Error('Local acceptance fixture only')
 const caller={tenantId:'fixture-a',subjectId:'fixture-operator',assurance:null,source:'fixture'}
 provideLogging(app,{
  resolveCaller:async e=>e.node.req.headers['x-fixture-deny']==='1'?null:caller,
  resolveProducer:async()=>caller,
  decide:async()=>({allowed:true,reason:'local-test-only'}),
  now:()=>({instant:new Date().toISOString(),quality:'unknown'}),
  localSink:{write:async()=> 'delivered'},
  rules:[{source:'fixture',code:'fixture.ok',purpose:'test',attributes:['latency']}],
  policyRevision:'fixture-v1',retentionMs:60000,
  approveLifecycle:async()=>({status:'approved',evidenceRef:'fixture-only',preservation:'clear'}),
 })
 app.hooks.hook('close',()=>closeLogging(app))
})
