import { Hono } from 'hono';
import { logger } from 'hono/logger';
import { chat } from './routes/chat.js';
import { cards } from './routes/cards.js';

export const app = new Hono();

app.use(logger());

app.get('/api/health', (c) => c.json({ ok: true }));

app.route('/api/chat', chat);
app.route('/api/cards', cards);
