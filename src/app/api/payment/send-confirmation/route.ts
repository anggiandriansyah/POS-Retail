import { NextRequest, NextResponse } from 'next/server';
import { sendSubscriptionApprovedEmail } from '../../../../lib/email';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { token, orderId, email, ownerName, storeName } = body;
    const targetToken = token || orderId || ('INV-' + Date.now());
    const recipientEmail = email || 'anggiandriansyah17@gmail.com';
    const recipientName = ownerName || 'Owner Toko';
    const store = storeName || 'Toko ALPHOS';

    console.log(`[Send Confirmation] Dispathing email to ${recipientEmail} for store ${store}...`);

    const emailResult = await sendSubscriptionApprovedEmail(
      recipientEmail,
      recipientName,
      store,
      targetToken
    );

    return NextResponse.json({
      success: true,
      message: 'Email aktivasi berhasil dikirim via Resend',
      emailResult,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[Send Confirmation Error]', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
