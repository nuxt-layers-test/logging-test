import {readFileSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {createRequire} from 'node:module'
import pg from 'pg'
const root=process.env.LOCALAPPDATA
if(!root)throw new Error('LOCALAPPDATA is required')
const c=JSON.parse(readFileSync(join(root,'NuxtLayers','development','owners','logging','migration.json'),'utf8'))
if(c.schema!=='logging'||c.user!=='nl_logging_migration'||c.host!=='127.0.0.1'||c.port!==5432||c.database!=='nuxt_layers'||typeof c.password!=='string')throw new Error('Invalid logging migration connection')
const require=createRequire(import.meta.url)
const sql=readFileSync(join(dirname(require.resolve('@nuxt-layers/logging')),'..','..','migrations','001-logging.sql'),'utf8')
const client=new pg.Client({host:c.host,port:c.port,database:c.database,user:c.user,password:c.password,connectionTimeoutMillis:5000})
try{await client.connect();await client.query(sql);console.log('Logging schema migration completed')}finally{await client.end()}
