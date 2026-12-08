import {spawn,spawnSync} from 'node:child_process'
import {setTimeout as delay} from 'node:timers/promises'
const pnpm=process.env.npm_execpath
if(!pnpm)throw Error('Invoke using pnpm test:acceptance')
const base='http://127.0.0.1:3107'
const phase=process.argv[2]??'all'
if(!['all','provider','browser'].includes(phase))throw Error('Invalid acceptance phase')
const isJavaScript=/\.[cm]?js$/i.test(pnpm)
const executable=isJavaScript?process.execPath:pnpm
const prefix=isJavaScript?[pnpm]:[]
const start=(args,env={})=>spawn(executable,[...prefix,...args],{stdio:'inherit',env:{...process.env,PLAYWRIGHT_BROWSERS_PATH:'0',...env},detached:process.platform!=='win32'})
const wait=child=>new Promise((resolve,reject)=>{child.once('error',reject);child.once('exit',(code,signal)=>code===0&&!signal?resolve():reject(Error('Command failed: '+code+' '+signal)))})
const run=async(args,env)=>await wait(start(args,env))
async function responds(){
 try{await fetch(base,{signal:AbortSignal.timeout(1500)});return true}catch{return false}
}
async function readyService(){
 try{
  const response=await fetch(base+'/api/logging/operation',{
   method:'POST',headers:{origin:base,'content-type':'application/json','x-logging-request':'1'},
   body:JSON.stringify({operation:'sources',input:{tenantId:'fixture-a'}}),signal:AbortSignal.timeout(3000),
  })
  return response.ok&&(await response.json()).status==='completed'
 }catch{return false}
}
async function withHost(mode,checks){
 if(await responds())throw Error('Stop the existing independent host on port 3107')
 const child=start(['run','dev'],{LOGGING_TEST_MODE:mode})
 try{
  let ready=false
  for(let i=0;i<120;i++){
   if(child.exitCode!==null||child.signalCode!==null)throw Error('Development server exited')
   if(await readyService()){ready=true;break}
   await delay(500)
  }
  if(!ready)throw Error('Development server did not become ready')
  for(const check of checks)await run(['run',check],{LOGGING_TEST_MODE:mode})
 }finally{
  if(child.exitCode===null&&child.signalCode===null){
   if(process.platform==='win32')spawnSync('taskkill',['/PID',String(child.pid),'/T','/F'],{stdio:'ignore'})
   else try{process.kill(-child.pid,'SIGTERM')}catch{}
  }
  for(let i=0;i<40&&await responds();i++)await delay(250)
  if(await responds())throw Error('Acceptance host did not stop')
 }
}
if(await responds())throw Error('Stop the existing independent host before acceptance')
if(phase!=='browser'){
 await run(['run','db:migrate'])
 await run(['run','test:postgres'])
 await run(['run','fixture:seed'])
 await withHost('gui',phase==='all'?['test:http','test:browser']:['test:http'])
 await withHost('api-only',['test:presentation-mode'])
 await withHost('remapped',['test:presentation-mode'])
}else{
 await run(['run','fixture:seed'])
 await withHost('gui',['test:browser'])
}
