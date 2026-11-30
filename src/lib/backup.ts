import { api } from '@/lib/http';
import { exportDeviceKeyPair, restoreDeviceKeyPair } from '@/lib/e2ee';
import { isNative } from '@/lib/native';
import { secureGetItem, secureSetItem } from '@/lib/secure';
import { SocialLogin } from '@capgo/capacitor-social-login';

const BACKUP_FORMAT = 'chatimall-encrypted-backup';
const BACKUP_PAYLOAD_VERSION = 1;
const PASSWORD_BACKUP_VERSION = 1;
const RECOVERY_KEY_BACKUP_VERSION = 2;
const PBKDF2_ITERATIONS = 310_000;
const MAX_BACKUP_BYTES = 500 * 1024 * 1024;
const AUTO_BACKUP_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000;
const AUTO_BACKUP_RETRY_MS = 6 * 60 * 60 * 1000;
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const DRIVE_FILES_URL = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files';
const STORAGE_PREFIX = 'chatimall-drive-backup';
const automaticBackupInFlight = new Set<string>();

interface BackupData {
  version: number;
  exported_at: string;
  conversations: Array<Record<string, unknown>>;
  messages: Array<Record<string, unknown>>;
}

interface BackupEnvelope {
  format: typeof BACKUP_FORMAT;
  version: number;
  kdf: 'PBKDF2-SHA-256' | 'RAW-AES-256';
  iterations?: number;
  cipher: 'AES-256-GCM';
  salt?: string;
  iv: string;
  ciphertext: string;
}

export interface GoogleDriveBackup {
  id: string;
  name: string;
  modifiedTime: string;
  size?: string;
}

interface GoogleIdentityTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GoogleIdentityTokenClient {
  requestAccessToken: (options?: { prompt?: string }) => void;
}

let nativeGoogleOAuthClientId: string | null = null;

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (options: {
            client_id: string;
            scope: string;
            callback: (response: GoogleIdentityTokenResponse) => void;
            error_callback: (error: { type?: string; message?: string }) => void;
          }) => GoogleIdentityTokenClient;
        };
      };
    };
  }
}

const toBase64 = (bytes: Uint8Array): string => {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
};

const fromBase64 = (value: string): Uint8Array => {
  const binary = atob(value);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
};

const asArrayBuffer = (bytes: Uint8Array): ArrayBuffer => bytes.slice().buffer as ArrayBuffer;

function userStorageKey(userId: string, key: string): string {
  return `${STORAGE_PREFIX}.${userId}.${key}`;
}

async function encryptionKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: asArrayBuffer(salt), iterations: PBKDF2_ITERATIONS },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function recoveryEncryptionKey(recoveryKey: string): Promise<CryptoKey> {
  const normalized = recoveryKey.replace(/\s/g, '').toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(normalized)) {
    throw new Error('Enter the 64-character recovery key shown when automatic backups were enabled.');
  }
  const bytes = new Uint8Array(32);
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Number.parseInt(normalized.slice(index * 2, index * 2 + 2), 16);
  }
  return crypto.subtle.importKey('raw', asArrayBuffer(bytes), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

function validatePassword(password: string): void {
  if (password.length < 12) throw new Error('Use a backup password with at least 12 characters.');
}

export async function getBackupRecoveryKey(userId: string): Promise<string | null> {
  return secureGetItem(userStorageKey(userId, 'recovery-key'));
}

export async function createBackupRecoveryKey(userId: string): Promise<string> {
  const existing = await getBackupRecoveryKey(userId);
  if (existing) {
    if (!/^[a-f0-9]{64}$/i.test(existing)) throw new Error('The saved backup recovery key is invalid.');
    return existing;
  }
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const recoveryKey = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  await secureSetItem(userStorageKey(userId, 'recovery-key'), recoveryKey);
  return recoveryKey;
}

export async function getAutomaticBackupStatus(userId: string): Promise<{
  enabled: boolean;
  lastSuccess: number | null;
  hasRecoveryKey: boolean;
  lastError: string | null;
}> {
  const [enabled, lastSuccess, recoveryKey, lastError] = await Promise.all([
    secureGetItem(userStorageKey(userId, 'enabled')),
    secureGetItem(userStorageKey(userId, 'last-success')),
    getBackupRecoveryKey(userId),
    secureGetItem(userStorageKey(userId, 'last-error')),
  ]);
  return {
    enabled: enabled === 'true',
    lastSuccess: lastSuccess && Number.isFinite(Number(lastSuccess)) ? Number(lastSuccess) : null,
    hasRecoveryKey: Boolean(recoveryKey),
    lastError: lastError || null,
  };
}

export async function setAutomaticBackupsEnabled(userId: string, enabled: boolean): Promise<void> {
  if (enabled && !(await getBackupRecoveryKey(userId))) {
    throw new Error('Create and save your recovery key before enabling automatic backups.');
  }
  await secureSetItem(userStorageKey(userId, 'enabled'), enabled ? 'true' : 'false');
}

export async function recordAutomaticBackupSuccess(userId: string): Promise<void> {
  await Promise.all([
    secureSetItem(userStorageKey(userId, 'last-success'), String(Date.now())),
    secureSetItem(userStorageKey(userId, 'last-attempt'), String(Date.now())),
    secureSetItem(userStorageKey(userId, 'last-error'), ''),
  ]);
}

function googleClientId(): string {
  const clientId = (import.meta.env as ImportMetaEnv & { VITE_GOOGLE_CLIENT_ID?: string }).VITE_GOOGLE_CLIENT_ID?.trim();
  if (!clientId) {
    throw new Error('Google Drive is not configured. Add VITE_GOOGLE_CLIENT_ID to the frontend deployment settings.');
  }
  return clientId;
}

async function getDriveAccessToken(interactive = true): Promise<string> {
  if (isNative()) {
    const clientId = googleClientId();
    if (nativeGoogleOAuthClientId !== clientId) {
      await SocialLogin.initialize({ google: { webClientId: clientId, mode: 'online' } });
      nativeGoogleOAuthClientId = clientId;
    }
    const response = await SocialLogin.login({
      provider: 'google',
      options: {
        scopes: [DRIVE_SCOPE],
        ...(!interactive ? {
          style: 'bottom' as const,
          filterByAuthorizedAccounts: true,
          autoSelectEnabled: true,
        } : {}),
      },
    });
    if (response.result.responseType !== 'online' || !response.result.accessToken?.token) {
      throw new Error('Google did not provide permission to access your Drive backups.');
    }
    return response.result.accessToken.token;
  }
  const clientId = googleClientId();
  const tokenClientFactory = window.google?.accounts?.oauth2?.initTokenClient;
  if (!tokenClientFactory) {
    throw new Error('Google sign-in did not load. Check your connection and try again.');
  }
  return new Promise((resolve, reject) => {
    let settled = false;
    const client = tokenClientFactory({
      client_id: clientId,
      scope: DRIVE_SCOPE,
      callback: (response) => {
        if (settled) return;
        settled = true;
        if (response.access_token) resolve(response.access_token);
        else reject(new Error(response.error_description || response.error || 'Google Drive authorization was not completed.'));
      },
      error_callback: (error) => {
        if (settled) return;
        settled = true;
        reject(new Error(error.message || 'Google Drive authorization was closed or blocked.'));
      },
    });
    client.requestAccessToken(interactive ? undefined : { prompt: '' });
  });
}

async function createEncryptedBackup(
  userId: string,
  key: CryptoKey,
  version: typeof PASSWORD_BACKUP_VERSION | typeof RECOVERY_KEY_BACKUP_VERSION,
  salt?: Uint8Array
): Promise<Blob> {
  const chatData = await api<BackupData>('/api/me/backup/data');
  if (chatData.version !== 1 || !Array.isArray(chatData.conversations) || !Array.isArray(chatData.messages)) {
    throw new Error('The server returned invalid backup data.');
  }

  const payload = {
    format: BACKUP_FORMAT,
    version: BACKUP_PAYLOAD_VERSION,
    user_id: userId,
    created_at: new Date().toISOString(),
    key_pair: await exportDeviceKeyPair(),
    chat_data: chatData,
  };
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: asArrayBuffer(iv) },
    key,
    new TextEncoder().encode(JSON.stringify(payload))
  );
  let envelope: BackupEnvelope;
  if (version === PASSWORD_BACKUP_VERSION) {
    if (!salt) throw new Error('Password backup salt is missing.');
    envelope = {
      format: BACKUP_FORMAT,
      version,
      kdf: 'PBKDF2-SHA-256',
      iterations: PBKDF2_ITERATIONS,
      cipher: 'AES-256-GCM',
      salt: toBase64(salt),
      iv: toBase64(iv),
      ciphertext: toBase64(new Uint8Array(ciphertext)),
    };
  } else {
    envelope = {
      format: BACKUP_FORMAT,
      version,
      kdf: 'RAW-AES-256',
      cipher: 'AES-256-GCM',
      iv: toBase64(iv),
      ciphertext: toBase64(new Uint8Array(ciphertext)),
    };
  }
  const backup = new Blob([JSON.stringify(envelope)], { type: 'application/octet-stream' });
  if (backup.size > MAX_BACKUP_BYTES) throw new Error('This backup is larger than the supported 500 MB limit.');
  return backup;
}

async function driveRequest<T>(path: string, token: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, ...init.headers },
  });
  if (!response.ok) {
    const error = await response.json().catch(() => null) as { error?: { message?: string } } | null;
    throw new Error(error?.error?.message || `Google Drive request failed (${response.status}).`);
  }
  return response.json() as Promise<T>;
}

async function uploadEncryptedBackup(token: string, backup: Blob): Promise<GoogleDriveBackup> {
  const metadata = {
    name: `Chatimall backup ${new Date().toISOString().slice(0, 10)}.chatimall`,
    mimeType: 'application/octet-stream',
    appProperties: { chatimallBackup: 'true' },
  };
  const session = await fetch(`${DRIVE_UPLOAD_URL}?uploadType=resumable&fields=id,name,modifiedTime,size`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'X-Upload-Content-Type': 'application/octet-stream',
      'X-Upload-Content-Length': String(backup.size),
    },
    body: JSON.stringify(metadata),
  });
  if (!session.ok) {
    const error = await session.json().catch(() => null) as { error?: { message?: string } } | null;
    throw new Error(error?.error?.message || `Google Drive upload could not be started (${session.status}).`);
  }
  const uploadUrl = session.headers.get('Location');
  if (!uploadUrl) throw new Error('Google Drive did not return an upload URL.');

  const response = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/octet-stream' },
    body: backup,
  });
  if (!response.ok) {
    const error = await response.json().catch(() => null) as { error?: { message?: string } } | null;
    throw new Error(error?.error?.message || `Google Drive upload failed (${response.status}).`);
  }
  return response.json() as Promise<GoogleDriveBackup>;
}

export async function listDriveBackups(): Promise<GoogleDriveBackup[]> {
  const token = await getDriveAccessToken();
  const query = new URLSearchParams({
    q: "appProperties has { key='chatimallBackup' and value='true' } and trashed=false",
    orderBy: 'modifiedTime desc',
    pageSize: '100',
    fields: 'files(id,name,modifiedTime,size)',
  });
  const result = await driveRequest<{ files?: GoogleDriveBackup[] }>(`${DRIVE_FILES_URL}?${query}`, token);
  return result.files ?? [];
}

export async function uploadDriveBackup(password: string, userId: string): Promise<GoogleDriveBackup> {
  validatePassword(password);
  const [token, backup] = await Promise.all([
    getDriveAccessToken(),
    (async () => {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const key = await encryptionKey(password, salt);
      return createEncryptedBackup(userId, key, PASSWORD_BACKUP_VERSION, salt);
    })(),
  ]);
  return uploadEncryptedBackup(token, backup);
}

export async function uploadDriveRecoveryBackup(
  userId: string,
  interactive = true
): Promise<GoogleDriveBackup> {
  const [token, backup] = await Promise.all([
    getDriveAccessToken(interactive),
    (async () => {
      const recoveryKey = await getBackupRecoveryKey(userId);
      if (!recoveryKey) throw new Error('Create a backup recovery key before uploading.');
      const key = await recoveryEncryptionKey(recoveryKey);
      return createEncryptedBackup(userId, key, RECOVERY_KEY_BACKUP_VERSION);
    })(),
  ]);
  return uploadEncryptedBackup(token, backup);
}

export async function maybeCreateScheduledDriveBackup(userId: string): Promise<boolean> {
  if (automaticBackupInFlight.has(userId)) return false;
  automaticBackupInFlight.add(userId);
  try {
    const status = await getAutomaticBackupStatus(userId);
    if (!status.enabled || !status.hasRecoveryKey) return false;
    const now = Date.now();
    if (status.lastSuccess && now - status.lastSuccess < AUTO_BACKUP_INTERVAL_MS) return false;
    const lastAttempt = await secureGetItem(userStorageKey(userId, 'last-attempt'));
    if (lastAttempt && now - Number(lastAttempt) < AUTO_BACKUP_RETRY_MS) return false;

    await secureSetItem(userStorageKey(userId, 'last-attempt'), String(now));
    try {
      await uploadDriveRecoveryBackup(userId, false);
      await recordAutomaticBackupSuccess(userId);
      return true;
    } catch (error) {
      console.warn('Automatic Google Drive backup could not be completed.', error);
      await secureSetItem(
        userStorageKey(userId, 'last-error'),
        error instanceof Error ? error.message : 'Automatic backup failed.'
      );
      throw error;
    }
  } finally {
    automaticBackupInFlight.delete(userId);
  }
}

export async function restoreDriveBackup(fileId: string, passwordOrRecoveryKey: string, userId: string): Promise<void> {
  if (!passwordOrRecoveryKey.trim()) throw new Error('Enter the backup password or recovery key.');
  const token = await getDriveAccessToken();
  const backup = await fetch(`${DRIVE_FILES_URL}/${encodeURIComponent(fileId)}?alt=media`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!backup.ok) throw new Error(`Could not download the Google Drive backup (${backup.status}).`);
  const backupBlob = await backup.blob();
  if (backupBlob.size > MAX_BACKUP_BYTES) throw new Error('This backup file is larger than the supported 500 MB limit.');
  await restoreEncryptedBackup(backupBlob, passwordOrRecoveryKey, userId);
}

export async function restoreEncryptedBackup(file: Blob, passwordOrRecoveryKey: string, userId: string): Promise<void> {
  if (file.size > MAX_BACKUP_BYTES) throw new Error('This backup file is larger than the supported 500 MB limit.');

  let envelope: BackupEnvelope;
  try {
    envelope = JSON.parse(await file.text()) as BackupEnvelope;
  } catch {
    throw new Error('This is not a valid Chatimall backup file.');
  }
  if (
    envelope.format !== BACKUP_FORMAT
    || envelope.cipher !== 'AES-256-GCM'
    || typeof envelope.ciphertext !== 'string'
    || typeof envelope.iv !== 'string'
    || !(
      (envelope.version === PASSWORD_BACKUP_VERSION
        && envelope.kdf === 'PBKDF2-SHA-256'
        && envelope.iterations === PBKDF2_ITERATIONS
        && typeof envelope.salt === 'string')
      || (envelope.version === RECOVERY_KEY_BACKUP_VERSION && envelope.kdf === 'RAW-AES-256')
    )
  ) {
    throw new Error('This backup file is invalid or not supported.');
  }

  let payload: {
    format?: string;
    version?: number;
    user_id?: string;
    key_pair?: { privateKeyJwk: JsonWebKey; publicKeyJwk: JsonWebKey };
    chat_data?: BackupData;
  };
  try {
    let key: CryptoKey;
    if (envelope.kdf === 'PBKDF2-SHA-256') {
      validatePassword(passwordOrRecoveryKey);
      key = await encryptionKey(passwordOrRecoveryKey, fromBase64(envelope.salt!));
    } else {
      key = await recoveryEncryptionKey(passwordOrRecoveryKey);
    }
    const plaintext = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: asArrayBuffer(fromBase64(envelope.iv)) },
      key,
      asArrayBuffer(fromBase64(envelope.ciphertext))
    );
    payload = JSON.parse(new TextDecoder().decode(plaintext));
  } catch {
    throw new Error('Could not decrypt this backup. Check the password or recovery key and try again.');
  }
  if (
    payload.format !== BACKUP_FORMAT
    || payload.version !== BACKUP_PAYLOAD_VERSION
    || payload.user_id !== userId
    || !payload.key_pair
    || payload.chat_data?.version !== 1
  ) {
    throw new Error('This backup is not valid for the signed-in account.');
  }

  await restoreDeviceKeyPair(payload.key_pair);
}
