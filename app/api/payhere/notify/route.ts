import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        
        // PayHere sends these parameters
        const {
            merchant_id,
            order_id,
            payhere_amount,
            payhere_currency,
            status_code,
            md5sig
        } = body;

        const merchant_secret = process.env.NEXT_PUBLIC_PAYHERE_MERCHANT_SECRET;

        if (!merchant_secret) {
            return NextResponse.json(
                { error: 'Merchant secret not configured' },
                { status: 500 }
            );
        }

        // Verify hash
        const merchant_secret_hash = crypto
            .createHash('md5')
            .update(merchant_secret)
            .digest('hex')
            .toUpperCase();

        const local_hash_string = merchant_id + order_id + payhere_amount + payhere_currency + status_code + merchant_secret_hash;
        
        const local_hash = crypto
            .createHash('md5')
            .update(local_hash_string)
            .digest('hex')
            .toUpperCase();

        if (local_hash === md5sig) {
            // Payment verified
            console.log('Payment verified for order:', order_id);
            console.log('Status code:', status_code);
            // Status code 2 means success
            
            // TODO: Create workspace here after payment verification
            
            return NextResponse.json({ status: 'success' });
        } else {
            console.error('Payment verification failed for order:', order_id);
            return NextResponse.json(
                { error: 'Hash verification failed' },
                { status: 400 }
            );
        }

    } catch (error: any) {
        console.error('Payment notification error:', error);
        return NextResponse.json(
            { error: 'Failed to process notification', details: error.message },
            { status: 500 }
        );
    }
}
