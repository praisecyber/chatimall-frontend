const { app, BrowserWindow, shell } = require('electron');

const APP_URL = new URL('https://praisecyber-chatimall-frontend.vercel.app/');

// Voice/video calls run inside the app window and need the microphone (plus the camera for video).
// Electron denies media requests by default, and a desktop window has nowhere to show a prompt, so
// the mic silently fails and calls drop. Grant these permissions programmatically for our own origin.
const ALLOWED_PERMISSIONS = new Set(['media', 'mediaKeySystem']);

function isAppOrigin(url) {
  if (!url) return true; // some permission checks omit the origin; the window only ever loads our app
  try {
    return new URL(url).origin === APP_URL.origin;
  } catch {
    return false;
  }
}

function grantMediaPermissions(session) {
  session.setPermissionRequestHandler((webContents, permission, callback, details) => {
    const origin = details && details.requestingUrl ? details.requestingUrl : webContents.getURL();
    callback(ALLOWED_PERMISSIONS.has(permission) && isAppOrigin(origin));
  });
  session.setPermissionCheckHandler((_webContents, permission, requestingOrigin) => (
    ALLOWED_PERMISSIONS.has(permission) && isAppOrigin(requestingOrigin)
  ));
}

// Video sites the Watch tab opens. Those load in a dedicated in-app window so people can
// browse TikTok / YouTube without leaving Chatimall — every other external link keeps
// opening in the system browser.
const WATCH_HOSTS = ['tiktok.com', 'youtube.com', 'youtu.be', 'youtube-nocookie.com'];

function isWatchUrl(rawUrl) {
  try {
    const host = new URL(rawUrl).hostname.replace(/^www\./, '').replace(/^m\./, '');
    return WATCH_HOSTS.some((domain) => host === domain || host.endsWith(`.${domain}`));
  } catch {
    return false;
  }
}

function openExternalUrl(rawUrl) {
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    console.error('Blocked an invalid external URL:', rawUrl);
    return;
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    console.error('Blocked an unsupported external URL protocol:', url.protocol);
    return;
  }

  shell.openExternal(url.href).catch((error) => {
    console.error('Could not open external URL:', error);
  });
}

async function createWindow() {
  const window = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 760,
    minHeight: 560,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#f7f9f7',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  window.webContents.setWindowOpenHandler(({ url }) => {
    if (isWatchUrl(url)) {
      // An in-app window the user can close, rather than kicking them to the OS browser.
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 1100,
          height: 800,
          autoHideMenuBar: true,
          backgroundColor: '#000000',
          webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
        },
      };
    }
    openExternalUrl(url);
    return { action: 'deny' };
  });

  grantMediaPermissions(window.webContents.session);

  window.webContents.on('will-navigate', (event, targetUrl) => {
    const target = new URL(targetUrl);
    if (target.origin === APP_URL.origin) return;

    event.preventDefault();
    openExternalUrl(targetUrl);
  });

  window.once('ready-to-show', () => window.show());
  await window.loadURL(APP_URL.href);
}

app.whenReady().then(async () => {
  await createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow().catch((error) => console.error('Could not create the Chatimall window:', error));
    }
  });
}).catch((error) => {
  console.error('Could not start Chatimall:', error);
  app.quit();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
