import type { H3Event } from 'h3'
import { composeLogging } from '@nuxt-layers/logging/nuxt/server'
import { createFixtureLoggingAccess } from '@nuxt-layers/logging/fixture'
import { loggingPool } from '../utils/logging-database'
import { fixturePrincipals, fixtureSettings, fixtureExternal } from '../../fixtures/diagnostics'

export default defineNitroPlugin(async app=>{
 const access=createFixtureLoggingAccess<H3Event>({
  mode:'isolated-test',principals:fixturePrincipals,
  resolveCallerKey:event=>getHeader(event,'x-fixture-deny')==='1'?null:getHeader(event,'x-logging-fixture-reader')??'operator',
  resolveProducerKey:event=>getHeader(event,'authorization')==='Bearer logging-test-server-fixture'?'server':null,
 })
 const pool=loggingPool()
 await composeLogging(app,{
  pool,release:()=>pool.end(),...fixtureSettings,...access,
  resolveHttpProducer:access.resolveProducer,
  now:()=>({instant:new Date().toISOString(),quality:'verified'}),
  externalSinks:fixtureExternal(),
  approveLifecycle:async()=>({status:'approved',evidenceRef:'fixture-only',preservation:'clear'}),
  reconcileDelivery:async()=>({status:'delivered',evidenceRef:'synthetic-fixture-evidence'}),
 })
})
