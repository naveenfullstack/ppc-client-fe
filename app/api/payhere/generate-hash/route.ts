import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { merchant_id, order_id, amount, currency } = body;

        // Get merchant secret from environment
        const merchant_secret = process.env.NEXT_PUBLIC_PAYHERE_MERCHANT_SECRET;

        if (!merchant_secret) {
            return NextResponse.json(
                { error: 'Merchant secret not configured' },
                { status: 500 }
            );
        }

        // Format amount to 2 decimal places
        const payhere_amount = parseFloat(amount).toFixed(2);
        const payhere_currency = currency || 'LKR';

        // Generate hash: MD5(merchant_id + order_id + amount + currency + MD5(merchant_secret).toUpperCase()).toUpperCase()
        // Note: status_code is NOT used for payment request hash, only for notification verification
        const merchant_secret_hash = crypto
            .createHash('md5')
            .update(merchant_secret)
            .digest('hex')
            .toUpperCase();

        const hash_string = merchant_id + order_id + payhere_amount + payhere_currency + merchant_secret_hash;
        
        const hash = crypto
            .createHash('md5')
            .update(hash_string)
            .digest('hex')
            .toUpperCase();

        return NextResponse.json({ hash, order_id, amount: payhere_amount });

    } catch (error: any) {
        console.error('Hash generation error:', error);
        return NextResponse.json(
            { error: 'Failed to generate hash', details: error.message },
            { status: 500 }
        );
    }
}
