import { getPublicApiPayload, CORS_HEADERS } from '../server/public-api.mjs';

export default async function handler(request, response) {
  for (const [k, v] of Object.entries(CORS_HEADERS)) response.setHeader(k, v);
  if (request.method === 'OPTIONS') return response.status(204).end();
  if (request.method !== 'GET') return response.status(405).json({ ok: false, error: 'GET only' });
  const origin = `https://${request.headers.host || 'localhost'}`;
  const url = new URL(request.url, origin);
  const path = url.searchParams.get('__path') || '';
  url.searchParams.delete('__path');
  const { status, cacheControl, payload } = await getPublicApiPayload(url, { origin, path });
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  response.setHeader('Cache-Control', cacheControl);
  return response.status(status).json(payload);
}
