/**
 * Shared TikTok / YouTube playback used by both "Watch Together" (a synced room) and the
 * private "Watch" screen (solo). Everything here runs in the browser: no TikTok developer
 * verification is needed because both platforms' public embed players are used.
 */

export type WatchPlatform = 'youtube' | 'tiktok';

export interface ParsedWatch {
  platform: WatchPlatform;
  videoId: string;
}

/**
 * Turn a pasted link into a `{ platform, videoId }`. Mirrors the backend parser
 * (src/util.js) so a solo viewer never needs a server round-trip.
 */
export function parseWatchUrl(input: string): ParsedWatch | null {
  if (typeof input !== 'string') return null;
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\./, '').replace(/^m\./, '');

  if (host === 'tiktok.com' || host.endsWith('.tiktok.com')) {
    // https://www.tiktok.com/@user/video/7312345678901234567
    const m = url.pathname.match(/\/video\/(\d+)/);
    return m ? { platform: 'tiktok', videoId: m[1] } : null;
  }

  if (host === 'youtube.com' || host === 'youtu.be' || host === 'youtube-nocookie.com') {
    if (host === 'youtu.be') {
      const id = url.pathname.slice(1).split('/')[0];
      return id ? { platform: 'youtube', videoId: id } : null;
    }
    if (url.pathname === '/watch') {
      const id = url.searchParams.get('v');
      return id ? { platform: 'youtube', videoId: id } : null;
    }
    const short = url.pathname.match(/^\/(shorts|embed)\/([\w-]+)/);
    if (short) return { platform: 'youtube', videoId: short[2] };
    return null;
  }

  return null;
}

export interface PlayerController {
  play: () => void;
  pause: () => void;
  seek: (secs: number) => void;
  time: () => number;
  destroy: () => void;
}

interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (s: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  destroy: () => void;
}
interface YTApi {
  Player: new (
    el: HTMLElement,
    opts: {
      videoId: string;
      playerVars?: Record<string, number>;
      events?: { onReady?: () => void; onStateChange?: (e: { data: number }) => void };
    }
  ) => YTPlayer;
}
declare global {
  interface Window {
    YT?: YTApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytLoading: Promise<YTApi> | null = null;

export function loadYouTubeApi(): Promise<YTApi> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!ytLoading) {
    ytLoading = new Promise<YTApi>((resolve, reject) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prev?.();
        if (window.YT) resolve(window.YT);
      };
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.onerror = () => reject(new Error('Could not load YouTube'));
      document.head.appendChild(tag);
    });
  }
  return ytLoading;
}

export interface MountPlayerOptions {
  host: HTMLElement;
  platform: WatchPlatform;
  videoId: string;
  onReady?: (controller: PlayerController) => void;
  onError?: (message: string) => void;
  /**
   * Fired when the viewer presses play / pause or jumps the playhead.
   * Omit it for a private, unsynced player (solo watching).
   */
  onLocalChange?: (playing: boolean, positionSecs: number) => void;
}

/**
 * Mounts a TikTok or YouTube player into `host` behind one tiny controller.
 * Returns a cleanup function that tears the player (and its listeners) down.
 */
export function mountPlayer(options: MountPlayerOptions): () => void {
  const { host, platform, videoId, onReady, onError, onLocalChange } = options;
  host.innerHTML = '';
  let dead = false;
  let poll: ReturnType<typeof setInterval> | null = null;
  let detach: (() => void) | null = null;
  let controller: PlayerController | null = null;

  const ready = (c: PlayerController) => {
    if (dead) return;
    controller = c;
    onReady?.(c);
  };

  if (platform === 'youtube') {
    const mount = document.createElement('div');
    host.appendChild(mount);
    let lastTime = 0;
    loadYouTubeApi()
      .then((YT) => {
        if (dead) return;
        const player = new YT.Player(mount, {
          videoId,
          playerVars: { playsinline: 1, rel: 0, modestbranding: 1 },
          events: {
            onReady: () =>
              ready({
                play: () => player.playVideo(),
                pause: () => player.pauseVideo(),
                seek: (t) => player.seekTo(t, true),
                time: () => player.getCurrentTime(),
                destroy: () => player.destroy(),
              }),
            onStateChange: (e) => {
              // 1 = playing, 2 = paused
              if (e.data === 1) onLocalChange?.(true, player.getCurrentTime());
              else if (e.data === 2) onLocalChange?.(false, player.getCurrentTime());
            },
          },
        });
        // YouTube has no "seeked" event, so notice a sudden jump in the playhead instead.
        poll = setInterval(() => {
          const t = player.getCurrentTime?.();
          if (typeof t !== 'number') return;
          if (Math.abs(t - lastTime) > 2.5) onLocalChange?.(true, t);
          lastTime = t;
        }, 1000);
      })
      .catch(() => onError?.('Could not load the YouTube player.'));
    return () => {
      dead = true;
      if (poll) clearInterval(poll);
      controller?.destroy();
      controller = null;
    };
  }

  const iframe = document.createElement('iframe');
  iframe.src = `https://www.tiktok.com/player/v1/${videoId}?controls=1&progress_bar=1&play_button=1&fullscreen_button=1`;
  iframe.allow = 'fullscreen; autoplay';
  iframe.className = 'w-full h-full border-0';
  host.appendChild(iframe);

  let current = 0;
  const send = (type: string, value?: number) =>
    iframe.contentWindow?.postMessage(
      { 'x-tiktok-player': true, type, ...(value !== undefined ? { value } : {}) },
      '*'
    );
  const onMsg = (ev: MessageEvent) => {
    if (ev.source !== iframe.contentWindow) return;
    const d = ev.data as { 'x-tiktok-player'?: boolean; type?: string; value?: unknown } | null;
    if (!d || !d['x-tiktok-player']) return;
    if (d.type === 'onPlayerReady') {
      ready({
        play: () => send('play'),
        pause: () => send('pause'),
        seek: (t) => send('seekTo', t),
        time: () => current,
        destroy: () => {},
      });
    } else if (d.type === 'onCurrentTime') {
      const v = d.value as { currentTime?: number } | number;
      current = typeof v === 'number' ? v : v?.currentTime ?? current;
    } else if (d.type === 'onStateChange') {
      if (d.value === 1) onLocalChange?.(true, current);
      else if (d.value === 2) onLocalChange?.(false, current);
    }
  };
  window.addEventListener('message', onMsg);
  detach = () => window.removeEventListener('message', onMsg);

  return () => {
    dead = true;
    detach?.();
    controller?.destroy();
    controller = null;
  };
}
