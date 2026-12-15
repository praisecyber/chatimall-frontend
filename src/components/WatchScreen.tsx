import { useEffect, useRef, useState } from 'react';
import {
  Loader2,
  Play,
  Tv,
  X,
  Link2,
  Maximize2,
  Minimize2,
  Youtube,
  Music2,
  Lock,
} from 'lucide-react';
import { mountPlayer, parseWatchUrl, type ParsedWatch } from '@/lib/watchMedia';

/**
 * Watch — a private player. Paste a public TikTok or YouTube link and watch it alone:
 * no room, no invite, nothing shared. Playback happens entirely on this device.
 */
export default function WatchScreen() {
  const [current, setCurrent] = useState<ParsedWatch | null>(null);
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const hostRef = useRef<HTMLDivElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);

  const platform = current?.platform;
  const videoId = current?.videoId;

  // Mount the player whenever the chosen video changes.
  useEffect(() => {
    const host = hostRef.current;
    if (!host || !platform || !videoId) return;
    let dead = false;
    setReady(false);
    const cleanup = mountPlayer({
      host,
      platform,
      videoId,
      onReady: () => !dead && setReady(true),
      onError: (message) => !dead && setError(message),
    });
    return () => {
      dead = true;
      cleanup();
    };
  }, [platform, videoId]);

  // Keep our fullscreen button in step with the browser (e.g. Esc to exit).
  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const play = () => {
    const parsed = parseWatchUrl(url);
    if (!parsed) {
      setError("That doesn't look like a TikTok or YouTube link. Try copying it again.");
      return;
    }
    setError(null);
    setCurrent(parsed);
    setUrl('');
  };

  const toggleFullscreen = async () => {
    const el = shellRef.current;
    if (!el) return;
    // Orientation lock is not in every TS lib, and not permitted on every device.
    const orientation = screen.orientation as
      | (ScreenOrientation & { lock?: (o: string) => Promise<void>; unlock?: () => void })
      | undefined;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        orientation?.unlock?.();
      } else {
        await el.requestFullscreen();
        try {
          await orientation?.lock?.('landscape');
        } catch {
          // Orientation lock is not allowed on all devices — fullscreen still works.
        }
      }
    } catch {
      // Fullscreen is unavailable in this webview; the inline player still works.
    }
  };

  const close = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    setCurrent(null);
    setError(null);
  };

  return (
    <div className="flex flex-col h-full relative select-none bg-paper">
      {/* Header */}
      <div className="bg-paper px-4 pt-12 pb-3 flex-shrink-0 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-extrabold text-ink tracking-tight">Watch</h1>
          <p className="text-xs text-ink-mute">Your private screen — TikTok &amp; YouTube, just for you.</p>
        </div>
        <span className="mt-1 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-brand-50 text-brand-700 border border-brand-200 text-[10px] font-bold uppercase tracking-wide flex-shrink-0">
          <Lock className="w-3 h-3" /> Only you
        </span>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-8">
        {!current && (
          <>
            {/* Hero */}
            <section className="rounded-3xl border border-brand-200 bg-gradient-to-b from-brand-50 to-paper shadow-soft p-6 text-center">
              <div className="w-16 h-16 mx-auto rounded-3xl bg-gradient-to-br from-brand-500 to-brand-700 text-white flex items-center justify-center shadow-lift mb-4">
                <Tv className="w-8 h-8" />
              </div>
              <h2 className="text-lg font-black text-ink">Watch anything, on your own</h2>
              <p className="text-xs text-ink-mute mt-1.5 leading-relaxed max-w-sm mx-auto">
                Paste a public TikTok or YouTube link below and it plays right here. No group, no room,
                no one else joins — this screen is yours alone.
              </p>
            </section>

            {/* Link box */}
            <div className="mt-4 bg-paper border border-paper-line rounded-3xl p-4 shadow-xs">
              <label className="text-xs font-bold text-ink-soft flex items-center gap-1.5 mb-2">
                <Link2 className="w-3.5 h-3.5 text-brand-600" /> Paste a link
              </label>
              <div className="flex gap-2">
                <input
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && play()}
                  placeholder="https://www.tiktok.com/@user/video/...  or  youtu.be/..."
                  className="flex-1 min-w-0 px-3.5 py-3 rounded-2xl bg-paper-mist border border-transparent focus:bg-white focus:border-brand-600/30 text-sm text-ink outline-none transition-colors"
                />
                <button
                  onClick={play}
                  className="px-4 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white text-sm font-bold flex items-center gap-2 shadow-lift active:scale-95 transition-transform flex-shrink-0"
                >
                  <Play className="w-4 h-4 fill-white" /> Watch
                </button>
              </div>
              {error && <p className="text-xs text-rose-600 mt-2">{error}</p>}
            </div>

            {/* What works */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
              <div className="bg-paper border border-paper-line rounded-2xl p-3.5 flex items-start gap-3 shadow-xs">
                <span className="w-9 h-9 rounded-xl bg-paper-mist text-ink flex items-center justify-center flex-shrink-0">
                  <Music2 className="w-5 h-5" />
                </span>
                <div>
                  <div className="text-xs font-bold text-ink">TikTok</div>
                  <div className="text-[11px] text-ink-mute leading-snug">
                    Public videos play right in the app — no TikTok login needed.
                  </div>
                </div>
              </div>
              <div className="bg-paper border border-paper-line rounded-2xl p-3.5 flex items-start gap-3 shadow-xs">
                <span className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center flex-shrink-0">
                  <Youtube className="w-5 h-5" />
                </span>
                <div>
                  <div className="text-xs font-bold text-ink">YouTube</div>
                  <div className="text-[11px] text-ink-mute leading-snug">
                    Regular videos, Shorts and youtu.be links all work.
                  </div>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-ink-faint text-center mt-5 leading-relaxed">
              Only public videos can be embedded. Private, deleted or age-restricted videos
              will not play for anyone.
            </p>
          </>
        )}

        {current && (
          <>
            {/* Fullscreen-capable stage */}
            <div
              ref={shellRef}
              className={`bg-black overflow-hidden flex items-center justify-center ${
                fullscreen
                  ? 'fixed inset-0 z-[70] rounded-none'
                  : 'relative w-full mx-auto rounded-3xl shadow-lift max-h-[70vh] max-w-[420px] aspect-[9/16]'
              }`}
            >
              <div ref={hostRef} className="absolute inset-0 [&>iframe]:w-full [&>iframe]:h-full [&>div]:w-full [&>div]:h-full" />

              {!ready && (
                <div className="absolute inset-0 flex items-center justify-center text-white/70 pointer-events-none">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </div>
              )}

              <button
                onClick={() => void toggleFullscreen()}
                className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/55 text-white hover:bg-black/75 transition-colors"
                title={fullscreen ? 'Exit fullscreen' : 'Fullscreen / landscape'}
              >
                {fullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
              </button>
            </div>

            {/* Below the player (hidden while fullscreen) */}
            {!fullscreen && (
              <div className="mt-4 space-y-4">
                <div className="flex items-center justify-between gap-3 bg-paper border border-paper-line rounded-2xl px-4 py-3 shadow-xs">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-ink flex items-center gap-1.5">
                      {current.platform === 'tiktok' ? <Music2 className="w-4 h-4" /> : <Youtube className="w-4 h-4 text-rose-600" />}
                      {current.platform === 'tiktok' ? 'TikTok' : 'YouTube'}
                    </div>
                    <div className="text-[11px] text-ink-mute truncate">Playing on your private screen</div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => void toggleFullscreen()}
                      className="px-3 py-2 rounded-xl bg-paper-mist text-ink-soft hover:text-ink text-xs font-bold flex items-center gap-1.5 transition-colors"
                    >
                      <Maximize2 className="w-3.5 h-3.5" /> Fullscreen
                    </button>
                    <button
                      onClick={close}
                      className="p-2 rounded-xl bg-paper-mist text-ink-mute hover:text-rose-600 transition-colors"
                      title="Close"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="bg-paper border border-paper-line rounded-3xl p-4 shadow-xs">
                  <label className="text-xs font-bold text-ink-soft flex items-center gap-1.5 mb-2">
                    <Link2 className="w-3.5 h-3.5 text-brand-600" /> Play another
                  </label>
                  <div className="flex gap-2">
                    <input
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && play()}
                      placeholder="Paste a TikTok or YouTube link"
                      className="flex-1 min-w-0 px-3.5 py-3 rounded-2xl bg-paper-mist border border-transparent focus:bg-white focus:border-brand-600/30 text-sm text-ink outline-none transition-colors"
                    />
                    <button
                      onClick={play}
                      className="px-4 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white text-sm font-bold flex items-center gap-2 shadow-lift active:scale-95 transition-transform flex-shrink-0"
                    >
                      <Play className="w-4 h-4 fill-white" /> Watch
                    </button>
                  </div>
                  {error && <p className="text-xs text-rose-600 mt-2">{error}</p>}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
