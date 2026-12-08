import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createServer } from 'vite';

// Injects a static, crawlable render of the landing page into dist/index.html.
//
// The app is a client-rendered SPA, so without this the HTML served to crawlers
// contains only the startup splash image and no readable content. React clears
// #root when it mounts, so the injected markup does not change runtime behaviour —
// it only makes the marketing content visible to search engines and link previews.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const INDEX_HTML = path.join(root, 'dist', 'index.html');
const ROOT_MARKER = '<div id="root">';

async function renderLandingMarkup() {
  const server = await createServer({
    root,
    logLevel: 'warn',
    appType: 'custom',
    server: { middlewareMode: true },
  });

  try {
    const mod = await server.ssrLoadModule('/src/prerender.tsx');
    return mod.renderLanding();
  } finally {
    await server.close();
  }
}

async function main() {
  const markup = await renderLandingMarkup();
  if (typeof markup !== 'string' || markup.trim().length === 0) {
    throw new Error('Prerender produced no markup; refusing to inject an empty page.');
  }

  const html = await readFile(INDEX_HTML, 'utf8');
  if (!html.includes(ROOT_MARKER)) {
    throw new Error(`Could not find ${ROOT_MARKER} in dist/index.html.`);
  }
  if (html.includes('data-prerendered')) {
    console.log('• dist/index.html already contains prerendered markup; skipping.');
    return;
  }

  const injected = `${ROOT_MARKER}<div id="prerendered-landing" data-prerendered="true">${markup}</div>`;
  // Use a function replacement so markup containing "$" sequences is inserted literally.
  const output = html.replace(ROOT_MARKER, () => injected);
  await writeFile(INDEX_HTML, output, 'utf8');
  console.log(`✓ Prerendered landing content (${markup.length} chars) into dist/index.html`);
}

main().catch((error) => {
  console.error('✗ Prerender failed:', error);
  process.exit(1);
});
