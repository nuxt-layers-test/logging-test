import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {Pool} from 'pg'
export function loggingPool(){
 const root=process.env.LOCALAPPDATA
 if(!root)throw new Error('Logging acceptance requires provisioned LOCALAPPDATA owner configuration')
 const c=JSON.parse(readFileSync(join(root,'NuxtLayers','development','owners','logging','runtime.json'),'utf8'))
 if(c.schema!=='logging'||c.user!=='nl_logging_runtime'||c.host!=='127.0.0.1'||c.port!==5432||c.database!=='nuxt_layers'||typeof c.password!=='string')throw new Error('Invalid logging runtime connection')
 return new Pool({host:c.host,port:c.port,database:c.database,user:c.user,password:c.password,max:4,connectionTimeoutMillis:5000})
}
