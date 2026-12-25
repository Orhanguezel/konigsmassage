// src/db/client.ts
import mysql from 'mysql2/promise';
import { drizzle } from 'drizzle-orm/mysql2';
import { mysqlAddress } from '@vps/shared-backend/db/address';
import { env } from '@/core/env';

export const pool = mysql.createPool({
  ...mysqlAddress(),
  user: env.DB.user,
  password: env.DB.password,
  database: env.DB.name,
  connectionLimit: 10,
  supportBigNumbers: true,
  dateStrings: true,
});

export const db = drizzle(pool);
