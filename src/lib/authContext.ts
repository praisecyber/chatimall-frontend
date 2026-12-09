import { createContext, useContext } from 'react';
import type { DbProfile } from '@/types';

export interface AuthValue {
  userId: string | null;
  profile: DbProfile | null;
  loading: boolean;
  requestPhoneEmailOtp: (phone: string, email: string) => Promise<{ devCode?: string }>;
  verifyPhoneEmailOtp: (phone: string, email: string, code: string, pin?: string) => Promise<void>;
  requestPhoneRecoveryOtp: (phone: string) => Promise<{ devCode?: string }>;
  verifyPhoneRecoveryOtp: (phone: string, code: string, pin?: string) => Promise<void>;
  requestEmailOtp: (email: string) => Promise<{ devCode?: string }>;
  verifyEmailOtp: (email: string, code: string, pin?: string) => Promise<void>;
  completeLinkedSignIn: (token: string, linkId: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfile: (patch: Partial<Pick<DbProfile, 'name' | 'bio' | 'avatar_url'>>) => Promise<void>;
  uploadAvatar: (file: File) => Promise<string>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthValue | null>(null);

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
