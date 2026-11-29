import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

describe('Single Device Policy & Session Enforcer', () => {
  it('ERROR_CONCURRENT_LOGIN has exact approved redaksional', async () => {
    // Dynamic import to verify session module
    const { ERROR_CONCURRENT_LOGIN } = await import('../src/utils/session.ts');
    assert.equal(
      ERROR_CONCURRENT_LOGIN,
      'Akun sedang aktif digunakan di perangkat lain. Silakan keluar dari perangkat tersebut terlebih dahulu atau hubungi Owner.'
    );
  });

  it('ERROR_SESSION_EXPIRED has exact approved redaksional', async () => {
    const { ERROR_SESSION_EXPIRED } = await import('../src/utils/session.ts');
    assert.equal(
      ERROR_SESSION_EXPIRED,
      'Sesi Anda telah berakhir. Silakan login kembali.'
    );
  });

  it('heartbeat interval is set to 2 minutes (120,000 ms)', async () => {
    const { HEARTBEAT_INTERVAL_MS } = await import('../src/utils/session.ts');
    assert.equal(HEARTBEAT_INTERVAL_MS, 2 * 60 * 1000);
  });

  it('inactivity timeout is set to 30 minutes (1,800,000 ms)', async () => {
    const { INACTIVITY_TIMEOUT_MS } = await import('../src/utils/session.ts');
    assert.equal(INACTIVITY_TIMEOUT_MS, 30 * 60 * 1000);
  });
});
