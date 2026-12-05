import './env.js';
import { createApp } from './app.js';
import { ADMIN_TOKEN, PORT } from './config.js';

if (!ADMIN_TOKEN) {
  console.warn('ADMIN_TOKEN is not set, so admin actions will be refused. Copy .env.example to .env.');
}

createApp().listen(PORT, () => {
  console.log(`CityFix server running on http://localhost:${PORT}`);
});
