import { Router } from 'express';
import { computeDistrictStatus, computeStats } from '../stats.js';
import { readIssues } from '../store.js';

export const statsRouter = Router();

// GET /api/stats: summary numbers for the home page and the dashboard.
statsRouter.get('/', async (req, res) => {
  res.json(computeStats(await readIssues()));
});

// GET /api/stats/districts: one row per district for the city status page.
statsRouter.get('/districts', async (req, res) => {
  res.json(computeDistrictStatus(await readIssues()));
});
