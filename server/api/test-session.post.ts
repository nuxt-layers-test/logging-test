import { establishSession, producers } from '../utils/test-identity'
import { getLogging } from '@nuxt-layers/logging/nuxt/server'
export default defineEventHandler(async event=>{
 const result=await establishSession(event)
 const service=getLogging(useNitroApp())
 if(service){
  producers.set(event,{tenantId:result.tenantId,subjectId:'fixture-producer',assurance:{fixture:true},source:'authentication'})
  try{await service.submit(event,{version:1,code:'authentication.signin',severity:'info',occurrenceTime:new Date().toISOString(),attributes:{successful:true}})}finally{producers.delete(event)}
 }
 return result
})
