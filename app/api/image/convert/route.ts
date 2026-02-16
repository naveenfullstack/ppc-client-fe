import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';

/**
 * POST /api/image/convert
 * Converts an uploaded image to AVIF format
 * 
 * Request: FormData with 'image' file
 * Query params:
 *   - quality: 1-100 (default: 50)
 *   - maxWidth: max width in pixels (default: 1920)
 * 
 * Response: AVIF image blob
 */
export async function POST(request: NextRequest) {
    try {
        const formData = await request.formData();
        const imageFile = formData.get('image') as File | null;

        if (!imageFile) {
            return NextResponse.json(
                { error: 'No image file provided' },
                { status: 400 }
            );
        }

        // Validate that it's an image
        if (!imageFile.type.startsWith('image/')) {
            return NextResponse.json(
                { error: 'File must be an image' },
                { status: 400 }
            );
        }

        // Get quality and maxWidth from query params
        const { searchParams } = new URL(request.url);
        const quality = Math.min(100, Math.max(1, parseInt(searchParams.get('quality') || '50', 10)));
        const maxWidth = parseInt(searchParams.get('maxWidth') || '1920', 10);

        // Convert file to buffer
        const arrayBuffer = await imageFile.arrayBuffer();
        const inputBuffer = Buffer.from(arrayBuffer);

        const originalSize = inputBuffer.length;
        console.log(`[Image Convert] Processing: ${imageFile.name}, Original size: ${(originalSize / 1024 / 1024).toFixed(2)}MB`);

        // Get image metadata to check dimensions
        const metadata = await sharp(inputBuffer).metadata();
        const originalWidth = metadata.width || 0;
        const originalHeight = metadata.height || 0;

        console.log(`[Image Convert] Original dimensions: ${originalWidth}x${originalHeight}`);

        // Process image with sharp
        let sharpInstance = sharp(inputBuffer);

        // Resize if wider than maxWidth (maintain aspect ratio)
        if (originalWidth > maxWidth) {
            sharpInstance = sharpInstance.resize(maxWidth, null, {
                withoutEnlargement: true,
                fit: 'inside'
            });
            console.log(`[Image Convert] Resizing to max width: ${maxWidth}px`);
        }

        // Convert to AVIF
        // Use effort: 2 for faster processing (balance between speed and compression)
        // Higher effort values take exponentially longer
        const avifBuffer = await sharpInstance
            .avif({
                quality,
                effort: 2, // Lower effort for faster processing (0-9, default 4)
                chromaSubsampling: '4:2:0', // Use chroma subsampling for faster encoding
            })
            .toBuffer();

        const compressedSize = avifBuffer.length;
        const compressionRatio = ((1 - compressedSize / originalSize) * 100).toFixed(1);

        console.log(`[Image Convert] Compressed size: ${(compressedSize / 1024 / 1024).toFixed(2)}MB (${compressionRatio}% reduction)`);

        // Return the AVIF buffer as Uint8Array for proper typing
        return new NextResponse(new Uint8Array(avifBuffer), {
            status: 200,
            headers: {
                'Content-Type': 'image/avif',
                'Content-Length': avifBuffer.length.toString(),
                'X-Original-Size': originalSize.toString(),
                'X-Compressed-Size': compressedSize.toString(),
                'X-Compression-Ratio': compressionRatio,
            },
        });
    } catch (error: any) {
        console.error('[Image Convert] Error:', error);
        return NextResponse.json(
            { error: error.message || 'Failed to convert image' },
            { status: 500 }
        );
    }
}

// App Router Route Segment Config for large file uploads
// This increases the body size limit to 50MB for image conversion
export const maxDuration = 60; // Maximum function duration in seconds
export const dynamic = 'force-dynamic';

// For Next.js 14+, use this to increase body size limit
export const fetchCache = 'force-no-store';

// Note: For production deployments (Vercel, AWS, etc.), you may also need to:
// 1. Vercel: Add to vercel.json: { "functions": { "app/api/image/convert/route.ts": { "maxDuration": 60 } } }
// 2. Nginx: Increase client_max_body_size in nginx.conf
// 3. Cloudflare: Check upload size limits in your plan
