import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Share2,
  CalendarClock,
  Pencil,
  RefreshCw,
  Video,
  Bell,
  BellRing,
  Check,
  Sparkles,
} from 'lucide-react';
import type { SocialPlatformId, SocialVideoFormat } from '@/types';

/* ------------------------------------------------------------------ */
/* Platform catalogue (brand glyphs drawn inline)                      */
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

function PlatformIcon({ id, size = 28 }: { id: SocialPlatformId; size?: number }) {
  return (
    <span
      className="inline-flex items-center justify-center rounded-lg flex-shrink-0"
      style={{ width: size, height: size, backgroundColor: PLATFORM_BY_ID[id].color }}
    >
      <svg viewBox="0 0 24 24" style={{ width: size * 0.58, height: size * 0.58 }} aria-hidden="true">
        {GLYPHS[id]}
      </svg>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Feature list + video formats                                        */
/* ------------------------------------------------------------------ */

const FEATURES: { icon: typeof Share2; title: string; body: string }[] = [
  {
    icon: Share2,
    title: 'One post, every platform',
    body: 'Write it once and publish to all seven networks at the same time — no copy-pasting.',
  },
  {
    icon: CalendarClock,
    title: 'Schedule ahead',
    body: 'Pick a date and time and let Chatimall release the post for you automatically.',
  },
  {
    icon: Pencil,
    title: 'Per-platform captions',
    body: 'Keep one main message, then fine-tune the wording for any single app.',
  },
  {
    icon: RefreshCw,
    title: 'Auto-retry failures',
    body: 'If a network rejects a post, Chatimall retries it and flags what still needs attention.',
  },
  {
    icon: Video,
    title: 'Every video format',
    body: 'Vertical, landscape, square and portrait — sized correctly for each feed.',
  },
];

const VIDEO_FORMATS: { id: SocialVideoFormat; hint: string }[] = [
  { id: '9:16', hint: 'Vertical — TikTok, Shorts, Reels' },
  { id: '16:9', hint: 'Landscape — YouTube, Facebook' },
  { id: '1:1', hint: 'Square — feed posts' },
  { id: '4:5', hint: 'Portrait — Instagram feed' },
];

const NOTIFY_KEY = 'chatimall.social.notify.v1';

/* ------------------------------------------------------------------ */
/* Screen                                                              */
/* ------------------------------------------------------------------ */

export default function SocialScreen() {
  const [notify, setNotify] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      setNotify(localStorage.getItem(NOTIFY_KEY) === '1');
    } catch {
      /* storage unavailable — default to off */
    }
  }, []);

  const onNotify = () => {
    if (notify) return;
    try {
      localStorage.setItem(NOTIFY_KEY, '1');
    } catch {
      /* ignore */
    }
    setNotify(true);
    setToast("You're on the list — we'll let you know when Social goes live.");
    window.setTimeout(() => setToast(null), 3000);
  };

  return (
    <div className="flex flex-col h-full relative select-none bg-paper">
      {toast && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold shadow-xl text-center max-w-[80%]">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="bg-paper px-4 pt-12 pb-3 flex-shrink-0">
        <h1 className="text-[26px] font-extrabold text-ink tracking-tight">Social</h1>
        <p className="text-xs text-ink-mute">One post, every platform — coming soon.</p>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-8">
        {/* Hero */}
        <section className="rounded-3xl border border-brand-200 bg-gradient-to-b from-brand-50 to-paper shadow-soft p-5 text-center">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-600 text-white text-[11px] font-bold uppercase tracking-wide">
            <Sparkles className="w-3.5 h-3.5" /> Coming soon
          </span>
          <h2 className="mt-3 text-xl font-extrabold text-ink leading-tight">Post everywhere at once</h2>
          <p className="mt-1.5 text-sm text-ink-mute leading-snug">
            Compose a single update and publish it to all your social networks — now or on a schedule — right
            from Chatimall.
          </p>

          <div className="mt-4 flex items-center justify-center gap-2 flex-wrap">
            {PLATFORMS.map((p) => (
              <PlatformIcon key={p.id} id={p.id} size={38} />
            ))}
          </div>
          <p className="mt-3 text-[11px] text-ink-faint">
            {PLATFORMS.map((p) => p.name).join(' · ')}
          </p>
        </section>

        {/* Features */}
        <section className="mt-4">
          <div className="px-1 pb-2 text-xs font-bold text-ink-faint uppercase tracking-wide">
            What you'll be able to do
          </div>
          <div className="space-y-2">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="flex items-start gap-3 rounded-2xl border border-paper-line bg-paper shadow-soft p-3.5"
              >
                <span className="w-9 h-9 rounded-xl bg-brand-50 flex items-center justify-center flex-shrink-0">
                  <f.icon className="w-4 h-4 text-brand-600" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-ink">{f.title}</div>
                  <div className="text-[11px] text-ink-mute leading-snug mt-0.5">{f.body}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Video formats */}
        <section className="mt-4">
          <div className="px-1 pb-2 text-xs font-bold text-ink-faint uppercase tracking-wide">
            Video formats supported
          </div>
          <div className="grid grid-cols-2 gap-2">
            {VIDEO_FORMATS.map((f) => (
              <div key={f.id} className="rounded-2xl border border-paper-line bg-paper shadow-soft px-3 py-2.5">
                <div className="flex items-center gap-1.5">
                  <Video className="w-3.5 h-3.5 text-brand-600" />
                  <span className="text-sm font-bold text-ink">{f.id}</span>
                </div>
                <div className="text-[10px] text-ink-mute leading-tight mt-0.5">{f.hint}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Notify */}
        <section className="mt-5">
          <button
            onClick={onNotify}
            disabled={notify}
            className={`w-full flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl font-bold text-sm shadow-lift transition-colors ${
              notify
                ? 'bg-brand-50 text-brand-700 border border-brand-200'
                : 'bg-gradient-to-r from-brand-500 to-brand-700 text-white'
            }`}
          >
            {notify ? <Check className="w-4 h-4" /> : <Bell className="w-4 h-4" />}
            {notify ? "You're on the list" : 'Notify me when it launches'}
          </button>
          <p className="mt-2 text-center text-[11px] text-ink-faint flex items-center justify-center gap-1">
            <BellRing className="w-3 h-3" /> We'll send you a notification the moment Social is live.
          </p>
        </section>
      </div>
    </div>
  );
}
