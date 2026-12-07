import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Image as ImageIcon,
  Video,
  CalendarClock,
  Send,
  AlertTriangle,
  RefreshCw,
  Trash2,
  ChevronDown,
  Save,
  Loader2,
  Pencil,
  Zap,
} from 'lucide-react';
import type {
  SocialPlatformId,
  SocialPlatformTarget,
  SocialPost,
  SocialPostStatus,
  SocialMediaType,
  SocialVideoFormat,
} from '@/types';
import { formatChatTime } from '@/lib/format';

/* ------------------------------------------------------------------ */
/* Platform catalogue (UI prototype: brand glyphs drawn inline)        */
/* ------------------------------------------------------------------ */

interface PlatformDef {
  id: SocialPlatformId;
  name: string;
  color: string;
}

const PLATFORMS: PlatformDef[] = [
  { id: 'x', name: 'X (Twitter)', color: '#0B0B0B' },
  { id: 'facebook', name: 'Facebook', color: '#1877F2' },
  { id: 'instagram', name: 'Instagram', color: '#E1306C' },
  { id: 'tiktok', name: 'TikTok', color: '#0B0B0B' },
  { id: 'linkedin', name: 'LinkedIn', color: '#0A66C2' },
  { id: 'youtube', name: 'YouTube', color: '#FF0000' },
  { id: 'whatsapp', name: 'WhatsApp', color: '#25D366' },
];

const PLATFORM_BY_ID = Object.fromEntries(PLATFORMS.map((p) => [p.id, p])) as Record<SocialPlatformId, PlatformDef>;

const GLYPHS: Record<SocialPlatformId, ReactNode> = {
  x: <path d="M5 5l14 14M19 5L5 19" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" />,
  facebook: (
    <path
      d="M13.6 21v-7.1h2.4l.4-2.9h-2.8V9.1c0-.84.33-1.5 1.66-1.5H16.6V4.9c-.35-.05-1.3-.14-2.36-.14-2.33 0-3.94 1.42-3.94 4.03v2.21H8v2.9h2.3V21z"
      fill="#fff"
    />
  ),
  instagram: (
    <g fill="none" stroke="#fff" strokeWidth="2">
      <rect x="3.6" y="3.6" width="16.8" height="16.8" rx="5" />
      <circle cx="12" cy="12" r="3.7" />
      <circle cx="17.1" cy="6.9" r="1.1" fill="#fff" stroke="none" />
    </g>
  ),
  tiktok: (
    <g fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="17.8" r="3" fill="#fff" stroke="none" />
      <path d="M12 17.8V4.2l7.5 2.4v3.1L15 7.8v10z" />
    </g>
  ),
  linkedin: (
    <g>
      <rect x="3.4" y="3.4" width="17.2" height="17.2" rx="3" fill="#fff" />
      <g fill="#0A66C2">
        <circle cx="8.4" cy="8.5" r="1.7" />
        <rect x="6.9" y="10.8" width="2.9" height="7.2" rx="0.6" />
        <path d="M11.4 10.8h2.7v1c.5-.75 1.6-1.25 2.9-1.25 2.1 0 3.2 1.35 3.2 3.75v3.7h-2.9v-3.35c0-1.05-.5-1.6-1.4-1.6-.95 0-1.5.6-1.5 1.6v3.35h-3z" />
      </g>
    </g>
  ),
  youtube: <path d="M9.7 8.3l6.3 3.7-6.3 3.7z" fill="#fff" />,
  whatsapp: (
    <g fill="none" stroke="#fff" strokeWidth="1.9" strokeLinejoin="round">
      <path d="M20.6 11.6a8.6 8.6 0 0 1-12.7 7.6L4 20.6l1.4-4A8.6 8.6 0 1 1 20.6 11.6Z" />
      <path
        d="M9.1 9c.4 2.1 2.3 4 4.4 4.4l1-1.1 1.6.9v1.4c0 .5-.4.9-.9.9-4.1-.2-7.1-3.2-7.3-7.3 0-.5.4-.9.9-.9h1.4l.9 1.6z"
        fill="#fff"
        stroke="none"
      />
    </g>
  ),
};

const DOT: Record<SocialPostStatus, string> = {
  draft: 'bg-ink-faint',
  scheduled: 'bg-amber-500',
  publishing: 'bg-sky-500',
  published: 'bg-brand-500',
  partial: 'bg-amber-500',
  failed: 'bg-rose-500',
};

function PlatformIcon({ id, size = 28, statusDot }: { id: SocialPlatformId; size?: number; statusDot?: SocialPostStatus }) {
  return (
    <span className="relative inline-flex flex-shrink-0">
      <span
        className="inline-flex items-center justify-center rounded-lg"
        style={{ width: size, height: size, backgroundColor: PLATFORM_BY_ID[id].color }}
      >
        <svg viewBox="0 0 24 24" style={{ width: size * 0.58, height: size * 0.58 }} aria-hidden="true">
          {GLYPHS[id]}
        </svg>
      </span>
      {statusDot && (
        <span
          className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-paper ${DOT[statusDot]}`}
          title={statusDot}
        />
      )}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Status + formats                                                    */
/* ------------------------------------------------------------------ */

const STATUS_META: Record<SocialPostStatus, { label: string; className: string }> = {
  draft: { label: 'Draft', className: 'bg-paper-mist text-ink-mute border-paper-line' },
  scheduled: { label: 'Scheduled', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  publishing: { label: 'Publishing', className: 'bg-sky-50 text-sky-700 border-sky-200' },
  published: { label: 'Published', className: 'bg-brand-50 text-brand-700 border-brand-200' },
  partial: { label: 'Partial', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  failed: { label: 'Failed', className: 'bg-rose-50 text-rose-600 border-rose-200' },
};

const STATUS_TEXT: Record<SocialPostStatus, string> = {
  draft: 'text-ink-mute',
  scheduled: 'text-amber-700',
  publishing: 'text-sky-700',
  published: 'text-brand-700',
  partial: 'text-amber-700',
  failed: 'text-rose-600',
};

const VIDEO_FORMATS: { id: SocialVideoFormat; hint: string }[] = [
  { id: '9:16', hint: 'Vertical — TikTok, Shorts, Reels' },
  { id: '16:9', hint: 'Landscape — YouTube, Facebook' },
  { id: '1:1', hint: 'Square — feed posts' },
  { id: '4:5', hint: 'Portrait — Instagram feed' },
];

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

type TargetDraft = { enabled: boolean; caption: string };
type TargetDrafts = Record<SocialPlatformId, TargetDraft>;

const freshTargets = (): TargetDrafts =>
  PLATFORMS.reduce((acc, p) => {
    acc[p.id] = { enabled: true, caption: '' };
    return acc;
  }, {} as TargetDrafts);

/** Roll a post's per-platform results up into a single headline status. */
function deriveStatus(targets: SocialPlatformTarget[]): SocialPostStatus {
  if (targets.length === 0) return 'draft';
  if (targets.some((t) => t.status === 'scheduled')) return 'scheduled';
  if (targets.some((t) => t.status === 'publishing')) return 'publishing';
  const published = targets.filter((t) => t.status === 'published').length;
  const failed = targets.filter((t) => t.status === 'failed').length;
  if (published === targets.length) return 'published';
  if (failed === targets.length) return 'failed';
  if (published > 0 && failed > 0) return 'partial';
  return 'draft';
}

const toLocalInputValue = (d: Date) => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const STORAGE_KEY = 'chatimall.social.posts.v1';

/** Seed data so the list already looks alive on first open. */
function mockPosts(): SocialPost[] {
  const base = Date.now();
  const iso = (ms: number) => new Date(base + ms).toISOString();
  const targets = (ids: SocialPlatformId[], status: SocialPostStatus): SocialPlatformTarget[] =>
    ids.map((id) => ({ platformId: id, enabled: true, caption: '', status }));
  return [
    {
      id: 'seed-scheduled',
      text: 'Launching our new market drop this Friday at 6pm. Full catalogue coming to the app.',
      mediaType: 'video',
      mediaName: 'launch-teaser.mp4',
      mediaUrl: null,
      videoFormat: '9:16',
      autoRetry: true,
      scheduledAt: iso(90 * 60 * 1000),
      status: 'scheduled',
      createdAt: iso(-12 * 60 * 1000),
      targets: targets(['x', 'instagram', 'tiktok', 'youtube'], 'scheduled'),
    },
    {
      id: 'seed-partial',
      text: 'Weekend special: fresh produce delivered across the city. Order now in the app.',
      mediaType: 'image',
      mediaName: 'weekend-menu.jpg',
      mediaUrl: null,
      videoFormat: '1:1',
      autoRetry: false,
      scheduledAt: null,
      status: 'partial',
      createdAt: iso(-3 * 60 * 60 * 1000),
      targets: [
        { platformId: 'x', enabled: true, caption: '', status: 'published' },
        { platformId: 'facebook', enabled: true, caption: '', status: 'failed', error: 'Request timed out.' },
        { platformId: 'instagram', enabled: true, caption: '', status: 'published' },
        { platformId: 'linkedin', enabled: true, caption: '', status: 'published' },
      ],
    },
    {
      id: 'seed-published',
      text: 'Thank you for 10k downloads. Your feedback shapes every update we ship.',
      mediaType: 'text',
      mediaName: null,
      mediaUrl: null,
      videoFormat: '16:9',
      autoRetry: true,
      scheduledAt: null,
      status: 'published',
      createdAt: iso(-26 * 60 * 60 * 1000),
      targets: targets(['x', 'facebook', 'instagram', 'tiktok', 'linkedin', 'youtube', 'whatsapp'], 'published'),
    },
  ];
}

/* ------------------------------------------------------------------ */
/* Small UI atoms                                                      */
/* ------------------------------------------------------------------ */

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${on ? 'bg-brand-600' : 'bg-paper-line2'}`}
    >
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-5' : ''}`} />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */

export default function SocialScreen() {
  const [tab, setTab] = useState<'compose' | 'posts'>('compose');
  const [posts, setPosts] = useState<SocialPost[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw) as SocialPost[];
    } catch {
      /* ignore corrupted cache */
    }
    return mockPosts();
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(posts));
    } catch {
      /* storage full / unavailable — prototype keeps working in memory */
    }
  }, [posts]);

  // Composer state
  const [text, setText] = useState('');
  const [mediaType, setMediaType] = useState<SocialMediaType>('text');
  const [mediaName, setMediaName] = useState<string | null>(null);
  const [videoFormat, setVideoFormat] = useState<SocialVideoFormat>('9:16');
  const [autoRetry, setAutoRetry] = useState(true);
  const [targets, setTargets] = useState<TargetDrafts>(freshTargets);
  const [openOverride, setOpenOverride] = useState<SocialPlatformId | null>(null);
  const [timing, setTiming] = useState<'now' | 'later'>('now');
  const [scheduledAt, setScheduledAt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const flash = (m: string) => {
    setToast(m);
    window.setTimeout(() => setToast(null), 2500);
  };

  const enabled = PLATFORMS.filter((p) => targets[p.id].enabled);
  const scheduledPosts = posts.filter((p) => p.status === 'scheduled');
  const historyPosts = posts.filter((p) => p.status !== 'scheduled');

  const setTarget = (id: SocialPlatformId, patch: Partial<TargetDraft>) =>
    setTargets((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));

  const setAll = (on: boolean) =>
    setTargets((prev) => {
      const next = { ...prev };
      PLATFORMS.forEach((p) => {
        next[p.id] = { ...next[p.id], enabled: on };
      });
      return next;
    });

  const resetComposer = () => {
    setText('');
    setMediaType('text');
    setMediaName(null);
    setVideoFormat('9:16');
    setAutoRetry(true);
    setTargets(freshTargets());
    setOpenOverride(null);
    setTiming('now');
    setScheduledAt('');
    setError(null);
  };

  const pickMedia = (type: 'image' | 'video') => (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) {
      setMediaName(f.name);
      setMediaType(type);
    }
    e.target.value = '';
  };

  const validate = (): string | null => {
    if (!text.trim() && !mediaName) return 'Write a message or attach a photo/video.';
    if (enabled.length === 0) return 'Turn on at least one platform.';
    if (timing === 'later') {
      if (!scheduledAt) return 'Pick a date and time to schedule.';
      if (new Date(scheduledAt).getTime() <= Date.now()) return 'Scheduled time must be in the future.';
    }
    return null;
  };

  const publish = (kind: 'now' | 'later' | 'draft') => {
    if (kind === 'draft') {
      if (!text.trim() && !mediaName && enabled.length === 0) {
        setError('Nothing to save yet.');
        return;
      }
    } else {
      const problem = validate();
      if (problem) {
        setError(problem);
        return;
      }
    }

    setError(null);
    setBusy(true);
    window.setTimeout(() => {
      const status: SocialPostStatus = kind === 'draft' ? 'draft' : kind === 'later' ? 'scheduled' : 'published';
      const post: SocialPost = {
        id: `post-${Date.now()}`,
        text: text.trim(),
        mediaType,
        mediaName,
        mediaUrl: null,
        videoFormat,
        autoRetry,
        scheduledAt: kind === 'later' ? new Date(scheduledAt).toISOString() : null,
        status,
        createdAt: new Date().toISOString(),
        targets: enabled.map((p) => ({
          platformId: p.id,
          enabled: true,
          caption: targets[p.id].caption.trim(),
          status,
        })),
      };
      setPosts((prev) => [post, ...prev]);
      resetComposer();
      setBusy(false);
      setTab('posts');
      flash(kind === 'draft' ? 'Draft saved.' : kind === 'later' ? 'Post scheduled.' : 'Posted to all selected platforms.');
    }, 600);
  };

  const retryTarget = (postId: string, platformId: SocialPlatformId) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const next = p.targets.map((t) =>
          t.platformId === platformId ? { ...t, status: 'published' as SocialPostStatus, error: null } : t
        );
        return { ...p, targets: next, status: deriveStatus(next) };
      })
    );
    flash(`Retried ${PLATFORM_BY_ID[platformId].name}.`);
  };

  const retryFailed = (postId: string) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const next = p.targets.map((t) =>
          t.status === 'failed' ? { ...t, status: 'published' as SocialPostStatus, error: null } : t
        );
        return { ...p, targets: next, status: deriveStatus(next) };
      })
    );
    flash('Retried failed platforms.');
  };

  const publishNow = (postId: string) => {
    setPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const next = p.targets.map((t) => ({ ...t, status: 'published' as SocialPostStatus, error: null }));
        return { ...p, targets: next, status: 'published', scheduledAt: null };
      })
    );
    flash('Post published now.');
  };

  const removePost = (postId: string) => setPosts((prev) => prev.filter((p) => p.id !== postId));

  return (
    <div className="flex flex-col h-full relative select-none bg-paper">
      {toast && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold shadow-xl">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="bg-paper px-4 pt-12 pb-3 flex-shrink-0 space-y-3">
        <div>
          <h1 className="text-[26px] font-extrabold text-ink tracking-tight">Social</h1>
          <p className="text-xs text-ink-mute">One post, every platform — now or on a schedule.</p>
        </div>
        <div className="flex items-center gap-1 bg-paper-mist p-1 rounded-2xl">
          <button
            onClick={() => setTab('compose')}
            className={`flex-1 py-2 rounded-xl text-sm font-bold transition-colors ${
              tab === 'compose' ? 'bg-brand-600 text-white shadow-sm' : 'text-ink-mute hover:text-ink'
            }`}
          >
            Compose
          </button>
          <button
            onClick={() => setTab('posts')}
            className={`flex-1 py-2 rounded-xl text-sm font-bold transition-colors ${
              tab === 'posts' ? 'bg-brand-600 text-white shadow-sm' : 'text-ink-mute hover:text-ink'
            }`}
          >
            Posts{scheduledPosts.length > 0 ? ` (${scheduledPosts.length})` : ''}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-8">
        {tab === 'compose' ? (
          <>
            {/* Message */}
            <section className="rounded-2xl border border-paper-line bg-paper shadow-soft p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-ink">Message</h2>
                <span className={`text-[11px] font-semibold ${text.length > 280 ? 'text-amber-600' : 'text-ink-faint'}`}>
                  {text.length}/280
                </span>
              </div>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={4}
                placeholder="Write one message to share everywhere..."
                className="w-full p-3 rounded-2xl bg-paper-mist border border-transparent focus:bg-white focus:border-brand-600/30 text-ink text-sm outline-none resize-none transition-colors"
              />
              {mediaName && (
                <div className="flex items-center justify-between text-xs text-brand-700 bg-brand-50 rounded-xl px-3 py-2">
                  <span className="truncate">
                    {mediaType === 'video' ? 'Video' : 'Photo'}: {mediaName}
                  </span>
                  <button
                    onClick={() => {
                      setMediaName(null);
                      setMediaType('text');
                    }}
                    className="text-ink-mute hover:text-ink ml-2 flex-shrink-0"
                  >
                    Remove
                  </button>
                </div>
              )}
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-paper-mist hover:bg-brand-50 text-xs text-ink font-semibold cursor-pointer">
                  <ImageIcon className="w-4 h-4 text-brand-600" /> Photo
                  <input type="file" accept="image/*" hidden onChange={pickMedia('image')} />
                </label>
                <label className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-paper-mist hover:bg-brand-50 text-xs text-ink font-semibold cursor-pointer">
                  <Video className="w-4 h-4 text-brand-600" /> Video
                  <input type="file" accept="video/*" hidden onChange={pickMedia('video')} />
                </label>
              </div>

              {mediaType === 'video' && (
                <div className="space-y-2 pt-1">
                  <div className="text-xs font-semibold text-ink-mute">Video format</div>
                  <div className="grid grid-cols-2 gap-2">
                    {VIDEO_FORMATS.map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setVideoFormat(f.id)}
                        className={`text-left px-3 py-2 rounded-xl border transition-colors ${
                          videoFormat === f.id ? 'border-brand-600 bg-brand-50' : 'border-paper-line bg-paper-mist hover:bg-brand-50/60'
                        }`}
                      >
                        <div className="text-sm font-bold text-ink">{f.id}</div>
                        <div className="text-[10px] text-ink-mute leading-tight">{f.hint}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Platforms */}
            <section className="mt-3 rounded-2xl border border-paper-line bg-paper shadow-soft p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-ink">Platforms</h2>
                <div className="flex items-center gap-2 text-[11px] font-semibold">
                  <span className="text-ink-faint">
                    {enabled.length} of {PLATFORMS.length} on
                  </span>
                  <button onClick={() => setAll(true)} className="text-brand-700 hover:underline">
                    All
                  </button>
                  <button onClick={() => setAll(false)} className="text-ink-mute hover:underline">
                    None
                  </button>
                </div>
              </div>
              <div className="divide-y divide-paper-line">
                {PLATFORMS.map((p) => {
                  const t = targets[p.id];
                  return (
                    <div key={p.id} className="py-2.5">
                      <div className="flex items-center gap-3">
                        <PlatformIcon id={p.id} />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold text-ink truncate">{p.name}</div>
                          {t.caption.trim() && <div className="text-[11px] text-brand-700 truncate">Custom caption</div>}
                        </div>
                        <button
                          onClick={() => setOpenOverride(openOverride === p.id ? null : p.id)}
                          className={`p-1.5 rounded-lg transition-colors ${
                            openOverride === p.id ? 'bg-brand-50 text-brand-700' : 'text-ink-faint hover:text-ink'
                          }`}
                          title="Custom caption"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <Toggle on={t.enabled} onChange={(v) => setTarget(p.id, { enabled: v })} label={p.name} />
                      </div>
                      {openOverride === p.id && (
                        <textarea
                          value={t.caption}
                          onChange={(e) => setTarget(p.id, { caption: e.target.value })}
                          rows={2}
                          placeholder="Optional caption just for this platform..."
                          className="mt-2 w-full p-2.5 rounded-xl bg-paper-mist border border-transparent focus:bg-white focus:border-brand-600/30 text-ink text-xs outline-none resize-none transition-colors"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Timing */}
            <section className="mt-3 rounded-2xl border border-paper-line bg-paper shadow-soft p-3.5 space-y-3">
              <h2 className="text-sm font-bold text-ink">Timing</h2>
              <div className="flex items-center gap-1 bg-paper-mist p-1 rounded-2xl">
                <button
                  onClick={() => setTiming('now')}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                    timing === 'now' ? 'bg-brand-600 text-white shadow-sm' : 'text-ink-mute hover:text-ink'
                  }`}
                >
                  <Send className="w-3.5 h-3.5" /> Post now
                </button>
                <button
                  onClick={() => {
                    setTiming('later');
                    if (!scheduledAt) setScheduledAt(toLocalInputValue(new Date(Date.now() + 3600_000)));
                  }}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                    timing === 'later' ? 'bg-brand-600 text-white shadow-sm' : 'text-ink-mute hover:text-ink'
                  }`}
                >
                  <CalendarClock className="w-3.5 h-3.5" /> Schedule
                </button>
              </div>
              {timing === 'later' && (
                <input
                  type="datetime-local"
                  value={scheduledAt}
                  min={toLocalInputValue(new Date())}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="w-full p-3 rounded-2xl bg-paper-mist border border-transparent focus:bg-white focus:border-brand-600/30 text-ink text-sm outline-none transition-colors"
                />
              )}
              <div className="flex items-center gap-3 pt-1">
                <Toggle on={autoRetry} onChange={setAutoRetry} label="Auto-retry failed platforms" />
                <div className="flex-1">
                  <div className="text-xs font-semibold text-ink">Auto-retry failed platforms</div>
                  <div className="text-[10px] text-ink-mute">Retry automatically if a platform rejects the post.</div>
                </div>
              </div>
            </section>

            {error && <p className="mt-3 text-xs text-rose-600 px-1">{error}</p>}

            {/* Actions */}
            <div className="mt-3 flex items-center gap-2">
              <button
                onClick={() => publish('draft')}
                disabled={busy}
                className="flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-paper-mist hover:bg-brand-50 text-ink font-bold text-xs border border-paper-line disabled:opacity-50"
              >
                <Save className="w-4 h-4" /> Save draft
              </button>
              <button
                onClick={() => publish(timing === 'later' ? 'later' : 'now')}
                disabled={busy}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-gradient-to-r from-brand-500 to-brand-700 text-white font-bold text-sm shadow-lift disabled:opacity-50"
              >
                {busy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : timing === 'later' ? (
                  <CalendarClock className="w-4 h-4" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                {timing === 'later' ? 'Schedule post' : 'Post now'}
              </button>
            </div>
          </>
        ) : (
          <>
            {posts.length === 0 && (
              <p className="text-center text-xs text-ink-faint px-8 py-10">
                Nothing here yet. Compose a post to reach every platform at once.
              </p>
            )}

            {scheduledPosts.length > 0 && (
              <>
                <div className="px-1 pt-4 pb-2 text-xs text-ink-faint font-semibold uppercase tracking-wide">Scheduled</div>
                {scheduledPosts.map((p) => (
                  <PostCard
                    key={p.id}
                    post={p}
                    expanded={expanded === p.id}
                    onToggleExpand={() => setExpanded(expanded === p.id ? null : p.id)}
                    onRetryTarget={(pid) => retryTarget(p.id, pid)}
                    onRetryFailed={() => retryFailed(p.id)}
                    onPublishNow={() => publishNow(p.id)}
                    onDelete={() => removePost(p.id)}
                  />
                ))}
              </>
            )}

            {historyPosts.length > 0 && (
              <>
                <div className="px-1 pt-4 pb-2 text-xs text-ink-faint font-semibold uppercase tracking-wide">History</div>
                {historyPosts.map((p) => (
                  <PostCard
                    key={p.id}
                    post={p}
                    expanded={expanded === p.id}
                    onToggleExpand={() => setExpanded(expanded === p.id ? null : p.id)}
                    onRetryTarget={(pid) => retryTarget(p.id, pid)}
                    onRetryFailed={() => retryFailed(p.id)}
                    onPublishNow={() => publishNow(p.id)}
                    onDelete={() => removePost(p.id)}
                  />
                ))}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Post card                                                           */
/* ------------------------------------------------------------------ */

function PostCard({
  post,
  expanded,
  onToggleExpand,
  onRetryTarget,
  onRetryFailed,
  onPublishNow,
  onDelete,
}: {
  post: SocialPost;
  expanded: boolean;
  onToggleExpand: () => void;
  onRetryTarget: (platformId: SocialPlatformId) => void;
  onRetryFailed: () => void;
  onPublishNow: () => void;
  onDelete: () => void;
}) {
  const meta = STATUS_META[post.status];
  const hasFailed = post.targets.some((t) => t.status === 'failed');
  const timeLabel = post.scheduledAt
    ? `Goes out ${new Date(post.scheduledAt).toLocaleString()}`
    : formatChatTime(post.createdAt);

  return (
    <div className="mt-2 rounded-2xl border border-paper-line bg-paper shadow-soft p-3.5">
      <div className="flex items-start gap-2">
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${meta.className}`}>{meta.label}</span>
        <span className="text-[11px] text-ink-mute ml-auto text-right">{timeLabel}</span>
      </div>

      {post.text && <p className="mt-2 text-sm text-ink leading-snug line-clamp-3">{post.text}</p>}

      {post.mediaName && (
        <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-ink-mute bg-paper-mist px-2 py-1 rounded-lg">
          {post.mediaType === 'video' ? <Video className="w-3.5 h-3.5" /> : <ImageIcon className="w-3.5 h-3.5" />}
          <span className="truncate max-w-[180px]">{post.mediaName}</span>
          {post.mediaType === 'video' && <span className="text-ink-faint">· {post.videoFormat}</span>}
        </div>
      )}

      <div className="mt-3 flex items-center gap-1.5 flex-wrap">
        {post.targets.map((t) => (
          <PlatformIcon key={t.platformId} id={t.platformId} size={22} statusDot={t.status} />
        ))}
      </div>

      <div className="mt-3 flex items-center gap-3 flex-wrap">
        {post.status === 'scheduled' && (
          <button onClick={onPublishNow} className="text-[11px] font-bold text-brand-700 hover:underline flex items-center gap-1">
            <Zap className="w-3.5 h-3.5" /> Publish now
          </button>
        )}
        {hasFailed && (
          <button onClick={onRetryFailed} className="text-[11px] font-bold text-amber-700 hover:underline flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" /> Retry failed
          </button>
        )}
        <button onClick={onToggleExpand} className="text-[11px] font-semibold text-ink-mute hover:text-ink ml-auto flex items-center gap-1">
          {expanded ? 'Hide' : 'Details'}
          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </button>
        <button onClick={onDelete} className="text-[11px] font-semibold text-rose-600 hover:opacity-80" title="Delete">
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {expanded && (
        <div className="mt-3 pt-3 border-t border-paper-line space-y-2">
          <div className="flex items-center gap-1.5 text-[11px] text-ink-mute">
            <RefreshCw className="w-3 h-3" /> Auto-retry {post.autoRetry ? 'on' : 'off'}
          </div>
          {post.targets.map((t) => (
            <div key={t.platformId} className="flex items-center gap-2 text-[11px]">
              <PlatformIcon id={t.platformId} size={18} />
              <span className="font-semibold text-ink truncate">{PLATFORM_BY_ID[t.platformId].name}</span>
              <span className={`ml-auto font-bold ${STATUS_TEXT[t.status]}`}>{STATUS_META[t.status].label}</span>
              {t.status === 'failed' && (
                <button onClick={() => onRetryTarget(t.platformId)} className="text-brand-700 font-bold hover:underline">
                  Retry
                </button>
              )}
            </div>
          ))}
          {post.targets.some((t) => t.caption.trim()) && (
            <div className="pt-1 space-y-1.5">
              <div className="text-[11px] font-semibold text-ink-mute">Custom captions</div>
              {post.targets
                .filter((t) => t.caption.trim())
                .map((t) => (
                  <div key={t.platformId} className="flex items-start gap-2 text-[11px]">
                    <PlatformIcon id={t.platformId} size={16} />
                    <span className="text-ink-mute">{t.caption}</span>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
