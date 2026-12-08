import { migrateLogging } from '@nuxt-layers/logging/postgres'
import { loggingPool } from '../server/utils/logging-database.ts'
const pool=loggingPool('migration')
try { await migrateLogging(pool); console.log('Logging schema migration completed') }
finally { await pool.end() }
