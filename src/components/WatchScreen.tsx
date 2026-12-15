import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ExternalLink,
  History,
  Link2,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  Music2,
  Play,
  Search,
  X,
  Youtube,
} from 'lucide-react';
import { mountPlayer, parseWatchUrl, type WatchPlatform } from '@/lib/watchMedia';
import { searchYouTube, trendingYouTube, youtubeReady, type WatchVideo } from '@/lib/youtube';
import {
  recentVideos,
  rememberVideo,
  savedVideos,
  toggleSaved,
  type WatchEntry,
} from '@/lib/watchStore';
import { openInApp } from '@/lib/inAppBrowser';

/**
 * Watch — a private player that needs no group and no invite. You can browse YouTube
 * (search + trending), open the full TikTok / YouTube sites in an in-app browser, or
 * paste a link — and everything you play stays on this device, under "Only you".
 */

interface Playing {
  platform: WatchPlatform;
  videoId: string;
  title?: string;
  thumbnail?: string;
}

interface CardProps {
  thumbnail?: string;
  title: string;
  subtitle?: string;
  platform: WatchPlatform;
  saved: boolean;
  onPlay: () => void;
  onToggleSave: () => void;
}

function VideoCard({ thumbnail, title, subtitle, platform, saved, onPlay, onToggleSave }: CardProps) {
  return (
    <div className="relative group">
      <button
        onClick={onPlay}
        className="w-full text-left rounded-2xl overflow-hidden border border-paper-line bg-paper shadow-xs hover:shadow-soft transition-shadow"
      >
        <span className="relative block aspect-video bg-black">
          {thumbnail ? (
            <img src={thumbnail} alt="" loading="lazy" className="w-full h-full object-cover" />
          ) : (
            <span className="absolute inset-0 flex items-center justify-center text-white/70">
              <Music2 className="w-6 h-6" />
            </span>
          )}
          <span className={`absolute bottom-2 left-2 px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wide text-white ${
            platform === 'youtube' ? 'bg-rose-600' : 'bg-black/75'
          }`}>
            {platform === 'youtube' ? 'YouTube' : 'TikTok'}
          </span>
          <span className="absolute bottom-2 right-2 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center">
            <Play className="w-4 h-4 fill-white" />
          </span>
        </span>
        <span className="block p-2.5">
          <span className="block text-xs font-bold text-ink leading-snug line-clamp-2">{title}</span>
          {subtitle && <span className="block text-[11px] text-ink-mute truncate mt-0.5">{subtitle}</span>}
        </span>
      </button>

      <button
        onClick={onToggleSave}
        title={saved ? 'Remove from saved' : 'Save for later'}
        className={`absolute top-2 right-2 p-1.5 rounded-lg backdrop-blur transition-colors ${
          saved ? 'bg-brand-600 text-white' : 'bg-black/45 text-white hover:bg-black/70'
        }`}
      >
        {saved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
      </button>
    </div>
  );
}

export default function WatchScreen() {
  const [playing, setPlaying] = useState<Playing | null>(null);
  const [ready, setReady] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<WatchVideo[] | null>(null);
  const [trending, setTrending] = useState<WatchVideo[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const [url, setUrl] = useState('');
  const [showLink, setShowLink] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);

  const [recent, setRecent] = useState<WatchEntry[]>([]);
  const [saved, setSaved] = useState<WatchEntry[]>([]);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});

  const hostRef = useRef<HTMLDivElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);

  const platform = playing?.platform;
  const videoId = playing?.videoId;
  const canBrowse = youtubeReady();

  const refreshLists = useCallback(() => {
    setRecent(recentVideos());
    const list = savedVideos();
    setSaved(list);
    setSavedIds(Object.fromEntries(list.map((e) => [`${e.platform}:${e.videoId}`, true])));
  }, []);

  useEffect(() => {
    refreshLists();
  }, [refreshLists]);

  // Home feed from YouTube (only when a key is configured).
  useEffect(() => {
    if (!youtubeReady()) return;
    let dead = false;
    void trendingYouTube()
      .then((v) => !dead && setTrending(v))
      .catch(() => {});
    return () => {
      dead = true;
    };
  }, []);

  // Build the player whenever the chosen video changes.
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
      onError: (message) => !dead && setNote(message),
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

  const watch = useCallback(
    (v: Playing) => {
      setPlaying(v);
      rememberVideo({ platform: v.platform, videoId: v.videoId, title: v.title, thumbnail: v.thumbnail });
      refreshLists();
    },
    [refreshLists]
  );

  const save = (entry: { platform: WatchPlatform; videoId: string; title?: string; thumbnail?: string }) => {
    toggleSaved(entry);
    refreshLists();
  };

  const runSearch = async (e?: FormEvent) => {
    e?.preventDefault();
    const q = query.trim();
    if (!q) return;
    setBusy(true);
    setNote(null);
    try {
      setResults(await searchYouTube(q));
    } catch (err) {
      setResults([]);
      setNote(err instanceof Error ? err.message : 'Search failed.');
    } finally {
      setBusy(false);
    }
  };

  const playLink = () => {
    const parsed = parseWatchUrl(url);
    if (!parsed) {
      setLinkError("That doesn't look like a TikTok or YouTube link. Try copying it again.");
      return;
    }
    setLinkError(null);
    setUrl('');
    watch({ platform: parsed.platform, videoId: parsed.videoId });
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
    setPlaying(null);
  };

  const savedKey = playing ? `${playing.platform}:${playing.videoId}` : '';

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
        {playing ? (
          <>
            <button
              onClick={close}
              className="mb-3 inline-flex items-center gap-1 text-xs font-bold text-ink-soft hover:text-ink transition-colors"
            >
              <ChevronLeft className="w-4 h-4" /> Back to browse
            </button>

            {/* Fullscreen-capable stage */}
            <div
              ref={shellRef}
              className={`bg-black overflow-hidden flex items-center justify-center ${
                fullscreen
                  ? 'fixed inset-0 z-[70] rounded-none'
                  : playing.platform === 'youtube'
                    ? 'relative w-full mx-auto rounded-3xl shadow-lift max-h-[70vh] max-w-[720px] aspect-video'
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
                      {playing.platform === 'tiktok' ? (
                        <Music2 className="w-4 h-4" />
                      ) : (
                        <Youtube className="w-4 h-4 text-rose-600" />
                      )}
                      {playing.title || (playing.platform === 'tiktok' ? 'TikTok' : 'YouTube')}
                    </div>
                    <div className="text-[11px] text-ink-mute truncate">Playing on your private screen</div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() =>
                        playing &&
                        save({
                          platform: playing.platform,
                          videoId: playing.videoId,
                          title: playing.title,
                          thumbnail: playing.thumbnail,
                        })
                      }
                      className={`p-2 rounded-xl transition-colors ${
                        savedIds[savedKey] ? 'bg-brand-600 text-white' : 'bg-paper-mist text-ink-soft hover:text-ink'
                      }`}
                      title={savedIds[savedKey] ? 'Remove from saved' : 'Save for later'}
                    >
                      {savedIds[savedKey] ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                    </button>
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
              </div>
            )}
          </>
        ) : (
          <>
            {/* Open the full sites without a link */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => void openInApp('https://m.youtube.com')}
                className="flex items-center gap-3 rounded-2xl border border-paper-line bg-paper p-3.5 shadow-xs hover:shadow-soft transition-shadow text-left"
              >
                <span className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center flex-shrink-0">
                  <Youtube className="w-5 h-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-ink flex items-center gap-1">
                    Open YouTube <ExternalLink className="w-3 h-3 text-ink-faint" />
                  </span>
                  <span className="block text-[11px] text-ink-mute">Browse the full app</span>
                </span>
              </button>
              <button
                onClick={() => void openInApp('https://www.tiktok.com/foryou')}
                className="flex items-center gap-3 rounded-2xl border border-paper-line bg-paper p-3.5 shadow-xs hover:shadow-soft transition-shadow text-left"
              >
                <span className="w-9 h-9 rounded-xl bg-paper-mist text-ink flex items-center justify-center flex-shrink-0">
                  <Music2 className="w-5 h-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-ink flex items-center gap-1">
                    Open TikTok <ExternalLink className="w-3 h-3 text-ink-faint" />
                  </span>
                  <span className="block text-[11px] text-ink-mute">Browse your feed</span>
                </span>
              </button>
            </div>

            {/* YouTube search */}
            <form onSubmit={runSearch} className="mt-4 flex gap-2">
              <div className="flex-1 min-w-0 flex items-center gap-2 px-3.5 rounded-2xl bg-paper-mist border border-transparent focus-within:bg-white focus-within:border-brand-600/30 transition-colors">
                <Search className="w-4 h-4 text-ink-mute flex-shrink-0" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search YouTube — no link needed"
                  className="flex-1 min-w-0 py-3 bg-transparent text-sm text-ink outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={busy || !query.trim()}
                className="px-4 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white text-sm font-bold flex items-center gap-2 shadow-lift active:scale-95 transition-transform flex-shrink-0 disabled:opacity-50 disabled:active:scale-100"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              </button>
            </form>

            {note && <p className="text-xs text-rose-600 mt-2">{note}</p>}

            {!canBrowse && (
              <p className="text-[11px] text-ink-faint mt-2 leading-relaxed">
                YouTube browsing is not switched on yet — you can still paste a link below, or open the
                full apps above.
              </p>
            )}

            {/* Results / trending */}
            {results && (
              <section className="mt-5">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-sm font-black text-ink">Results</h2>
                  <button onClick={() => setResults(null)} className="text-[11px] font-bold text-brand-600">
                    Clear
                  </button>
                </div>
                {results.length === 0 && !busy ? (
                  <p className="text-xs text-ink-mute">Nothing found. Try different words.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {results.map((v) => (
                      <VideoCard
                        key={v.videoId}
                        thumbnail={v.thumbnail}
                        title={v.title}
                        subtitle={v.channel}
                        platform="youtube"
                        saved={Boolean(savedIds[`youtube:${v.videoId}`])}
                        onPlay={() => watch({ platform: 'youtube', videoId: v.videoId, title: v.title, thumbnail: v.thumbnail })}
                        onToggleSave={() =>
                          save({ platform: 'youtube', videoId: v.videoId, title: v.title, thumbnail: v.thumbnail })
                        }
                      />
                    ))}
                  </div>
                )}
              </section>
            )}

            {!results && canBrowse && (
              <section className="mt-5">
                <h2 className="text-sm font-black text-ink mb-2">Trending on YouTube</h2>
                {trending === null ? (
                  <div className="py-10 flex justify-center text-ink-faint">
                    <Loader2 className="w-5 h-5 animate-spin" />
                  </div>
                ) : trending.length === 0 ? (
                  <p className="text-xs text-ink-mute">Nothing to show right now.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {trending.map((v) => (
                      <VideoCard
                        key={v.videoId}
                        thumbnail={v.thumbnail}
                        title={v.title}
                        subtitle={v.channel}
                        platform="youtube"
                        saved={Boolean(savedIds[`youtube:${v.videoId}`])}
                        onPlay={() => watch({ platform: 'youtube', videoId: v.videoId, title: v.title, thumbnail: v.thumbnail })}
                        onToggleSave={() =>
                          save({ platform: 'youtube', videoId: v.videoId, title: v.title, thumbnail: v.thumbnail })
                        }
                      />
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Saved */}
            {saved.length > 0 && (
              <section className="mt-6">
                <h2 className="text-sm font-black text-ink mb-2 flex items-center gap-1.5">
                  <BookmarkCheck className="w-4 h-4 text-brand-600" /> Saved
                </h2>
                <div className="space-y-2">
                  {saved.map((e) => (
                    <div key={`${e.platform}:${e.videoId}`} className="relative">
                      <button
                        onClick={() => watch({ platform: e.platform, videoId: e.videoId, title: e.title, thumbnail: e.thumbnail })}
                        className="w-full flex items-center gap-3 rounded-2xl border border-paper-line bg-paper p-2.5 pr-12 shadow-xs hover:shadow-soft transition-shadow text-left"
                      >
                        <span className="w-16 h-10 rounded-lg bg-black overflow-hidden flex-shrink-0">
                          {e.thumbnail ? (
                            <img src={e.thumbnail} alt="" loading="lazy" className="w-full h-full object-cover" />
                          ) : (
                            <span className="w-full h-full flex items-center justify-center text-white/70">
                              <Music2 className="w-4 h-4" />
                            </span>
                          )}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs font-bold text-ink truncate">
                            {e.title || (e.platform === 'tiktok' ? 'TikTok video' : 'YouTube video')}
                          </span>
                          <span className="block text-[11px] text-ink-mute">{e.platform === 'youtube' ? 'YouTube' : 'TikTok'}</span>
                        </span>
                      </button>
                      <button
                        onClick={() => save({ platform: e.platform, videoId: e.videoId, title: e.title, thumbnail: e.thumbnail })}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-paper-mist text-ink-mute hover:text-rose-600 transition-colors"
                        title="Remove"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Recent */}
            {recent.length > 0 && (
              <section className="mt-6">
                <h2 className="text-sm font-black text-ink mb-2 flex items-center gap-1.5">
                  <History className="w-4 h-4 text-brand-600" /> Recent
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  {recent.slice(0, 8).map((e) => (
                    <VideoCard
                      key={`${e.platform}:${e.videoId}`}
                      thumbnail={e.thumbnail}
                      title={e.title || (e.platform === 'tiktok' ? 'TikTok video' : 'YouTube video')}
                      subtitle={e.platform === 'youtube' ? 'YouTube' : 'TikTok'}
                      platform={e.platform}
                      saved={Boolean(savedIds[`${e.platform}:${e.videoId}`])}
                      onPlay={() => watch({ platform: e.platform, videoId: e.videoId, title: e.title, thumbnail: e.thumbnail })}
                      onToggleSave={() => save({ platform: e.platform, videoId: e.videoId, title: e.title, thumbnail: e.thumbnail })}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Paste a link (optional) */}
            <section className="mt-6">
              <button
                onClick={() => setShowLink((s) => !s)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-ink-soft hover:text-ink transition-colors"
              >
                <Link2 className="w-3.5 h-3.5 text-brand-600" />
                {showLink ? 'Hide link box' : 'Have a link? Paste it'}
              </button>

              {showLink && (
                <div className="mt-3 bg-paper border border-paper-line rounded-3xl p-4 shadow-xs">
                  <div className="flex gap-2">
                    <input
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && playLink()}
                      placeholder="https://www.tiktok.com/@user/video/...  or  youtu.be/..."
                      className="flex-1 min-w-0 px-3.5 py-3 rounded-2xl bg-paper-mist border border-transparent focus:bg-white focus:border-brand-600/30 text-sm text-ink outline-none transition-colors"
                    />
                    <button
                      onClick={playLink}
                      className="px-4 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white text-sm font-bold flex items-center gap-2 shadow-lift active:scale-95 transition-transform flex-shrink-0"
                    >
                      <Play className="w-4 h-4 fill-white" /> Watch
                    </button>
                  </div>
                  {linkError && <p className="text-xs text-rose-600 mt-2">{linkError}</p>}
                </div>
              )}
            </section>

            <p className="text-[11px] text-ink-faint text-center mt-6 leading-relaxed">
              Only public videos can play. Private, deleted or age-restricted videos
              will not play for anyone.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
