import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { AuthContext, type AuthValue } from '@/lib/authContext';
import { ApiError, api, assetUrl, getToken, setToken, setUnauthorizedHandler, storedUrl } from '@/lib/http';
import { connectSocket, disconnectSocket } from '@/lib/socket';
import { uploadFile } from '@/lib/api';
import { thisDevice } from '@/lib/native';
import { publishPublicKey } from '@/lib/e2ee';
import { setAnalyticsUser, setAnalyticsUserProperties } from '@/lib/analytics';
import type { DbProfile } from '@/types';

const fixProfile = (p: DbProfile): DbProfile => ({ ...p, avatar_url: assetUrl(p.avatar_url) });

/** Tells the server which device is signing in, so it can enforce the per-device sign-in limits. */
const signInDevice = (): { platform: 'android' | 'web'; device_name: string } => {
  const device = thisDevice();
  return { platform: device.platform, device_name: device.name };
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<DbProfile | null>(null);
  const [loading, setLoading] = useState(Boolean(getToken()));

  const clear = useCallback(() => {
    setToken(null);
    disconnectSocket();
    setProfile(null);
  }, []);

  // restore the session on app start
  useEffect(() => {
    setUnauthorizedHandler(clear);
    if (!getToken()) return;
    api<DbProfile>('/api/me')
      .then((p) => {
        setProfile(fixProfile(p));
        void publishPublicKey().catch(() => { });
        connectSocket();
      })
      .catch((err: { status?: number }) => {
        if (err.status === 401) clear(); // network errors keep the token so you stay signed in
      })
      .finally(() => setLoading(false));
    return () => setUnauthorizedHandler(null);
  }, [clear]);

  // Mirror the signed-in identity into analytics; clears the user id on sign-out.
  useEffect(() => {
    if (profile) {
      setAnalyticsUser(profile.id);
      setAnalyticsUserProperties({
        is_admin: Boolean(profile.is_admin),
        phone_verified: Boolean(profile.phone_verified),
        email_verified: Boolean(profile.email_verified),
      });
    } else {
      setAnalyticsUser(null);
    }
  }, [profile]);

  const requestPhoneEmailOtp = useCallback(async (phone: string, email: string) => {
    const res = await api<{ ok: boolean; dev_code?: string }>('/api/auth/otp/email/request', {
      body: { phone, email },
    });
    if (res.ok !== true) {
      throw new ApiError('The server did not confirm the verification request.', 502, 'INVALID_RESPONSE');
    }
    return { devCode: res.dev_code };
  }, []);

  const verifyPhoneEmailOtp = useCallback(async (phone: string, email: string, code: string, pin?: string) => {
    const res = await api<{ token: string; user: DbProfile }>('/api/auth/otp/email/verify', {
      body: { phone, email, code, ...(pin ? { pin } : {}), ...signInDevice() },
    });
    setToken(res.token);
    setProfile(fixProfile(res.user));
    void publishPublicKey().catch(() => {});
    connectSocket();
  }, []);

  const requestPhoneRecoveryOtp = useCallback(async (phone: string) => {
    const res = await api<{ ok: boolean; dev_code?: string }>('/api/auth/phone/recovery/request', {
      body: { phone },
    });
    if (res.ok !== true) {
      throw new ApiError('The server did not confirm the recovery request.', 502, 'INVALID_RESPONSE');
    }
    return { devCode: res.dev_code };
  }, []);

  const verifyPhoneRecoveryOtp = useCallback(async (phone: string, code: string, pin?: string) => {
    const res = await api<{ token: string; user: DbProfile }>('/api/auth/phone/recovery/verify', {
      body: { phone, code, ...(pin ? { pin } : {}), ...signInDevice() },
    });
    setToken(res.token);
    setProfile(fixProfile(res.user));
    void publishPublicKey().catch(() => {});
    connectSocket();
  }, []);

  const requestEmailOtp = useCallback(async (email: string) => {
    const res = await api<{ ok: boolean; dev_code?: string }>('/api/auth/email/otp/request', { body: { email } });
    if (res.ok !== true) {
      throw new ApiError('The server did not confirm the verification request.', 502, 'INVALID_RESPONSE');
    }
    return { devCode: res.dev_code };
  }, []);

  const verifyEmailOtp = useCallback(async (email: string, code: string, pin?: string) => {
    const res = await api<{ token: string; user: DbProfile }>('/api/auth/email/otp/verify', {
      body: { email, code, ...(pin ? { pin } : {}), ...signInDevice() },
    });
    setToken(res.token);
    setProfile(fixProfile(res.user));
    void publishPublicKey().catch(() => {});
    connectSocket();
  }, []);

  const completeLinkedSignIn = useCallback(async (token: string, linkId: string) => {
    setLoading(true);
    setToken(token);
    try {
      const linkedProfile = fixProfile(await api<DbProfile>('/api/me'));
      await api('/api/devices/link/complete', { body: { link_id: linkId } });
      setProfile(linkedProfile);
      void publishPublicKey().catch(() => {});
      connectSocket();
    } catch (error) {
      setToken(null);
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!getToken()) return;
    setProfile(fixProfile(await api<DbProfile>('/api/me')));
  }, []);

  const updateProfile: AuthValue['updateProfile'] = useCallback(async (patch) => {
    const body: Record<string, unknown> = { ...patch };
    if ('avatar_url' in patch) body.avatar_url = storedUrl(patch.avatar_url);
    setProfile(fixProfile(await api<DbProfile>('/api/me', { method: 'PATCH', body })));
  }, []);

  const uploadAvatar = useCallback(async (file: File) => {
    const res = await uploadFile(file, file.name);
    return assetUrl(res.url) ?? res.url;
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api('/api/devices/linked/current', { method: 'DELETE' });
    } catch (error) {
      console.warn('Could not revoke the linked-device session during sign out', error);
    }
    clear();
  }, [clear]);

  const value = useMemo(
    () => ({
      userId: profile?.id ?? null,
      profile,
      loading,
      requestPhoneEmailOtp,
      verifyPhoneEmailOtp,
      requestPhoneRecoveryOtp,
      verifyPhoneRecoveryOtp,
      requestEmailOtp,
      verifyEmailOtp,
      completeLinkedSignIn,
      refreshProfile,
      updateProfile,
      uploadAvatar,
      signOut,
    }),
    [profile, loading, requestPhoneEmailOtp, verifyPhoneEmailOtp, requestPhoneRecoveryOtp, verifyPhoneRecoveryOtp, requestEmailOtp, verifyEmailOtp, completeLinkedSignIn, refreshProfile, updateProfile, uploadAvatar, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
