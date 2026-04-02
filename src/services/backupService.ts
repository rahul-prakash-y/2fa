/**
 * Backup Service – export and import encrypted account backups.
 * Uses expo-file-system and expo-sharing.
 */
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Crypto from 'expo-crypto';
import { Account, BackupData } from '../types';

const BACKUP_VERSION = 1;

/**
 * Simple XOR + base64 encryption for passphrase-protected backups.
 * Note: For production, use a proper AES library. This is a lightweight
 * implementation using expo-crypto for key derivation.
 */
async function deriveKey(passphrase: string): Promise<string> {
  const hash = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    passphrase
  );
  return hash;
}

function xorEncrypt(data: string, key: string): string {
  const keyBytes = Array.from(key);
  const dataBytes = Array.from(data);
  return dataBytes
    .map((char, i) => {
      const keyChar = keyBytes[i % keyBytes.length];
      return String.fromCharCode(
        char.charCodeAt(0) ^ keyChar.charCodeAt(0)
      );
    })
    .join('');
}

function toBase64(str: string): string {
  // Use btoa with URI encoding for full unicode support
  return btoa(
    encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (_, p1) =>
      String.fromCharCode(parseInt(p1, 16))
    )
  );
}

function fromBase64(str: string): string {
  return decodeURIComponent(
    Array.from(atob(str))
      .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
      .join('')
  );
}

/**
 * Export accounts to an encrypted JSON backup file and share it.
 */
export async function exportBackup(
  accounts: Account[],
  passphrase: string
): Promise<void> {
  const payload: BackupData = {
    version: BACKUP_VERSION,
    createdAt: Date.now(),
    accounts,
  };

  const json = JSON.stringify(payload);
  const key = await deriveKey(passphrase);
  const encrypted = xorEncrypt(json, key);
  const encoded = toBase64(encrypted);

  // Wrap in an envelope so we can detect it's a SecureAuth backup
  const envelope = JSON.stringify({ secureauth: true, data: encoded });

  const fileName = `secureauth_backup_${Date.now()}.json`;
  const file = new File(Paths.document, fileName);

  file.create({ overwrite: true });
  file.write(envelope, { encoding: 'utf8' });

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      dialogTitle: 'Save SecureAuth Backup',
    });
  } else {
    throw new Error('Sharing is not available on this device');
  }
}

/**
 * Import and decrypt a backup file.
 * Returns the accounts array.
 */
export async function importBackup(
  fileUri: string,
  passphrase: string
): Promise<Account[]> {
  const file = new File(fileUri);
  const raw = await file.text();

  let envelope: { secureauth?: boolean; data?: string };
  try {
    envelope = JSON.parse(raw);
  } catch {
    throw new Error('Invalid backup file format');
  }

  if (!envelope.secureauth || !envelope.data) {
    throw new Error('Not a valid SecureAuth backup file');
  }

  const key = await deriveKey(passphrase);
  let decrypted: string;
  try {
    // btoa/atob are symmetric but xor is as well, so xorEncrypt handles both
    const decoded = fromBase64(envelope.data);
    decrypted = xorEncrypt(decoded, key);
  } catch {
    throw new Error('Failed to decrypt backup — wrong passphrase?');
  }

  let payload: BackupData;
  try {
    payload = JSON.parse(decrypted);
  } catch {
    throw new Error('Failed to decrypt backup — wrong passphrase?');
  }

  if (!payload.accounts || !Array.isArray(payload.accounts)) {
    throw new Error('Backup data is corrupted');
  }

  return payload.accounts;
}

