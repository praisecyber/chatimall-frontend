import { AccessControl, NativeBiometric } from '@capgo/capacitor-native-biometric';
import { Capacitor } from '@capacitor/core';

const WEB_DB = 'chatimall-secure-storage';
const WEB_KEY_ID = 'master';

let webDatabasePromise: Promise<IDBDatabase> | null = null;

function openWebDatabase(): Promise<IDBDatabase> {
    if (!webDatabasePromise) {
        webDatabasePromise = new Promise<IDBDatabase>((resolve, reject) => {
            const request = indexedDB.open(WEB_DB, 1);
            request.onupgradeneeded = () => {
                const database = request.result;
                if (!database.objectStoreNames.contains('keys')) database.createObjectStore('keys', { keyPath: 'id' });
                if (!database.objectStoreNames.contains('values')) database.createObjectStore('values', { keyPath: 'id' });
            };
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
        webDatabasePromise.catch(() => { webDatabasePromise = null; });
    }
    return webDatabasePromise;
}

/**
 * The master key wraps every stored value, so exactly one of it may ever exist. If two callers each
 * generated their own, whichever write landed second would make everything the other one stored
 * permanently unreadable — which shows up as the app "forgetting" the device encryption key and
 * every message reading "Unable to decrypt this message." The check and the insert therefore run
 * inside a single read-write transaction, which IndexedDB serialises.
 */
async function createWebStorageKey(database: IDBDatabase): Promise<CryptoKey> {
    const candidate = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    return new Promise<CryptoKey>((resolve, reject) => {
        const store = database.transaction('keys', 'readwrite').objectStore('keys');
        const request = store.get(WEB_KEY_ID);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            const existing = (request.result as { key?: CryptoKey } | undefined)?.key;
            if (existing) {
                resolve(existing);
                return;
            }
            const put = store.put({ id: WEB_KEY_ID, key: candidate });
            put.onsuccess = () => resolve(candidate);
            put.onerror = () => reject(put.error);
        };
    });
}

let webStorageKeyPromise: Promise<CryptoKey> | null = null;

function webStorageKey(database: IDBDatabase): Promise<CryptoKey> {
    if (!webStorageKeyPromise) {
        webStorageKeyPromise = new Promise<CryptoKey | undefined>((resolve, reject) => {
            const request = database.transaction('keys', 'readonly').objectStore('keys').get(WEB_KEY_ID);
            request.onsuccess = () => resolve((request.result as { key?: CryptoKey } | undefined)?.key);
            request.onerror = () => reject(request.error);
        })
            .then((existing) => existing ?? createWebStorageKey(database));
        webStorageKeyPromise.catch(() => { webStorageKeyPromise = null; });
    }
    return webStorageKeyPromise;
}

function requireNativeSecureStorage(): void {
    if (!Capacitor.isNativePlatform()) throw new Error('Secure device storage is available in the installed app.');
}

export async function secureSetItem(key: string, value: string): Promise<void> {
    if (Capacitor.isNativePlatform()) {
        await NativeBiometric.setData({ key: `chatimall.${key}`, value });
        return;
    }
    const database = await openWebDatabase();
    const storageKey = await webStorageKey(database);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, storageKey, new TextEncoder().encode(value));
    await new Promise<void>((resolve, reject) => {
        const request = database.transaction('values', 'readwrite').objectStore('values').put({
            id: key,
            iv: iv.buffer,
            encrypted,
        });
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
    });
}

export async function secureGetItem(key: string): Promise<string | null> {
    if (!Capacitor.isNativePlatform()) {
        if (typeof indexedDB === 'undefined') return null;
        try {
            const database = await openWebDatabase();
            const record = await new Promise<{ iv: ArrayBuffer; encrypted: ArrayBuffer } | undefined>((resolve, reject) => {
                const request = database.transaction('values', 'readonly').objectStore('values').get(key);
                request.onsuccess = () => resolve(request.result);
                request.onerror = () => reject(request.error);
            });
            if (!record) return null;
            const storageKey = await webStorageKey(database);
            const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: record.iv }, storageKey, record.encrypted);
            return new TextDecoder().decode(decrypted);
        } catch {
            return null;
        }
    }
    try {
        const result = await NativeBiometric.getData({ key: `chatimall.${key}` });
        return result.value;
    } catch {
        return null;
    }
}

export async function secureSetProtectedItem(key: string, value: string): Promise<void> {
    requireNativeSecureStorage();
    await NativeBiometric.setData({
        key: `chatimall.${key}`,
        value,
        accessControl: AccessControl.BIOMETRY_ANY,
        title: 'Protect Chatimall key',
    });
}

export async function secureGetProtectedItem(key: string, reason: string): Promise<string | null> {
    requireNativeSecureStorage();
    try {
        const result = await NativeBiometric.getSecureData({
            key: `chatimall.${key}`,
            reason,
            title: 'Unlock Chatimall key',
        });
        return result.value;
    } catch {
        return null;
    }
}

