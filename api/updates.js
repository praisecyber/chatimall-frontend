const APP_ID = 'com.chatimall.app';
const UPDATE_MANIFEST_URL =
  'https://github.com/praisecyber/chatimall/releases/latest/download/update-manifest.json';
const UPDATE_ASSET_PREFIX = 'https://github.com/praisecyber/chatimall/releases/download/';
const VERSION_PATTERN = /^(\d+)\.(\d+)\.(\d+)(?:\+[0-9A-Za-z.-]+)?$/;
const CHECKSUM_PATTERN = /^[a-f0-9]{64}$/i;

function jsonResponse(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
  });
}

function parseVersion(version) {
  const match = VERSION_PATTERN.exec(version);
  return match ? match.slice(1, 4).map(BigInt) : null;
}

function compareVersions(left, right) {
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) return left[index] > right[index] ? 1 : -1;
  }
  return 0;
}

export async function handleUpdateCheck({ method, payload, loadManifest }) {
  if (method !== 'POST') {
    return jsonResponse({ error: 'method_not_allowed' }, 405, { Allow: 'POST' });
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return jsonResponse({ error: 'invalid_request' }, 400);
  }

  if (payload.app_id !== APP_ID || typeof payload.version_name !== 'string') {
    return jsonResponse({
      error: 'no_new_version_available',
      message: 'No new version available',
    });
  }

  let manifest;
  try {
    manifest = await loadManifest();
  } catch (error) {
    console.error('Unable to load the Android update manifest from GitHub Releases.', error);
    return jsonResponse({
      error: 'update_manifest_unavailable',
      message: 'The update service is temporarily unavailable',
    }, 503);
  }

  const expectedUpdateUrl =
    typeof manifest?.version === 'string'
      ? `${UPDATE_ASSET_PREFIX}v${manifest.version}/Chatimall-update.zip`
      : '';
  if (
    !manifest ||
    typeof manifest.version !== 'string' ||
    !parseVersion(manifest.version) ||
    typeof manifest.checksum !== 'string' ||
    !CHECKSUM_PATTERN.test(manifest.checksum) ||
    typeof manifest.url !== 'string' ||
    manifest.url !== expectedUpdateUrl
  ) {
    console.error('The Android update manifest from GitHub Releases is invalid.');
    return jsonResponse({
      error: 'invalid_update_manifest',
      message: 'The update service is temporarily unavailable',
    }, 503);
  }

  if (payload.version_name !== 'builtin') {
    const currentVersion = parseVersion(payload.version_name);
    if (!currentVersion || compareVersions(currentVersion, parseVersion(manifest.version)) >= 0) {
      return jsonResponse({
        error: 'no_new_version_available',
        message: 'No new version available',
      });
    }
  }

  return jsonResponse({
    checksum: manifest.checksum,
    url: manifest.url,
    version: manifest.version,
  });
}

async function loadLatestManifest() {
  const manifestResponse = await fetch(UPDATE_MANIFEST_URL, { cache: 'no-store' });
  if (!manifestResponse.ok) {
    throw new Error(`Latest release manifest request returned HTTP ${manifestResponse.status}`);
  }

  return manifestResponse.json();
}

export default async function handler(request, response) {
  const result = await handleUpdateCheck({
    method: request.method,
    payload: request.body,
    loadManifest: loadLatestManifest,
  });

  response.setHeader('Cache-Control', result.headers.get('Cache-Control'));
  const allowedMethod = result.headers.get('Allow');
  if (allowedMethod) response.setHeader('Allow', allowedMethod);
  return response.status(result.status).json(await result.json());
}
