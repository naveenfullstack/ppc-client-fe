import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
    try {
        const { url } = await request.json();

        if (!url) {
            return NextResponse.json(
                { error: 'URL is required' },
                { status: 400 }
            );
        }

        // Fetch the file from the URL server-side (bypasses CORS)
        const response = await fetch(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
            },
        });

        if (!response.ok) {
            return NextResponse.json(
                { error: `Failed to fetch file: ${response.statusText}` },
                { status: response.status }
            );
        }

        // Get the file as a blob
        const blob = await response.blob();
        
        // Extract filename from URL or Content-Disposition header
        let filename = 'download';
        const contentDisposition = response.headers.get('content-disposition');
        if (contentDisposition) {
            const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
            if (filenameMatch && filenameMatch[1]) {
                filename = filenameMatch[1].replace(/['"]/g, '');
            }
        } else {
            const urlPath = new URL(url).pathname;
            const urlFilename = urlPath.split('/').pop();
            if (urlFilename) {
                filename = decodeURIComponent(urlFilename);
            }
        }

        // Get content type
        const contentType = response.headers.get('content-type') || 'application/octet-stream';

        // Convert blob to base64 for transfer
        const arrayBuffer = await blob.arrayBuffer();
        const base64 = Buffer.from(arrayBuffer).toString('base64');

        return NextResponse.json({
            success: true,
            data: base64,
            filename: filename,
            contentType: contentType,
            size: blob.size,
        });

    } catch (error: any) {
        console.error('Error fetching URL:', error);
        return NextResponse.json(
            { error: error.message || 'Failed to fetch file from URL' },
            { status: 500 }
        );
    }
}
