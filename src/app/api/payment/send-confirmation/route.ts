import { NextRequest, NextResponse } from 'next/server';
import { sendSubscriptionApprovedEmail } from '../../../../lib/email';

export async function POST(req: NextRequest) {
  try {
    const isProd = process.env.NODE_ENV === 'production' && process.env.NEXT_PUBLIC_APP_ENV !== 'development';
    if (isProd && process.env.ENABLE_TRANSACTIONAL_EMAIL !== 'true') {
      return NextResponse.json({ skipped: true, message: 'Email feature is held for production' }, { status: 200 });
    }

    const body = await req.json();
    const { token, orderId, email, ownerName, storeName } = body;
    const targetToken = token || orderId || ('INV-' + Date.now());
    const recipientEmail = email ? String(email).trim() : '';

    if (!recipientEmail) {
      return NextResponse.json({ skipped: true, message: 'Recipient email is missing' }, { status: 200 });
    }

    const recipientName = ownerName || 'Owner Toko';
    const store = storeName || 'Toko ALPHOS';

    console.log(`[Send Confirmation] Dispatching email to ${recipientEmail} for store ${store}...`);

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
