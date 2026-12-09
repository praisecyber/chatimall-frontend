import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Cloud,
  Download,
  ExternalLink,
  Flag,
  Github,
  Image,
  Info,
  Loader2,
  Rocket,
  Save,
  Server,
  ShieldCheck,
} from 'lucide-react';
import {
  fetchAdminBranding,
  updateAdminBranding,
  uploadAdminBrandAsset,
} from '@/lib/api';
import { useBranding } from '@/lib/useBranding';
import { assetUrl } from '@/lib/http';
import type { AdminBranding } from '@/types';

const RELEASE_WORKFLOW_URL =
  'https://github.com/praisecyber/chatimall-frontend/actions/workflows/release.yml';
const FRONTEND_REPOSITORY_URL = 'https://github.com/praisecyber/chatimall-frontend';
const LATEST_APK_URL =
  'https://github.com/praisecyber/chatimall/releases/latest/download/Chatimall.apk';
const LATEST_WINDOWS_URL =
  'https://github.com/praisecyber/chatimall/releases/latest/download/Chatimall-Setup.exe';
const LATEST_RELEASE_URL = 'https://github.com/praisecyber/chatimall/releases/latest';
const FIREBASE_REMOTE_CONFIG_URL =
  'https://console.firebase.google.com/project/chatimall-2623/config';

const DEFAULT_BRANDING: AdminBranding = {
  appName: 'Chatimall',
  tagline: 'THE SOCIAL NETWORKS',
  logoUrl: '',
  splashUrl: '',
};

type BrandAssetField = 'logoUrl' | 'splashUrl';

function ExternalLinkButton({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white shadow-soft transition hover:bg-brand-700"
    >
      {children}
      <ArrowUpRight className="h-3.5 w-3.5" />
    </a>
  );
}

function ReleaseCenter() {
  const { refreshBranding } = useBranding();
  const [branding, setBranding] = useState<AdminBranding>(DEFAULT_BRANDING);
  const [brandingLoading, setBrandingLoading] = useState(true);
  const [brandingSaving, setBrandingSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<BrandAssetField | null>(null);
  const [brandingMessage, setBrandingMessage] = useState('');
  const [brandingError, setBrandingError] = useState('');

  useEffect(() => {
    let active = true;
    void fetchAdminBranding()
      .then((saved) => {
        if (active) setBranding(saved);
      })
      .catch((error: unknown) => {
        if (active) setBrandingError(error instanceof Error ? error.message : 'Could not load production branding.');
      })
      .finally(() => {
        if (active) setBrandingLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const uploadBrandAsset = async (field: BrandAssetField, file: File | undefined) => {
    if (!file) return;
    setUploadingField(field);
    setBrandingError('');
    setBrandingMessage('');
    try {
      const uploaded = await uploadAdminBrandAsset(file);
      setBranding((current) => ({ ...current, [field]: uploaded.url }));
      setBrandingMessage('Image uploaded. Save branding to make it live.');
    } catch (error) {
      setBrandingError(error instanceof Error ? error.message : 'Image upload failed.');
    } finally {
      setUploadingField(null);
    }
  };

  const saveBranding = async () => {
    setBrandingSaving(true);
    setBrandingError('');
    setBrandingMessage('');
    try {
      const saved = await updateAdminBranding(branding);
      setBranding(saved);
      try {
        await refreshBranding();
        setBrandingMessage('Branding saved. It will appear on the next app start.');
      } catch (error) {
        setBrandingMessage('Branding saved, but this screen could not refresh it. Reload the app to see the saved changes.');
        setBrandingError(error instanceof Error ? error.message : 'Refresh failed.');
      }
    } catch (error) {
      setBrandingError(error instanceof Error ? error.message : 'Could not save production branding.');
    } finally {
      setBrandingSaving(false);
    }
  };

  const renderAssetField = (field: BrandAssetField, title: string) => {
    const previewUrl = assetUrl(branding[field]);
    const isUploading = uploadingField === field;
    return (
      <div className="rounded-2xl border border-paper-line bg-paper-mist p-4">
        <div className="flex items-center gap-2 text-sm font-bold text-ink">
          <Image className="h-4 w-4 text-brand-600" />
          {title}
        </div>
        <div className="mt-3 flex min-h-24 items-center justify-center overflow-hidden rounded-xl border border-paper-line bg-white p-3">
          {previewUrl ? (
            <img src={previewUrl} alt={`${title} preview`} className="max-h-24 max-w-full object-contain" />
          ) : (
            <span className="text-xs text-ink-mute">Using the bundled default</span>
          )}
        </div>
        <label className="mt-3 block text-xs font-semibold text-ink">
          Upload PNG, JPG, SVG, or WebP (5 MB max)
          <input
            type="file"
            accept="image/png,image/jpeg,image/svg+xml,image/webp"
            disabled={Boolean(uploadingField) || brandingLoading}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              void uploadBrandAsset(field, file);
              event.currentTarget.value = '';
            }}
            className="mt-2 block w-full text-xs text-ink-mute file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-2 file:text-xs file:font-bold file:text-ink"
          />
        </label>
        {branding[field] && (
          <button
            type="button"
            disabled={Boolean(uploadingField) || brandingSaving}
            onClick={() => setBranding((current) => ({ ...current, [field]: '' }))}
            className="mt-2 text-xs font-bold text-rose-700 hover:text-rose-800 disabled:opacity-50"
          >
            Remove uploaded image
          </button>
        )}
        {isUploading && <p className="mt-2 text-xs text-ink-mute">Uploading image…</p>}
      </div>
    );
  };

  return (
    <div className="flex-1 h-full overflow-y-auto bg-paper p-4 sm:p-6">
      <div className="mx-auto w-full max-w-5xl space-y-6">
        <header className="flex flex-col gap-4 rounded-3xl border border-paper-line bg-paper-tint p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <p className="mb-1 text-[10px] font-black uppercase tracking-[0.18em] text-brand-700">
              Production operations
            </p>
            <h2 className="flex items-center gap-2 text-xl font-black text-ink">
              <Rocket className="h-5 w-5 text-brand-600" />
              Release Center
            </h2>
            <p className="mt-2 max-w-2xl text-xs leading-relaxed text-ink-mute">
              Edit production branding here. Vercel serves the website, Render stores the settings,
              and the release workflow builds signed Android and Windows downloads from merged frontend code.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <ExternalLinkButton href={RELEASE_WORKFLOW_URL}>Start a production build</ExternalLinkButton>
            <a
              href={FRONTEND_REPOSITORY_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-paper-line bg-white px-4 py-2.5 text-xs font-bold text-ink transition hover:bg-paper-mist"
            >
              Open source repository <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </header>

        <section className="rounded-3xl border border-paper-line bg-white p-5 sm:p-6" aria-labelledby="branding-title">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h3 id="branding-title" className="text-base font-black text-ink">Production branding</h3>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-ink-mute">
                These settings are saved in the MongoDB used by the Render backend, not in the Vercel project.
                In-app logo, name, tagline, and startup screen load remotely the next time an app opens.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void saveBranding()}
              disabled={brandingLoading || brandingSaving || Boolean(uploadingField)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white shadow-soft transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {brandingSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save branding
            </button>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="block text-xs font-bold text-ink">
              App name
              <input
                value={branding.appName}
                maxLength={40}
                disabled={brandingLoading || brandingSaving}
                onChange={(event) => setBranding((current) => ({ ...current, appName: event.target.value }))}
                className="mt-2 w-full rounded-xl border border-paper-line bg-paper-mist px-3 py-2.5 text-sm font-medium outline-none focus:border-brand-500"
              />
            </label>
            <label className="block text-xs font-bold text-ink">
              Tagline
              <input
                value={branding.tagline}
                maxLength={80}
                disabled={brandingLoading || brandingSaving}
                onChange={(event) => setBranding((current) => ({ ...current, tagline: event.target.value }))}
                className="mt-2 w-full rounded-xl border border-paper-line bg-paper-mist px-3 py-2.5 text-sm font-medium outline-none focus:border-brand-500"
              />
            </label>
            {renderAssetField('logoUrl', 'In-app logo')}
            {renderAssetField('splashUrl', 'In-app startup screen')}
          </div>
          {brandingLoading && <p className="mt-3 text-xs text-ink-mute">Loading current production branding…</p>}
          {brandingMessage && (
            <p role="status" className="mt-4 flex items-center gap-2 text-xs font-semibold text-emerald-700">
              <Check className="h-4 w-4" /> {brandingMessage}
            </p>
          )}
          {brandingError && <p role="alert" className="mt-4 text-xs font-semibold text-rose-700">{brandingError}</p>}
          <p className="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-950/80">
            Android launcher icons, the operating-system splash screen, and the Windows installer icon are
            packaged assets; this editor does not replace those yet. A new approved release is still required
            for native asset or feature-code changes. Merge feature code first, then start the GitHub Actions build.
          </p>
        </section>

        <section className="grid gap-3 md:grid-cols-2" aria-label="Release targets">
          <article className="rounded-2xl border border-paper-line bg-white p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2 text-brand-700">
              <Cloud className="h-4 w-4" />
              <h3 className="text-sm font-bold text-ink">Website · Vercel</h3>
            </div>
            <p className="text-xs leading-relaxed text-ink-mute">
              Vercel deploys the frontend from its connected repository. The frontend uses
              <code className="mx-1 font-mono">VITE_API_URL</code> to connect to the backend on Render.
            </p>
            <a
              href="https://vercel.com/dashboard"
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand-700 hover:text-brand-800"
            >
              Open Vercel dashboard <ExternalLink className="h-3 w-3" />
            </a>
          </article>

          <article className="rounded-2xl border border-paper-line bg-white p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2 text-brand-700">
              <Server className="h-4 w-4" />
              <h3 className="text-sm font-bold text-ink">Backend · Render</h3>
            </div>
            <p className="text-xs leading-relaxed text-ink-mute">
              The Node.js API runs separately on Render. It is not deployed by the frontend release workflow.
            </p>
            <a
              href="https://dashboard.render.com/"
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand-700 hover:text-brand-800"
            >
              Open Render dashboard <ExternalLink className="h-3 w-3" />
            </a>
          </article>

          <article className="rounded-2xl border border-paper-line bg-white p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2 text-brand-700">
              <Download className="h-4 w-4" />
              <h3 className="text-sm font-bold text-ink">APK + Windows · GitHub Releases</h3>
            </div>
            <p className="text-xs leading-relaxed text-ink-mute">
              The release workflow publishes the signed APK and Windows installer. The website download
              page points to the latest release assets.
            </p>
            <a
              href={LATEST_RELEASE_URL}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand-700 hover:text-brand-800"
            >
              View latest release <ExternalLink className="h-3 w-3" />
            </a>
          </article>

          <article className="rounded-2xl border border-paper-line bg-white p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2 text-brand-700">
              <Flag className="h-4 w-4" />
              <h3 className="text-sm font-bold text-ink">Feature flags · Firebase</h3>
            </div>
            <p className="text-xs leading-relaxed text-ink-mute">
              Existing Remote Config controls can be changed without rebuilding. New app features still
              need code changes and a release; native changes need a new APK.
            </p>
            <a
              href={FIREBASE_REMOTE_CONFIG_URL}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-brand-700 hover:text-brand-800"
            >
              Manage Remote Config <ExternalLink className="h-3 w-3" />
            </a>
          </article>
        </section>

        <section className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 sm:p-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-amber-950">
            <Info className="h-4 w-4" />
            One-time setup before publishing
          </h3>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-amber-950/80">
            <li>
              Add repository secrets for <code className="font-mono">VITE_API_URL</code> (your Render API),
              <code className="mx-1 font-mono">VITE_GOOGLE_CLIENT_ID</code>, and the Android signing
              keystore/passwords. Add <code className="mx-1 font-mono">CHATIMALL_RELEASE_TOKEN</code> to
              the production environment; it needs Contents read/write access only to
              <code className="mx-1 font-mono">praisecyber/chatimall</code>.
            </li>
            <li>Push frontend changes first. Vercel deploys the website separately; run this workflow to publish APK and Windows downloads.</li>
            <li>
              Create a GitHub environment named <code className="font-mono">production</code> and require
              an approval reviewer so publishing waits for approval.
            </li>
            <li>
              Keep the Android signing keystore identical to the one used for existing production APKs.
              Otherwise Android will reject the APK as an update.
            </li>
            <li>
              The Render API is a separate service and is not deployed by this frontend release workflow.
            </li>
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <ExternalLinkButton href={RELEASE_WORKFLOW_URL}>
              <Github className="h-3.5 w-3.5" />
              Open GitHub Actions
            </ExternalLinkButton>
            <a
              href={LATEST_APK_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-300 bg-white px-4 py-2.5 text-xs font-bold text-amber-950 transition hover:bg-amber-100"
            >
              <Download className="h-3.5 w-3.5" />
              Download latest APK
            </a>
            <a
              href={LATEST_WINDOWS_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-300 bg-white px-4 py-2.5 text-xs font-bold text-amber-950 transition hover:bg-amber-100"
            >
              <Download className="h-3.5 w-3.5" />
              Download Windows installer
            </a>
            <a
              href="https://dashboard.render.com/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-amber-300 bg-white px-4 py-2.5 text-xs font-bold text-amber-950 transition hover:bg-amber-100"
            >
              Render dashboard
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </section>

        <p className="flex items-start gap-2 px-1 text-[11px] leading-relaxed text-ink-mute">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
          Release tokens and signing credentials stay in GitHub Actions; the API URL and Google client ID
          are public build settings. Direct APK installs still require Android&apos;s install confirmation.
        </p>
      </div>
    </div>
  );
}

export default ReleaseCenter;
