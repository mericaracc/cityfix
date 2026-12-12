import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.ts';
import { databaseUrl as connectionString } from './databaseUrl.ts';

if (!connectionString) throw new Error('Set DATABASE_URL in server/.env');
export const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
