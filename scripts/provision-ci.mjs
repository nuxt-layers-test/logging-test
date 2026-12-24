// Ephemeral CI-only database roles. No production credentials or elevated runtime role.
import pg from 'pg'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { randomBytes } from 'node:crypto'
if(process.env.GITHUB_ACTIONS!=='true'||!process.env.RUNNER_TEMP)throw Error('CI fixture only')
const runtime=randomBytes(32).toString('hex'),migration=randomBytes(32).toString('hex')
const client=new pg.Client({host:'127.0.0.1',port:5432,user:'postgres',password:'ci-postgres-only',database:'nuxt_layers'})
try{
 await client.connect()
 await client.query("CREATE ROLE nl_logging_migration LOGIN NOSUPERUSER NOBYPASSRLS PASSWORD '"+migration+"'")
 await client.query("CREATE ROLE nl_logging_runtime LOGIN NOSUPERUSER NOBYPASSRLS PASSWORD '"+runtime+"'")
 await client.query('CREATE SCHEMA logging AUTHORIZATION nl_logging_migration')
 await client.query('GRANT USAGE ON SCHEMA logging TO nl_logging_runtime')
 const dir=join(process.env.RUNNER_TEMP,'logging-fixture','NuxtLayers','development','owners','logging')
 mkdirSync(dir,{recursive:true,mode:0o700})
 for(const [name,user,password] of [['runtime','nl_logging_runtime',runtime],['migration','nl_logging_migration',migration]])writeFileSync(join(dir,name+'.json'),JSON.stringify({host:'127.0.0.1',port:5432,database:'nuxt_layers',schema:'logging',user,password}),{mode:0o600})
}finally{await client.end()}
