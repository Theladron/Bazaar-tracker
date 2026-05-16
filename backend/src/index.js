import cors from 'cors';
import express from 'express';
import { HEROES } from './constants.js';
import { getDb } from './db.js';
import { fightsRouter } from './routes/fights.js';
import { runsRouter } from './routes/runs.js';
import { statsRouter } from './routes/stats.js';

const app = express();
const port = Number.parseInt(
  process.env.BACKEND_PORT ?? process.env.BAZAAR_API_PORT ?? '48291',
  10,
);

app.use(cors());
app.use(express.json());

app.get('/api/heroes', (_req, res) => res.json({ heroes: [...HEROES] }));

const deps = { getDb };

app.use('/api/runs', runsRouter(deps));
app.use('/api/fights', fightsRouter(deps));
app.use('/api/stats', statsRouter(deps));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal Server Error' });
});

getDb();
app.listen(port, '0.0.0.0', () => {
  console.log(`Bazaar API listening on ${port}`);
});
