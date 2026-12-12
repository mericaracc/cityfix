import 'dotenv/config';
import { createApp } from './app.ts';

const port = process.env.PORT || 4000;
createApp().listen(port, () => {
  console.log(`CityFix listening on http://localhost:${port}`);
});
