import Anthropic from '@anthropic-ai/sdk';
import { env } from './env.js';

let client: Anthropic | null = null;

export function getClient(): Anthropic {
  if (client) return client;
  client = new Anthropic({
    baseURL: env.ANTHROPIC_BASE_URL,
    apiKey: env.requireAnthropicKey(),
  });
  return client;
}
