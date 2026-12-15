/**
 * Opens a link the best way each platform can, so people can browse the full TikTok /
 * YouTube sites from inside Chatimall instead of pasting links:
 *   - Android (APK): an in-app browser sheet (Chrome Custom Tab) that stays over the app.
 *   - Desktop (Electron): an in-app window (see electron/main.cjs).
 *   - Web: a new browser tab (browsers cannot embed those sites directly).
 */
import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';

/** Window name the desktop shell recognises to open a link in-app rather than in the OS browser. */
export const WATCH_WINDOW = 'chatimall-watch';

export async function openInApp(url: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      await Browser.open({ url });
      return;
    } catch {
      // Fall through to the generic opener if the in-app browser is unavailable.
    }
  }
  window.open(url, WATCH_WINDOW, 'noopener,noreferrer');
}
