import { renderToString } from 'react-dom/server';
import { BrandingContext, DEFAULT_BRANDING } from '@/lib/brandingContext';
import LandingPage from '@/components/LandingPage';

// Build-time render of the public landing page so search engine crawlers receive
// real HTML content without executing JavaScript.
//
// Only the default branding context is used here (no BrandingProvider / api module)
// so this entry never pulls in browser-only code such as Capacitor or localStorage.
const branding = { ...DEFAULT_BRANDING, refreshBranding: async () => {} };

export function renderLanding(): string {
  return renderToString(
    <BrandingContext.Provider value={branding}>
      <LandingPage onDownload={() => {}} onDownloadPage={() => {}} />
    </BrandingContext.Provider>
  );
}
