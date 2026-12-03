/**
 * ALPHOS PocketScanner (Epik 9):
 * Wireless mobile barcode gun protocol over Supabase Realtime Broadcast
 * (and same-origin BroadcastChannel fallback for local testing).
 */

export const POCKET_SCANNER_CHANNEL_PREFIX = 'alphos-pocket-scanner-';

export interface PocketScanPayload {
  barcode: string;
  scannedAt: string;
  deviceLabel?: string;
}

export interface PocketScanAckPayload {
  barcode: string;
  found: boolean;
  productName?: string;
  price?: number;
}

export function generateScannerPairingCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function getPocketScannerTopic(code: string): string {
  const clean = code.replace(/\D/g, '').slice(0, 6);
  return `${POCKET_SCANNER_CHANNEL_PREFIX}${clean}`;
}
