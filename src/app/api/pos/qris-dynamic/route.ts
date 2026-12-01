import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { orderId, grossAmount, serverKey, isProduction } = body as {
      orderId?: string;
      grossAmount?: number;
      serverKey?: string;
      isProduction?: boolean;
    };

    if (!orderId || !grossAmount || !serverKey) {
      return NextResponse.json(
        { error: 'orderId, grossAmount, dan Midtrans Server Key toko wajib diisi.' },
        { status: 400 }
      );
    }

    const baseUrl = isProduction
      ? 'https://api.midtrans.com/v2/charge'
      : 'https://api.sandbox.midtrans.com/v2/charge';

    const authHeader = Buffer.from(`${serverKey.trim()}:`).toString('base64');

    const res = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Basic ${authHeader}`,
      },
      body: JSON.stringify({
        payment_type: 'qris',
        transaction_details: {
          order_id: orderId,
          gross_amount: Math.round(Number(grossAmount)),
        },
        qris: {
          acquirer: 'gopay',
        },
      }),
    });

    const data = await res.json();
    if (!res.ok || (data.status_code && !['200', '201'].includes(String(data.status_code)))) {
      return NextResponse.json(
        {
          success: false,
          error: data.status_message || 'Gagal membuat QRIS Dinamis Midtrans.',
        },
        { status: 502 }
      );
    }

    const actions: Array<{ name: string; url: string }> = Array.isArray(data.actions) ? data.actions : [];
    const qrAction = actions.find((a) => a.name === 'generate-qr-code' || a.name === 'generate-qr-code-v2');

    return NextResponse.json({
      success: true,
      orderId: data.order_id || orderId,
      transactionId: data.transaction_id,
      transactionStatus: data.transaction_status || 'pending',
      qrUrl: qrAction?.url || null,
      qrString: data.qr_string || null,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
