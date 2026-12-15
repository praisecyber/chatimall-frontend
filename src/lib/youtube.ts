/**
 * YouTube browsing for the private Watch tab (search + trending), so people can watch
 * without pasting a link.
 *
 * It uses the public YouTube Data API v3 with the Google API key the project already
 * ships for Firebase — no OAuth, no server, and identical behaviour on web, Android and
 * desktop. For it to answer, "YouTube Data API v3" must be enabled on the Google Cloud
 * project (chatimall-2623c); otherwise Google returns PERMISSION_DENIED.
 */
import { firebaseConfig } from './firebase';

export interface WatchVideo {
  platform: 'youtube';
  videoId: string;
  title: string;
  channel: string;
  thumbnail: string;
}

const API = 'https://www.googleapis.com/youtube/v3';
const MAX_RESULTS = 24;

function apiKey(): string {
  const override = (import.meta.env.VITE_YOUTUBE_API_KEY as string | undefined)?.trim();
  return override || firebaseConfig.apiKey;
}

/** True when a key is available (browsing can be offered at all). */
export function youtubeReady(): boolean {
  return apiKey().length > 0;
}

interface Snippet {
  title?: string;
  channelTitle?: string;
  thumbnails?: Record<string, { url?: string }>;
}

interface ListResponse {
  items?: Array<{ id?: string | { videoId?: string }; snippet?: Snippet }>;
  error?: { message?: string };
}

function pickThumbnail(sn: Snippet): string {
  return (
    sn.thumbnails?.medium?.url ||
    sn.thumbnails?.high?.url ||
    sn.thumbnails?.default?.url ||
    ''
  );
}

async function request(path: string, params: Record<string, string>): Promise<WatchVideo[]> {
  const key = apiKey();
  if (!key) throw new Error('Watching is not set up yet.');
  const qs = new URLSearchParams({ ...params, key, maxResults: String(MAX_RESULTS) });
  const res = await fetch(`${API}/${path}?${qs.toString()}`);
  const body = (await res.json().catch(() => null)) as ListResponse | null;
  if (!res.ok) {
    throw new Error(body?.error?.message || `YouTube request failed (${res.status}).`);
  }
  return (body?.items ?? [])
    .map((item) => {
      const videoId = typeof item.id === 'string' ? item.id : item.id?.videoId;
      const sn = item.snippet;
      if (!videoId || !sn) return null;
      return {
        platform: 'youtube' as const,
        videoId,
        title: sn.title?.trim() || 'Untitled video',
        channel: sn.channelTitle?.trim() || '',
        thumbnail: pickThumbnail(sn),
      };
    })
    .filter((v): v is WatchVideo => v !== null);
}

/** Keyword search — no link required. */
export function searchYouTube(query: string): Promise<WatchVideo[]> {
  return request('search', { part: 'snippet', type: 'video', q: query, safeSearch: 'moderate' });
}

/** What's popular right now, shown as the default home feed. */
export function trendingYouTube(regionCode = 'US'): Promise<WatchVideo[]> {
  return request('videos', { part: 'snippet', chart: 'mostPopular', regionCode });
}
