import { createApp } from './app.js';
import { PORT } from './config.js';

createApp().listen(PORT, () => {
  console.log(`CityFix server running on http://localhost:${PORT}`);
});
