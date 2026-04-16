import { env } from './env.js';

type ImageGenResponse = {
  data?: Array<{ url?: string }>;
  error?: { message?: string };
};

export async function generateImage(
  prompt: string,
  signal?: AbortSignal,
): Promise<string> {
  const res = await fetch(`${env.requireImageBaseUrl()}/images/generations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.requireImageKey()}`,
    },
    body: JSON.stringify({
      model: env.requireImageModel(),
      prompt,
      size: '1024x1024',
    }),
    signal,
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`image gen failed: ${res.status} ${body}`);
  }

  const json = (await res.json()) as ImageGenResponse;
  const url = json.data?.[0]?.url;
  if (!url) {
    throw new Error(`image gen returned no url: ${JSON.stringify(json)}`);
  }
  return url;
}
