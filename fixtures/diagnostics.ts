// Source-owned synthetic acceptance catalogue and data, not operational IAM or policy.
import type { Catalogue } from '@nuxt-layers/error-normalisation'
import type { FixturePrincipal } from '@nuxt-layers/logging/fixture'
import type { Options, Rule, Severity } from '@nuxt-layers/logging'
export const fixtureSource='fixture'
export const fixtureTenant='fixture-a'
export const fixtureSources=[
 {source:'authentication',count:40,codes:['authentication.signin','authentication.challenge','authentication.session']},
 {source:'authorisation',count:30,codes:['authorisation.decision','authorisation.policy']},
 {source:'identity',count:30,codes:['identity.lookup','identity.update']},
 {source:'scheduler',count:40,codes:['scheduler.execute','scheduler.delay','scheduler.complete']},
 {source:'storage',count:40,codes:['storage.read','storage.write','storage.transfer']},
 {source:'mailer',count:30,codes:['mailer.submit','mailer.delivery']},
 {source:'infrastructure',count:40,codes:['infrastructure.health','infrastructure.connection','infrastructure.capacity']},
]
export const normalisedCatalogue:Catalogue={schemaVersion:1,source:'authentication',revision:'fixture-1',definitions:[
 {inputCode:'CHALLENGE_DELAY',code:'authentication.normalised',category:'unavailable',messageKey:'authentication.challenge',retry:'conditional',severity:'warning'},
]}
export const severities:Severity[]=['debug','info','warn','error','fatal']
export const fixtureRules:Rule[]=[
 {source:'fixture',code:'fixture.ok',purpose:'test',attributes:['latency']},
 {source:'authentication',code:'authentication.normalised',purpose:'test',attributes:[]},
 ...fixtureSources.flatMap(({source,codes})=>codes.map(code=>({source,code,purpose:'test',attributes:['latency','attempt','successful'],destinations:['fixture-external']}))),
]
const fixtureReadActions=['logging.read','logging.delivery.read','logging.health.read','logging.health.scope.read','logging.policy.read','logging.export','logging.erase','logging.restrict','logging.recover','logging.delivery.retry','logging.delivery.reconcile','logging.policy.change']
const fixtureReadSources=[...new Set(fixtureRules.map(rule=>rule.source))]
export const fixturePrincipals:FixturePrincipal[]=[
 ...['operator','light','dark','rate-probe'].map(key=>({key,tenantId:fixtureTenant,subjectId:'fixture-'+key,actions:fixtureReadActions,sources:fixtureReadSources})),
 {key:'server',tenantId:fixtureTenant,subjectId:'fixture-server',source:fixtureSource,actions:['logging.submit'],sources:[fixtureSource]},
]
export const fixtureSettings={rules:fixtureRules,policyRevision:'fixture-v1',retentionMs:86400000,capacity:10000}
export function fixtureExternal():NonNullable<Options<unknown>['externalSinks']>{
 const attempts=new Set<string>()
 return [{id:'fixture-external',maxAttempts:1,sink:{write:async record=>{
  if(record.severity==='error'&&!attempts.has(record.id)){attempts.add(record.id);return 'refused'}
  if(record.severity==='fatal')return 'uncertain'
  return 'delivered'
 }}}]
}
