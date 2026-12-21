import 'server-only'; // the build fails if a browser component imports this file
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema'

// The old NEXT_PUBLIC_ name is only a fallback until DATABASE_URL is set everywhere
const sql = neon(process.env.DATABASE_URL || process.env.NEXT_PUBLIC_DRIZLE_DB_URL);
export const db = drizzle(sql, { schema });
