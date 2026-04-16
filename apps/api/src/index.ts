import { serve } from '@hono/node-server';
import { app } from './app.js';
import { env } from './lib/env.js';

serve({ fetch: app.fetch, port: env.PORT }, ({ port }) => {
  const hasKey = env.ANTHROPIC_API_KEY ? 'present' : 'MISSING';
  console.log(`api listening on http://localhost:${port}`);
  console.log(`  ANTHROPIC_API_KEY: ${hasKey}`);
  console.log(`  ANTHROPIC_BASE_URL: ${env.ANTHROPIC_BASE_URL}`);
  console.log(`  LLM_MODEL: ${env.LLM_MODEL}`);
});
