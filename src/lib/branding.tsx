import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchPublicBranding } from '@/lib/api';
import { assetUrl } from '@/lib/http';
import { BrandingContext, DEFAULT_BRANDING } from '@/lib/brandingContext';

export function BrandingProvider({ children }: { children: React.ReactNode }) {
  const [branding, setBranding] = useState(DEFAULT_BRANDING);

  const refreshBranding = useCallback(async () => {
    const saved = await fetchPublicBranding();
    setBranding({
      ...saved,
      logoUrl: assetUrl(saved.logoUrl) || '',
      splashUrl: assetUrl(saved.splashUrl) || '',
    });
  }, []);

  useEffect(() => {
    void refreshBranding().catch((error: unknown) => {
      console.warn('[branding] Unable to load production branding; using bundled defaults.', error);
    });
  }, [refreshBranding]);

  const value = useMemo(
    () => ({ ...branding, refreshBranding }),
    [branding, refreshBranding]
  );
  return <BrandingContext.Provider value={value}>{children}</BrandingContext.Provider>;
}
