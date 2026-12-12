import 'dotenv/config';

// The test runner and "db:test" must use the same separate database.
export const testing = process.env.NODE_ENV === 'test' || Boolean(process.env.NODE_TEST_CONTEXT);
export const databaseUrl = testing
  ? process.env.TEST_DATABASE_URL || 'postgresql://localhost:5432/cityfix_test'
  : process.env.DATABASE_URL;

if (testing && databaseUrl && process.env.DATABASE_URL) {
  // Different credentials or URL options can still point at the app database.
  const app = new URL(process.env.DATABASE_URL);
  const test = new URL(databaseUrl);
  if (app.hostname === test.hostname && (app.port || '5432') === (test.port || '5432') &&
      app.pathname === test.pathname) {
    throw new Error('TEST_DATABASE_URL must be separate from DATABASE_URL');
  }
}
