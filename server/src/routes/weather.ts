import { Router } from 'express';

const cacheDuration = 10 * 60 * 1000;
const requestTimeout = 8000;

export function weatherRoutes() {
  const router = Router();
  let cachedWeather: unknown = null;
  let cachedAt = 0;

  router.get('/', async (_req, res) => {
    if (cachedWeather && Date.now() - cachedAt < cacheDuration) {
      res.json(cachedWeather);
      return;
    }

    try {
      const url =
        'https://api.open-meteo.com/v1/forecast' +
        '?latitude=43.8563' +
        '&longitude=18.4131' +
        '&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,snowfall,weather_code,wind_speed_10m' +
        '&hourly=temperature_2m,precipitation_probability,precipitation,snowfall' +
        '&timezone=Europe%2FSarajevo' +
        '&forecast_days=1';

      const response = await fetch(url, { signal: AbortSignal.timeout(requestTimeout) });
      if (!response.ok) {
        res.status(502).json({ error: 'Weather information could not be loaded.' });
        return;
      }

      const weather = await response.json();
      const temperature = weather.current.temperature_2m;
      const precipitation = weather.current.precipitation;
      const snowfall = weather.current.snowfall;
      const result = {
        location: 'Sarajevo',
        current: {
          temperature,
          feelsLike: weather.current.apparent_temperature,
          humidity: weather.current.relative_humidity_2m,
          precipitation,
          snowfall,
          weatherCode: weather.current.weather_code,
          windSpeed: weather.current.wind_speed_10m,
        },
        hourly: weather.hourly,
        icyRisk: temperature <= 1 && (precipitation > 0 || snowfall > 0),
      };

      cachedWeather = result;
      cachedAt = Date.now();
      res.json(result);
    } catch {
      res.status(502).json({ error: 'Unable to retrieve weather information.' });
    }
  });

  return router;
}
