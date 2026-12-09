import { randomBytes, timingSafeEqual } from 'node:crypto'
import { createError, getCookie, getHeader, readBody, setCookie, setResponseHeader } from 'h3'
import type { H3Event } from 'h3'
import type { Caller, Producer, AccessResource } from '@nuxt-layers/logging'

const actors = {parent:'fixture-a',child:'fixture-b',sibling:'fixture-c',denied:'fixture-a'} as const
type Actor=keyof typeof actors
const sessions=new Map<string,{actor:Actor;expires:number}>()
export const producers=new WeakMap<object,Producer>()
const readActions=new Set(['logging.presentation.read','logging.read','logging.delivery.read','logging.health.read','logging.health.scope.read','logging.policy.read','logging.operations.read'])
const operatorActions=new Set(['logging.export','logging.restrict','logging.erase','logging.retention.run','logging.delivery.retry','logging.delivery.reconcile','logging.policy.change','logging.provider.erase','logging.provider.restrict','logging.provider.recover'])
export const resolveCaller=async(event:H3Event):Promise<Caller|null>=>{
 const id=getCookie(event,'logging_test_session'),session=id?sessions.get(id):undefined
 if(!session||session.expires<=Date.now())return null
 return {tenantId:actors[session.actor],subjectId:session.actor,assurance:{fixture:true}}
}
export const resolveProducer=async(event:H3Event)=>producers.get(event)??null
export const delegated=async(c:Caller,_a:string,r:AccessResource)=>({allowed:c.subjectId==='parent'&&c.tenantId==='fixture-a'&&r.tenantId==='fixture-b',reason:'fixture-explicit-descendant-grant'})
export const decide=async(c:Caller,a:string,r:AccessResource)=>{
 const same=c.tenantId===r.tenantId
 const reader=c.subjectId==='parent'||c.subjectId==='child'||c.subjectId==='sibling'
 return {allowed:a==='logging.submit'?same&&c.subjectId==='fixture-producer':reader&&(readActions.has(a)&&(same||(await delegated(c,a,r)).allowed)||c.subjectId==='parent'&&same&&operatorActions.has(a)),reason:'fixture-role'}
}
export async function establishSession(event:H3Event){
 setResponseHeader(event,'Cache-Control','no-store')
 if(process.env.NODE_ENV==='production'||getHeader(event,'origin')!=='http://127.0.0.1:3107')throw createError({statusCode:403})
 const expected=process.env.LOGGING_TEST_TOKEN
 if(!expected||!(/^[a-f0-9]{64}$/i.test(expected)))throw createError({statusCode:503})
 const body=await readBody<{actor?:unknown;token?:unknown}>(event)
 if(!body||typeof body.token!=='string'||!(/^[a-f0-9]{64}$/i.test(body.token))||!timingSafeEqual(Buffer.from(body.token),Buffer.from(expected))||typeof body.actor!=='string'||!Object.hasOwn(actors,body.actor))throw createError({statusCode:401})
 for(const [id,s] of sessions)if(s.expires<=Date.now())sessions.delete(id)
 if(sessions.size>=100)throw createError({statusCode:429})
 const old=getCookie(event,'logging_test_session');if(old)sessions.delete(old)
 const id=randomBytes(32).toString('hex'),actor=body.actor as Actor
 sessions.set(id,{actor,expires:Date.now()+3600000})
 setCookie(event,'logging_test_session',id,{httpOnly:true,sameSite:'strict',path:'/',maxAge:3600})
 return {actor,tenantId:actors[actor]}
}
