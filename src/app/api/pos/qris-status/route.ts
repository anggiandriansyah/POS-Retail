import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { orderId, serverKey, isProduction } = body as {
      orderId?: string;
      serverKey?: string;
      isProduction?: boolean;
    };

    if (!orderId || !serverKey) {
      return NextResponse.json(
        { error: 'orderId dan Midtrans Server Key toko wajib diisi.' },
        { status: 400 }
      );
    }

    const statusUrl = isProduction
      ? `https://api.midtrans.com/v2/${encodeURIComponent(orderId)}/status`
      : `https://api.sandbox.midtrans.com/v2/${encodeURIComponent(orderId)}/status`;

    const authHeader = Buffer.from(`${serverKey.trim()}:`).toString('base64');
    const res = await fetch(statusUrl, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: `Basic ${authHeader}`,
      },
    });

    const data = await res.json();
    const txStatus = String(data.transaction_status || 'pending').toLowerCase();
    const isPaid = txStatus === 'settlement' || txStatus === 'capture';

    return NextResponse.json({
      success: true,
      orderId,
      transactionStatus: txStatus,
      isPaid,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
