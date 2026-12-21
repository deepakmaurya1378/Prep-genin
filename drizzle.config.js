import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd()); // reads .env.local, so the password stays out of Git

/** @type {import("drizzle-kit").Config } */
export default {
    schema: "./utils/schema.js",
    dialect: 'postgresql',
    dbCredentials: {
        url: process.env.DATABASE_URL || process.env.NEXT_PUBLIC_DRIZLE_DB_URL,
    }
}
