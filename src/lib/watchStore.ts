/**
 * Recent + saved videos for the private Watch tab. Kept on this device only (localStorage):
 * nobody else can see it, and it is what lets people tap to replay instead of re-pasting links.
 */
import type { WatchPlatform } from './watchMedia';

export interface WatchEntry {
  platform: WatchPlatform;
  videoId: string;
  title?: string;
  thumbnail?: string;
  at: number;
}

const RECENT_KEY = 'chatimall.watch.recent';
const SAVED_KEY = 'chatimall.watch.saved';
const LIMIT = 40;

function read(key: string): WatchEntry[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as WatchEntry[];
    return Array.isArray(parsed)
      ? parsed.filter((e) => e && (e.platform === 'youtube' || e.platform === 'tiktok') && e.videoId)
      : [];
  } catch {
    return [];
  }
}

function write(key: string, list: WatchEntry[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(list.slice(0, LIMIT)));
  } catch {
    // Storage can be full or blocked (private mode) — watching still works without a history.
  }
}

const same = (a: { platform: string; videoId: string }, b: { platform: string; videoId: string }) =>
  a.platform === b.platform && a.videoId === b.videoId;

export const recentVideos = (): WatchEntry[] => read(RECENT_KEY);
export const savedVideos = (): WatchEntry[] => read(SAVED_KEY);

/** Record a video as just watched (most recent first, de-duplicated). */
export function rememberVideo(entry: Omit<WatchEntry, 'at'>): void {
  const list = [{ ...entry, at: Date.now() }, ...read(RECENT_KEY).filter((e) => !same(e, entry))];
  write(RECENT_KEY, list);
}

export const isSaved = (platform: string, videoId: string): boolean =>
  read(SAVED_KEY).some((e) => same(e, { platform, videoId }));

/** Add or remove a favourite; returns the new saved state. */
export function toggleSaved(entry: Omit<WatchEntry, 'at'>): boolean {
  const list = read(SAVED_KEY);
  const exists = list.some((e) => same(e, entry));
  const next = exists
    ? list.filter((e) => !same(e, entry))
    : [{ ...entry, at: Date.now() }, ...list];
  write(SAVED_KEY, next);
  return !exists;
}
