import type { PublicReceipt, StoreSettings, Transaction, TransactionItem } from '../types/pos';
import { formatDateTime, formatRupiah, STORE_INFO } from './format';

interface BluetoothRemoteGATTCharacteristicLike {
  writeValue: (data: BufferSource) => Promise<void>;
  writeValueWithoutResponse?: (data: BufferSource) => Promise<void>;
}

interface BluetoothRemoteGATTServiceLike {
  getCharacteristics: () => Promise<BluetoothRemoteGATTCharacteristicLike[]>;
}

interface BluetoothRemoteGATTServerLike {
  connect: () => Promise<BluetoothRemoteGATTServerLike>;
  getPrimaryServices: () => Promise<BluetoothRemoteGATTServiceLike[]>;
  disconnect: () => void;
}

interface BluetoothDeviceLike {
  name?: string;
  gatt?: BluetoothRemoteGATTServerLike;
}

interface NavigatorBluetoothLike {
  requestDevice: (options: {
    acceptAllDevices?: boolean;
    optionalServices?: string[];
  }) => Promise<BluetoothDeviceLike>;
}

const PRINTER_SERVICES = [
  '000018f0-0000-1000-8000-00805f9b34fb',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
];

function padLine(left: string, right: string, width = 32): string {
  const maxLeft = Math.max(1, width - right.length - 1);
  const trimmedLeft = left.length > maxLeft ? left.slice(0, maxLeft) : left;
  const spaces = Math.max(1, width - trimmedLeft.length - right.length);
  return `${trimmedLeft}${' '.repeat(spaces)}${right}`;
}

export function buildEscPosReceiptPayload(
  transaction: Transaction | PublicReceipt,
  items: TransactionItem[],
  storeInfo: Partial<StoreSettings> | null | undefined,
  isCashierCopy = false
): Uint8Array {
  const storeName = storeInfo?.store_name?.trim() || STORE_INFO.name;
  const address = storeInfo?.address?.trim() || '';
  const phone = storeInfo?.phone?.trim() || '';
  const footer = storeInfo?.footer_note?.trim() || STORE_INFO.footerNote;
  const line = '-'.repeat(32);

  const totalPcs = items.reduce((sum, i) => sum + (Number(i.qty) || 0), 0);
  const lines: string[] = [];

  if (isCashierCopy) {
    lines.push('*** SALINAN KASIR ***');
    lines.push(`${transaction.invoice_number}`);
    lines.push(`${formatDateTime(transaction.created_at, 'id')} | ${transaction.cashier_name || 'Kasir'}`);
    lines.push(line);
    for (const item of items) {
      lines.push(padLine(`${item.qty}x ${item.product_name}`, formatRupiah(item.subtotal)));
    }
    lines.push(line);
    lines.push(padLine(`TOTAL (${totalPcs} PCS)`, formatRupiah(transaction.total_amount)));
    lines.push(padLine(`LUNAS ${(transaction.payment_method || 'cash').toUpperCase()}`, `Kmb ${formatRupiah(transaction.change_amount)}`));
  } else {
    lines.push(storeName.toUpperCase());
    if (address) lines.push(address);
    if (phone && phone !== '-') lines.push(`WA/Telp: ${phone}`);
    lines.push(line);
    lines.push(padLine('No. Nota', transaction.invoice_number));
    lines.push(padLine('Waktu', formatDateTime(transaction.created_at, 'id')));
    if (transaction.cashier_name) lines.push(padLine('Kasir', transaction.cashier_name));
    lines.push(line);
    for (const item of items) {
      lines.push(item.product_name);
      lines.push(padLine(`${item.qty} x ${formatRupiah(item.price)}`, formatRupiah(item.subtotal)));
    }
    lines.push(line);
    lines.push(padLine('Total Barang', `${items.length} Jenis (${totalPcs} Pcs)`));
    lines.push(padLine('TOTAL BAYAR', formatRupiah(transaction.total_amount)));
    lines.push(padLine('Dibayar', formatRupiah(transaction.cash_received)));
    lines.push(padLine('Kembalian', formatRupiah(transaction.change_amount)));
    lines.push(line);
    lines.push('STATUS: LUNAS');
    lines.push(footer);
  }

  const encoder = new TextEncoder();
  const init = new Uint8Array([0x1b, 0x40]); // ESC @ initialize
  const body = encoder.encode(`${lines.join('\n')}\n\n\n`);
  const cut = new Uint8Array([0x1d, 0x56, 0x42, 0x00]); // GS V B 0 partial cut

  const out = new Uint8Array(init.length + body.length + cut.length);
  out.set(init, 0);
  out.set(body, init.length);
  out.set(cut, init.length + body.length);
  return out;
}

export async function printReceiptViaBluetooth(
  transaction: Transaction | PublicReceipt,
  items: TransactionItem[],
  storeInfo: Partial<StoreSettings> | null | undefined,
  isCashierCopy = false
): Promise<{ ok: boolean; message: string }> {
  if (typeof navigator === 'undefined') {
    return { ok: false, message: 'Web Bluetooth hanya tersedia di browser.' };
  }
  const bt = (navigator as unknown as { bluetooth?: NavigatorBluetoothLike }).bluetooth;
  if (!bt) {
    return {
      ok: false,
      message: 'Browser ini belum mendukung Web Bluetooth. Gunakan Chrome/Edge Android atau Desktop.',
    };
  }

  try {
    const device = await bt.requestDevice({
      acceptAllDevices: true,
      optionalServices: PRINTER_SERVICES,
    });
    if (!device.gatt) {
      return { ok: false, message: 'Perangkat printer tidak mendukung koneksi GATT.' };
    }
    const server = await device.gatt.connect();
    const services = await server.getPrimaryServices();
    let targetChar: BluetoothRemoteGATTCharacteristicLike | null = null;
    for (const svc of services) {
      const chars = await svc.getCharacteristics();
      if (chars.length > 0) {
        targetChar = chars[0];
        break;
      }
    }
    if (!targetChar) {
      server.disconnect();
      return { ok: false, message: 'Characteristic printer thermal tidak ditemukan.' };
    }

    const payload = buildEscPosReceiptPayload(transaction, items, storeInfo, isCashierCopy);
    const chunkSize = 100;
    for (let i = 0; i < payload.length; i += chunkSize) {
      const slice = payload.slice(i, i + chunkSize);
      if (targetChar.writeValueWithoutResponse) {
        await targetChar.writeValueWithoutResponse(slice);
      } else {
        await targetChar.writeValue(slice);
      }
    }
    server.disconnect();
    return {
      ok: true,
      message: `Berhasil mencetak ${isCashierCopy ? 'Salinan Kasir' : 'Struk'} ke ${device.name || 'Printer Bluetooth'}.`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Gagal terhubung ke printer Bluetooth.',
    };
  }
}
