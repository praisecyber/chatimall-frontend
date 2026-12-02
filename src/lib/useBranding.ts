import { useContext } from 'react';
import { BrandingContext } from '@/lib/brandingContext';

export function useBranding() {
  const context = useContext(BrandingContext);
  if (!context) throw new Error('useBranding must be used within BrandingProvider.');
  return context;
}
