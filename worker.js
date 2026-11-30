import { handleUpdateCheck } from './api/updates.js';

async function loadUpdateManifest(request, assets) {
  const manifestUrl = new URL('/updates/latest.json', request.url);
  const response = await assets.fetch(
    new Request(manifestUrl, { headers: { 'Cache-Control': 'no-cache' } })
  );

  if (!response.ok) {
    throw new Error(`Manifest request returned HTTP ${response.status}`);
  }

  return response.json();
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/updates' && !url.pathname.startsWith('/api/updates/')) {
      return env.ASSETS.fetch(request);
    }

    let payload;
    if (request.method === 'POST') {
      try {
        payload = await request.json();
      } catch {
        payload = null;
      }
    }

    return handleUpdateCheck({
      method: request.method,
      payload,
      origin: url.origin,
      loadManifest: () => loadUpdateManifest(request, env.ASSETS),
    });
  },
};
