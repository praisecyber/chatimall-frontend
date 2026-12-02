import { createContext } from 'react';
import { APP_NAME, APP_TAGLINE } from '@/brand';
import type { AdminBranding } from '@/types';

export interface BrandingContextValue extends AdminBranding {
  refreshBranding: () => Promise<void>;
}

export const DEFAULT_BRANDING: AdminBranding = {
  appName: APP_NAME,
  tagline: APP_TAGLINE,
  logoUrl: '',
  splashUrl: '',
};

export const BrandingContext = createContext<BrandingContextValue | null>(null);
