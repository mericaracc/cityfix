// Loads variables from server/.env into process.env.
// Imported first by every entry point, before config.js reads process.env.
import dotenv from 'dotenv';

dotenv.config({ quiet: true });
