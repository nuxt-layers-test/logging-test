import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const cli=new URL('../node_modules/@playwright/test/cli.js',import.meta.url)
const install=process.argv[2]==='install'
const args=install?['install','chromium','--only-shell']:['test',...process.argv.slice(2)]
const child=spawn(process.execPath,[fileURLToPath(cli),...args],{stdio:'inherit',env:{...process.env,PLAYWRIGHT_BROWSERS_PATH:'0'}})
const timer=install?setTimeout(()=>{console.error('Browser provisioning exceeded 10 minutes');child.kill();process.exitCode=1},600000):undefined
child.on('error',e=>{console.error(e.message);process.exitCode=1;if(timer)clearTimeout(timer)})
child.on('exit',(code,signal)=>{if(timer)clearTimeout(timer);if(code!==0||signal)process.exitCode=1})
