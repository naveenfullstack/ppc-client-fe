import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getUser } from "./auth";
import { ACTIVE_ENV } from "@/shared/config/api";

export interface S3UploadOptions {
    onProgress?: (progress: number) => void;
    onError?: (error: Error) => void;
    onSuccess?: (assetId: string, s3Url: string) => void;
    workspaceId?: string;
    folderId?: string | null;
    useClientBucket?: boolean; // If true, uses NEXT_PUBLIC_S3_BUCKET_NAME_CLIENT
    usePrivateBucket?: boolean; // If true, uses NEXT_PUBLIC_S3_BUCKET_NAME_CLIENT_PRIVATE
}

export interface S3UploadResult {
    success: boolean;
    assetId?: string;
    s3Url?: string;
    error?: string;
}

/**
 * Uploads a file to S3 (supports both default and client media buckets) and returns the assetId
 * @param file - The file to upload
 * @param options - Optional callbacks and metadata for progress, error, success, and workspace info
 * @returns Promise with upload result containing assetId or error
 */
export async function uploadToS3(
    file: File,
    options?: S3UploadOptions
): Promise<S3UploadResult> {
    try {
        const user = getUser();
        const userId = user?.userId || 'anonymous';

        // Determine which bucket to use
        let baseBucketName;
        if (options?.usePrivateBucket) {
            baseBucketName = process.env.NEXT_PUBLIC_S3_BUCKET_NAME_CLIENT_PRIVATE;
        } else if (options?.useClientBucket) {
            baseBucketName = process.env.NEXT_PUBLIC_S3_BUCKET_NAME_CLIENT;
        } else {
            baseBucketName = process.env.NEXT_PUBLIC_S3_BUCKET_NAME;
        }

        const bucketName = `${baseBucketName}-${ACTIVE_ENV}-${process.env.NEXT_PUBLIC_AWS_ID}`;

        // Remove spaces and special characters from filename
        const sanitizedFileName = file.name.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9.-]/g, '');
        const assetId = `${Date.now()}-${sanitizedFileName.split('.')[0]}`;
        const fileExtension = sanitizedFileName.split('.').pop();

        // Organize by workspace: {workspaceId}/{assetId}.{extension}
        const workspaceFolder = options?.workspaceId || 'default-workspace';
        const fileName = `${workspaceFolder}/${assetId}.${fileExtension}`;

        console.log('Uploading to bucket:', bucketName);
        console.log('File name:', fileName);
        console.log('User ID:', userId);
        console.log('Workspace ID:', options?.workspaceId || 'not provided');
        console.log('Folder ID:', options?.folderId || 'root');
        console.log('File size:', file.size, 'bytes');
        console.log('File type:', file.type);

        // Calculate progress speed based on file size
        const fileSizeInMB = file.size / (1024 * 1024);
        let initialSpeed = 50; // milliseconds between updates for 0-60%
        let finalSpeed = 100; // milliseconds between updates for 60-95%
        let maxProgress = 95; // Stop at 95% instead of 99% for large files

        if (fileSizeInMB < 0.5) {
            // Very small files (< 500KB) - fast progress
            initialSpeed = 30;
            finalSpeed = 50;
            maxProgress = 98;
        } else if (fileSizeInMB < 2) {
            // Small files (500KB - 2MB) - normal progress
            initialSpeed = 50;
            finalSpeed = 100;
            maxProgress = 97;
        } else if (fileSizeInMB < 5) {
            // Medium files (2MB - 5MB) - slower progress
            initialSpeed = 80;
            finalSpeed = 150;
            maxProgress = 95;
        } else {
            // Large files (5MB - 10MB) - much slower progress
            initialSpeed = 120;
            finalSpeed = 250;
            maxProgress = 90;
        }

        console.log(`File size: ${fileSizeInMB.toFixed(2)}MB, Progress speeds: ${initialSpeed}ms / ${finalSpeed}ms, Max: ${maxProgress}%`);

        const s3Client = new S3Client({
            region: process.env.NEXT_PUBLIC_AWS_DEFAULT_REGION || 'us-east-1',
            credentials: {
                accessKeyId: process.env.NEXT_PUBLIC_AWS_ACCESS_KEY_ID || '',
                secretAccessKey: process.env.NEXT_PUBLIC_AWS_SECRET_ACCESS_KEY || ''
            },
            forcePathStyle: false,
        });

        const fileBuffer = await file.arrayBuffer();

        // Generate S3 URL
        const region = process.env.NEXT_PUBLIC_AWS_DEFAULT_REGION || 'us-east-1';
        const s3Url = `https://${bucketName}.s3.${region}.amazonaws.com/${fileName}`;

        // Build metadata object
        const metadata: Record<string, string> = {
            'assetid': assetId,
            's3url': s3Url,
            'filename': sanitizedFileName,
            'filesize': file.size.toString(),
            'filetype': file.type,
            'uploadedby': userId,
            'uploadedat': new Date().toISOString()
        };

        // Add optional metadata
        if (options?.workspaceId) {
            metadata['workspaceid'] = options.workspaceId;
        }

        // Add folderid as string (empty string for root, or the actual folderId)
        metadata['folderid'] = options?.folderId || '';

        console.log('=== S3 Upload Metadata ===');
        console.log('Full metadata object:', JSON.stringify(metadata, null, 2));
        console.log('Folder ID value:', metadata['folderid']);
        console.log('========================');

        // Smooth progress animation from 0 to 60%
        let currentProgress = 0;
        const progressTo60 = setInterval(() => {
            if (currentProgress >= 60) {
                clearInterval(progressTo60);
                return;
            }
            currentProgress += 2;
            options?.onProgress?.(currentProgress);
        }, initialSpeed);

        const command = new PutObjectCommand({
            Bucket: bucketName,
            Key: fileName,
            Body: new Uint8Array(fileBuffer),
            ContentType: file.type,
            Metadata: metadata
        });

        // Start upload and smooth progress from 60 to maxProgress%
        const uploadPromise = s3Client.send(command);

        const progressToMax = setInterval(() => {
            if (currentProgress >= maxProgress) {
                clearInterval(progressToMax);
                return;
            }
            currentProgress += 1;
            options?.onProgress?.(currentProgress);
        }, finalSpeed);

        // Wait for upload to complete
        await uploadPromise;

        // Clear any remaining intervals and set to 100%
        clearInterval(progressTo60);
        clearInterval(progressToMax);
        currentProgress = 100;
        options?.onProgress?.(100);

        // Extract assetId from fileName (format: assets/{assetId}.{extension})
        const extractedAssetId = fileName.split('/')[1].split('.')[0];

        console.log('Upload successful, assetId:', extractedAssetId);
        console.log('S3 URL:', s3Url);

        options?.onSuccess?.(extractedAssetId, s3Url);

        return {
            success: true,
            assetId: extractedAssetId,
            s3Url: s3Url
        };
    } catch (error: any) {
        console.error("Error uploading file to S3:", error);
        console.error("Error details:", {
            message: error.message,
            code: error.code,
            statusCode: error.$metadata?.httpStatusCode,
        });

        const errorMessage = error.message || error.code || "Unknown error";
        options?.onError?.(error);

        return {
            success: false,
            error: errorMessage
        };
    }
}

/**
 * Validates file before upload
 * @param file - The file to validate
 * @param options - Optional validation options
 * @returns Validation result with error message if invalid
 */
export function validateFile(
    file: File,
    options?: {
        allowedTypes?: string[];
        maxSizeMB?: number;
    }
): { valid: boolean; error?: string } {
    const allowedTypes = options?.allowedTypes || [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/svg+xml',
        'image/gif',
        'image/webp',
        'image/bmp',
        'video/mp4',
        'video/mpeg',
        'video/quicktime',
        'video/x-msvideo',
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'application/zip',
        'application/x-zip-compressed',
        'application/x-rar-compressed',
        'application/x-7z-compressed',
        'application/x-tar',
        'application/gzip',
        'text/plain',
        'text/html',
        'text/css',
        'text/javascript',
        'application/javascript',
        'application/json',
        'application/xml',
        'text/xml'
    ];

    const maxSizeMB = options?.maxSizeMB || 100; // 100MB for media files
    const maxSizeBytes = maxSizeMB * 1024 * 1024;

    // Check file type
    if (!allowedTypes.includes(file.type)) {
        return {
            valid: false,
            error: `Invalid file type. Please upload images, videos, documents, or archive files.`
        };
    }

    // Check file size
    if (file.size > maxSizeBytes) {
        return {
            valid: false,
            error: `File size exceeds ${maxSizeMB}MB. Please choose a smaller file.`
        };
    }

    return { valid: true };
}

/**
 * Generate a signed URL for downloading/viewing an S3 object
 * @param s3Url - The full S3 URL (e.g., https://bucket.s3.region.amazonaws.com/path/to/file)
 * @param expiresIn - URL expiration time in seconds (default: 900 = 15 minutes)
 * @param useClientBucket - Whether to use the client media bucket
 * @param usePrivateBucket - Whether to use the private client media bucket
 * @returns Promise with signed URL or error
 */
export async function generateSignedUrl(
    s3Url: string,
    expiresIn: number = 900, // 15 minutes in seconds
    useClientBucket: boolean = false,
    usePrivateBucket: boolean = false
): Promise<{ success: boolean; signedUrl?: string; error?: string }> {
    try {
        // Parse the S3 URL to extract bucket and key
        const url = new URL(s3Url);
        const pathParts = url.pathname.split('/').filter(part => part);
        const key = pathParts.join('/');

        let baseBucketName;
        if (usePrivateBucket) {
            baseBucketName = process.env.NEXT_PUBLIC_S3_BUCKET_NAME_CLIENT_PRIVATE;
        } else if (useClientBucket) {
            baseBucketName = process.env.NEXT_PUBLIC_S3_BUCKET_NAME_CLIENT;
        } else {
            baseBucketName = process.env.NEXT_PUBLIC_S3_BUCKET_NAME;
        }

        const bucketName = `${baseBucketName}-${ACTIVE_ENV}-${process.env.NEXT_PUBLIC_AWS_ID}`;

        const s3Client = new S3Client({
            region: process.env.NEXT_PUBLIC_AWS_DEFAULT_REGION,
            credentials: {
                accessKeyId: process.env.NEXT_PUBLIC_AWS_ACCESS_KEY_ID!,
                secretAccessKey: process.env.NEXT_PUBLIC_AWS_SECRET_ACCESS_KEY!,
            },
        });

        const command = new GetObjectCommand({
            Bucket: bucketName,
            Key: key,
        });

        const signedUrl = await getSignedUrl(s3Client, command, { expiresIn });

        return {
            success: true,
            signedUrl,
        };
    } catch (error: any) {
        console.error('Error generating signed URL:', error);
        return {
            success: false,
            error: error.message || 'Failed to generate signed URL',
        };
    }
}

/**
 * Delete a file from S3
 * @param s3KeyOrAssetId - Either the full S3 key or the asset ID (timestamp-filename format without extension)
 * @param workspaceId - The workspace ID where the file is stored (optional if using full s3Key)
 * @param fileExtension - The file extension (e.g., 'pdf', 'jpg', 'png') (optional if using full s3Key)
 * @param useClientBucket - Whether to use the client media bucket (default: true)
 * @param usePrivateBucket - Whether to use the private client media bucket (default: false)
 * @returns Promise with deletion result
 */
export async function deleteFromS3(
    s3KeyOrAssetId: string,
    workspaceId: string,
    fileExtension: string,
    useClientBucket: boolean = true,
    usePrivateBucket: boolean = false
): Promise<{ success: boolean; error?: string }> {
    try {
        // Determine which bucket to use
        let baseBucketName;
        if (usePrivateBucket) {
            baseBucketName = process.env.NEXT_PUBLIC_S3_BUCKET_NAME_CLIENT_PRIVATE;
        } else if (useClientBucket) {
            baseBucketName = process.env.NEXT_PUBLIC_S3_BUCKET_NAME_CLIENT;
        } else {
            baseBucketName = process.env.NEXT_PUBLIC_S3_BUCKET_NAME;
        }

        const bucketName = `${baseBucketName}-${ACTIVE_ENV}-${process.env.NEXT_PUBLIC_AWS_ID}`;

        // Use s3Key directly if it contains '/', otherwise construct it
        const key = s3KeyOrAssetId.includes('/')
            ? s3KeyOrAssetId
            : `${workspaceId}/${s3KeyOrAssetId}.${fileExtension}`;

        console.log('Deleting from bucket:', bucketName);
        console.log('File key:', key);

        const s3Client = new S3Client({
            region: process.env.NEXT_PUBLIC_AWS_DEFAULT_REGION || 'us-east-1',
            credentials: {
                accessKeyId: process.env.NEXT_PUBLIC_AWS_ACCESS_KEY_ID || '',
                secretAccessKey: process.env.NEXT_PUBLIC_AWS_SECRET_ACCESS_KEY || ''
            },
            forcePathStyle: false,
        });

        const command = new DeleteObjectCommand({
            Bucket: bucketName,
            Key: key,
        });

        await s3Client.send(command);

        console.log('Delete successful for:', key);

        return {
            success: true,
        };
    } catch (error: any) {
        console.error("Error deleting file from S3:", error);
        console.error("Error details:", {
            message: error.message,
            code: error.code,
            statusCode: error.$metadata?.httpStatusCode,
        });

        return {
            success: false,
            error: error.message || error.code || "Failed to delete file",
        };
    }
}

/**
 * Preview asset interface for optimized versions
 */
export interface PreviewAsset {
    s3Url: string;
    s3Key: string;
    fileType: string;
    assetId: string;
    size: number;
}

export interface S3UploadWithPreviewResult extends S3UploadResult {
    preview?: PreviewAsset[];
}

/**
 * Check if a file is an image that can be converted to AVIF
 */
export function isConvertibleImage(file: File): boolean {
    const convertibleTypes = [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/webp',
        'image/tiff',
        'image/bmp',
        'image/avif'
    ];
    return convertibleTypes.includes(file.type.toLowerCase());
}

/**
 * Compress an image on the client-side using Canvas API before sending to server
 * This helps avoid CloudFront 413 errors for large images
 * @param file - The image file to compress
 * @param maxWidth - Maximum width (default: 1920)
 * @param quality - JPEG quality 0-1 (default: 0.8)
 * @param targetSizeMB - Target size in MB (optional, will reduce quality until reached)
 * @returns Promise with compressed blob or original file if compression fails
 */
export async function compressImageClientSide(
    file: File,
    maxWidth: number = 1920,
    quality: number = 0.8,
    targetSizeMB?: number
): Promise<File> {
    // Skip compression for small files (< 1MB) or non-images
    if (file.size < 1024 * 1024 || !file.type.startsWith('image/')) {
        return file;
    }

    // Skip compression for formats that don't work well with canvas
    const skipTypes = ['image/gif', 'image/svg+xml'];
    if (skipTypes.includes(file.type)) {
        return file;
    }

    const compressWithQuality = (img: HTMLImageElement, q: number, mw: number): Promise<Blob | null> => {
        return new Promise((resolve) => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');

            // Calculate new dimensions
            let width = img.width;
            let height = img.height;

            if (width > mw) {
                height = Math.round((height * mw) / width);
                width = mw;
            }

            canvas.width = width;
            canvas.height = height;

            // Draw image on canvas
            ctx?.drawImage(img, 0, 0, width, height);

            // Convert to blob
            canvas.toBlob(
                (blob) => resolve(blob),
                'image/jpeg',
                q
            );
        });
    };

    return new Promise((resolve) => {
        const img = new Image();

        img.onload = async () => {
            try {
                const targetBytes = targetSizeMB ? targetSizeMB * 1024 * 1024 : undefined;
                let currentQuality = quality;
                let currentMaxWidth = maxWidth;
                let blob: Blob | null = null;
                let attempts = 0;
                const maxAttempts = 5;

                // Try compression with decreasing quality until target size is reached
                while (attempts < maxAttempts) {
                    blob = await compressWithQuality(img, currentQuality, currentMaxWidth);

                    if (!blob) {
                        console.warn('[Client Compress] Failed to create blob');
                        break;
                    }

                    console.log(`[Client Compress] Attempt ${attempts + 1}: quality=${currentQuality.toFixed(2)}, maxWidth=${currentMaxWidth}, size=${(blob.size / 1024 / 1024).toFixed(2)}MB`);

                    // If we have a target size and haven't reached it, try again
                    if (targetBytes && blob.size > targetBytes && currentQuality > 0.3) {
                        currentQuality -= 0.15;
                        currentMaxWidth = Math.min(currentMaxWidth, 1600 - (attempts * 200)); // Also reduce width
                        attempts++;
                    } else {
                        break;
                    }
                }

                if (blob && blob.size < file.size) {
                    const compressedFile = new File([blob], file.name, {
                        type: 'image/jpeg',
                        lastModified: Date.now(),
                    });
                    console.log(`[Client Compress] Final: ${(file.size / 1024 / 1024).toFixed(2)}MB -> ${(blob.size / 1024 / 1024).toFixed(2)}MB (${((1 - blob.size / file.size) * 100).toFixed(0)}% reduction)`);

                    // Revoke the object URL to free memory
                    URL.revokeObjectURL(img.src);
                    resolve(compressedFile);
                } else {
                    console.log('[Client Compress] Compressed size larger than original, using original');
                    URL.revokeObjectURL(img.src);
                    resolve(file);
                }
            } catch (error) {
                console.warn('[Client Compress] Canvas compression failed:', error);
                URL.revokeObjectURL(img.src);
                resolve(file);
            }
        };

        img.onerror = () => {
            console.warn('[Client Compress] Failed to load image');
            resolve(file);
        };

        // Load image from file
        img.src = URL.createObjectURL(file);
    });
}

/**
 * Convert an image to AVIF using the server API
 * @param file - The image file to convert
 * @param quality - Quality 1-100 (default: 50)
 * @param maxWidth - Max width in pixels (default: 1920)
 * @returns Promise with the AVIF blob or null if conversion fails
 */
export async function convertImageToAvif(
    file: File,
    quality: number = 50,
    maxWidth: number = 1920
): Promise<{ blob: Blob; size: number } | null> {
    try {
        const originalSizeMB = (file.size / 1024 / 1024).toFixed(2);
        console.log(`[AVIF Convert] Starting conversion for ${file.name} (${originalSizeMB}MB)`);

        // Step 1: Compress large images on client-side first to avoid CloudFront 413 errors
        // and reduce server processing time to avoid 504 timeouts
        // CloudFront typically has a ~10MB limit and 30s timeout
        let fileToUpload = file;
        const fileSizeMB = file.size / (1024 * 1024);

        // Be more aggressive with compression to avoid server timeouts
        // Target smaller files to ensure faster server-side processing
        if (fileSizeMB > 2) {
            console.log('[AVIF Convert] Compressing on client-side to reduce server processing time...');

            // More aggressive compression to stay under 2MB for server processing
            // This dramatically reduces server-side Sharp processing time
            let targetSizeMB: number | undefined;
            let compressionQuality: number;
            let compressionMaxWidth: number;

            if (fileSizeMB > 15) {
                // Very large files: aggressive compression
                targetSizeMB = 2;
                compressionQuality = 0.6;
                compressionMaxWidth = 1400;
            } else if (fileSizeMB > 10) {
                // Large files
                targetSizeMB = 2.5;
                compressionQuality = 0.65;
                compressionMaxWidth = 1600;
            } else if (fileSizeMB > 6) {
                // Medium-large files
                targetSizeMB = 3;
                compressionQuality = 0.7;
                compressionMaxWidth = 1800;
            } else if (fileSizeMB > 4) {
                // Medium files
                targetSizeMB = 3.5;
                compressionQuality = 0.75;
                compressionMaxWidth = maxWidth;
            } else {
                // Small-medium files (2-4MB)
                compressionQuality = 0.8;
                compressionMaxWidth = maxWidth;
            }

            console.log(`[AVIF Convert] Using compression: quality=${compressionQuality}, maxWidth=${compressionMaxWidth}, targetMB=${targetSizeMB || 'none'}`);

            fileToUpload = await compressImageClientSide(file, compressionMaxWidth, compressionQuality, targetSizeMB);
            console.log(`[AVIF Convert] After client compression: ${(fileToUpload.size / 1024 / 1024).toFixed(2)}MB`);
        }

        const formData = new FormData();
        formData.append('image', fileToUpload);

        // Add timeout to prevent hanging on slow server responses
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 25000); // 25 second timeout

        try {
            const response = await fetch(`/api/image/convert?quality=${quality}&maxWidth=${maxWidth}`, {
                method: 'POST',
                body: formData,
                signal: controller.signal,
            });

            clearTimeout(timeoutId);

            if (!response.ok) {
                const errorStatus = response.status;
                let errorMessage = '';
                try {
                    errorMessage = await response.text();
                } catch {
                    errorMessage = response.statusText;
                }

                // Log specific error for 413 (Payload Too Large)
                if (errorStatus === 413) {
                    console.warn(`[AVIF Convert] File still too large after compression (${(fileToUpload.size / 1024 / 1024).toFixed(2)}MB). Status: 413 Content Too Large`);
                } else if (errorStatus === 504) {
                    console.warn(`[AVIF Convert] Server timeout (504). File may be too complex to process.`);
                } else {
                    console.error(`[AVIF Convert] Failed with status ${errorStatus}: ${errorMessage}`);
                }
                return null;
            }

            const blob = await response.blob();
            const compressedSize = parseInt(response.headers.get('X-Compressed-Size') || '0', 10);

            console.log(`[AVIF Convert] Success! Original: ${originalSizeMB}MB, Compressed: ${((compressedSize || blob.size) / 1024 / 1024).toFixed(2)}MB`);

            return {
                blob,
                size: compressedSize || blob.size
            };
        } catch (fetchError: any) {
            clearTimeout(timeoutId);
            if (fetchError.name === 'AbortError') {
                console.warn('[AVIF Convert] Request timed out after 25 seconds');
            } else {
                console.error('[AVIF Convert] Fetch error:', fetchError?.message || fetchError);
            }
            return null;
        }
    } catch (error: any) {
        console.error('[AVIF Convert] Network or unexpected error:', error?.message || error);
        return null;
    }
}

/**
 * Upload a raw buffer/blob to S3 (used for preview uploads)
 * @param buffer - The buffer or blob to upload
 * @param fileName - The S3 key/filename
 * @param contentType - The content type
 * @param options - Upload options
 * @returns Promise with upload result
 */
export async function uploadBufferToS3(
    buffer: ArrayBuffer | Blob,
    fileName: string,
    contentType: string,
    options?: {
        useClientBucket?: boolean;
        usePrivateBucket?: boolean;
        metadata?: Record<string, string>;
    }
): Promise<{ success: boolean; s3Url?: string; error?: string }> {
    try {
        let baseBucketName;
        if (options?.usePrivateBucket) {
            baseBucketName = process.env.NEXT_PUBLIC_S3_BUCKET_NAME_CLIENT_PRIVATE;
        } else if (options?.useClientBucket) {
            baseBucketName = process.env.NEXT_PUBLIC_S3_BUCKET_NAME_CLIENT;
        } else {
            baseBucketName = process.env.NEXT_PUBLIC_S3_BUCKET_NAME;
        }

        const bucketName = `${baseBucketName}-${ACTIVE_ENV}-${process.env.NEXT_PUBLIC_AWS_ID}`;
        const region = process.env.NEXT_PUBLIC_AWS_DEFAULT_REGION || 'us-east-1';

        const s3Client = new S3Client({
            region,
            credentials: {
                accessKeyId: process.env.NEXT_PUBLIC_AWS_ACCESS_KEY_ID || '',
                secretAccessKey: process.env.NEXT_PUBLIC_AWS_SECRET_ACCESS_KEY || ''
            },
            forcePathStyle: false,
        });

        const arrayBuffer = buffer instanceof Blob ? await buffer.arrayBuffer() : buffer;

        const command = new PutObjectCommand({
            Bucket: bucketName,
            Key: fileName,
            Body: new Uint8Array(arrayBuffer),
            ContentType: contentType,
            Metadata: options?.metadata || {}
        });

        await s3Client.send(command);

        const s3Url = `https://${bucketName}.s3.${region}.amazonaws.com/${fileName}`;

        console.log('Preview upload successful:', s3Url);

        return {
            success: true,
            s3Url
        };
    } catch (error: any) {
        console.error('Error uploading buffer to S3:', error);
        return {
            success: false,
            error: error.message || 'Failed to upload buffer'
        };
    }
}

/**
 * Uploads an image file to S3 with an AVIF preview version
 * @param file - The image file to upload
 * @param options - Upload options including callbacks
 * @returns Promise with upload result including preview array
 */
export async function uploadImageWithPreview(
    file: File,
    options?: S3UploadOptions & {
        avifQuality?: number;
        avifMaxWidth?: number;
    }
): Promise<S3UploadWithPreviewResult> {
    try {
        const user = getUser();
        const userId = user?.userId || 'anonymous';

        // Determine which bucket to use
        let baseBucketName;
        if (options?.usePrivateBucket) {
            baseBucketName = process.env.NEXT_PUBLIC_S3_BUCKET_NAME_CLIENT_PRIVATE;
        } else if (options?.useClientBucket) {
            baseBucketName = process.env.NEXT_PUBLIC_S3_BUCKET_NAME_CLIENT;
        } else {
            baseBucketName = process.env.NEXT_PUBLIC_S3_BUCKET_NAME;
        }

        const bucketName = `${baseBucketName}-${ACTIVE_ENV}-${process.env.NEXT_PUBLIC_AWS_ID}`;
        const region = process.env.NEXT_PUBLIC_AWS_DEFAULT_REGION || 'us-east-1';

        // Remove spaces and special characters from filename
        const sanitizedFileName = file.name.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9.-]/g, '');
        const assetId = `${Date.now()}-${sanitizedFileName.split('.')[0]}`;
        const fileExtension = sanitizedFileName.split('.').pop();

        // Organize by workspace: {workspaceId}/{assetId}.{extension}
        const workspaceFolder = options?.workspaceId || 'default-workspace';
        const originalFileName = `${workspaceFolder}/${assetId}.${fileExtension}`;
        const previewFileName = `${workspaceFolder}/previews/${assetId}.avif`;

        console.log('=== Uploading Image with Preview ===');
        console.log('Original file:', originalFileName);
        console.log('Preview file:', previewFileName);

        // Step 1: Try to convert image to AVIF (0-30% progress)
        // If conversion fails (e.g., due to 413 error from CloudFront), continue with original upload
        options?.onProgress?.(5);

        let avifResult: { blob: Blob; size: number } | null = null;

        console.log('Converting image to AVIF...');
        try {
            avifResult = await convertImageToAvif(
                file,
                options?.avifQuality || 50,
                options?.avifMaxWidth || 1920
            );

            if (!avifResult) {
                console.log('[AVIF] Conversion returned null, continuing without preview');
            }
        } catch (conversionError: any) {
            console.warn(`[AVIF] Conversion failed: ${conversionError.message}. Continuing without preview.`);
            avifResult = null;
        }

        options?.onProgress?.(30);

        // Step 2: Upload AVIF preview first (30-50% progress)
        let previewAsset: PreviewAsset | null = null;

        if (avifResult) {
            console.log('Uploading AVIF preview...');

            const previewS3Url = `https://${bucketName}.s3.${region}.amazonaws.com/${previewFileName}`;

            const previewUploadResult = await uploadBufferToS3(
                avifResult.blob,
                previewFileName,
                'image/avif',
                {
                    useClientBucket: options?.useClientBucket,
                    usePrivateBucket: options?.usePrivateBucket,
                    metadata: {
                        'assetid': `${assetId}-preview`,
                        'parentassetid': assetId,
                        'ispreview': 'true',
                        'previewtype': 'avif',
                        'originalfilename': sanitizedFileName,
                    }
                }
            );

            if (previewUploadResult.success) {
                previewAsset = {
                    s3Url: previewS3Url,
                    s3Key: previewFileName,
                    fileType: 'image/avif',
                    assetId: `${assetId}-preview`,
                    size: avifResult.size
                };
                console.log('AVIF preview uploaded successfully');
            }
        }

        options?.onProgress?.(50);

        // Step 3: Upload original image (50-100% progress)
        console.log('Uploading original image...');

        const s3Client = new S3Client({
            region,
            credentials: {
                accessKeyId: process.env.NEXT_PUBLIC_AWS_ACCESS_KEY_ID || '',
                secretAccessKey: process.env.NEXT_PUBLIC_AWS_SECRET_ACCESS_KEY || ''
            },
            forcePathStyle: false,
        });

        const fileBuffer = await file.arrayBuffer();
        const s3Url = `https://${bucketName}.s3.${region}.amazonaws.com/${originalFileName}`;

        // Build metadata object - include preview info so S3 event handler can use it
        const metadata: Record<string, string> = {
            'assetid': assetId,
            's3url': s3Url,
            'filename': sanitizedFileName,
            'filesize': file.size.toString(),
            'filetype': file.type,
            'uploadedby': userId,
            'uploadedat': new Date().toISOString(),
            'haspreview': previewAsset ? 'true' : 'false',
        };

        if (options?.workspaceId) {
            metadata['workspaceid'] = options.workspaceId;
        }

        metadata['folderid'] = options?.folderId || '';

        // Add preview information to metadata (for S3 event handler to use)
        if (previewAsset) {
            // Extract type from fileType (e.g., 'image/avif' -> 'avif')
            const previewType = previewAsset.fileType.split('/').pop() || 'avif';
            metadata['previewtype'] = previewType;
            metadata['previews3key'] = previewAsset.s3Key;
            metadata['previews3url'] = previewAsset.s3Url;
            metadata['previewsize'] = previewAsset.size.toString();
            metadata['previewassetid'] = previewAsset.assetId;
        }

        console.log('=== S3 Upload Metadata with Preview ===');
        console.log('Full metadata object:', JSON.stringify(metadata, null, 2));

        // Simulate progress for original upload
        const progressInterval = setInterval(() => {
            const currentProgress = parseInt(metadata['progress'] || '50', 10);
            if (currentProgress < 95) {
                metadata['progress'] = (currentProgress + 5).toString();
                options?.onProgress?.(currentProgress + 5);
            }
        }, 200);

        const command = new PutObjectCommand({
            Bucket: bucketName,
            Key: originalFileName,
            Body: new Uint8Array(fileBuffer),
            ContentType: file.type,
            Metadata: metadata
        });

        await s3Client.send(command);

        clearInterval(progressInterval);
        options?.onProgress?.(100);

        const extractedAssetId = originalFileName.split('/')[1].split('.')[0];

        console.log('Upload successful with preview!');
        console.log('Original S3 URL:', s3Url);
        if (previewAsset) {
            console.log('Preview S3 URL:', previewAsset.s3Url);
        }

        options?.onSuccess?.(extractedAssetId, s3Url);

        return {
            success: true,
            assetId: extractedAssetId,
            s3Url: s3Url,
            preview: previewAsset ? [previewAsset] : undefined
        };
    } catch (error: any) {
        console.error("Error uploading image with preview:", error);

        options?.onError?.(error);

        return {
            success: false,
            error: error.message || "Unknown error"
        };
    }
}

/**
 * Uploads an image file converted to AVIF format only (no original, reduced file size)
 * This converts the image to AVIF and uploads it as the main file
 * @param file - The image file to upload
 * @param options - Upload options including callbacks
 * @returns Promise with upload result
 */
export async function uploadImageAsAvifOnly(
    file: File,
    options?: S3UploadOptions & {
        avifQuality?: number;
        avifMaxWidth?: number;
    }
): Promise<S3UploadResult> {
    try {
        const user = getUser();
        const userId = user?.userId || 'anonymous';

        // Determine which bucket to use
        let baseBucketName;
        if (options?.usePrivateBucket) {
            baseBucketName = process.env.NEXT_PUBLIC_S3_BUCKET_NAME_CLIENT_PRIVATE;
        } else if (options?.useClientBucket) {
            baseBucketName = process.env.NEXT_PUBLIC_S3_BUCKET_NAME_CLIENT;
        } else {
            baseBucketName = process.env.NEXT_PUBLIC_S3_BUCKET_NAME;
        }

        const bucketName = `${baseBucketName}-${ACTIVE_ENV}-${process.env.NEXT_PUBLIC_AWS_ID}`;
        const region = process.env.NEXT_PUBLIC_AWS_DEFAULT_REGION || 'us-east-1';

        // Remove spaces and special characters from filename
        const sanitizedFileName = file.name.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9.-]/g, '');
        const assetId = `${Date.now()}-${sanitizedFileName.split('.')[0]}`;

        // Use .avif extension for the converted file
        const workspaceFolder = options?.workspaceId || 'default-workspace';
        const fileName = `${workspaceFolder}/${assetId}.avif`;

        console.log('=== Uploading Image as AVIF Only (Reduced Size) ===');
        console.log('Original file:', file.name, `(${(file.size / 1024 / 1024).toFixed(2)}MB)`);
        console.log('Target file:', fileName);

        // Step 1: Convert image to AVIF (0-50% progress)
        options?.onProgress?.(5);

        console.log('Converting image to AVIF...');
        const avifResult = await convertImageToAvif(
            file,
            options?.avifQuality || 50,
            options?.avifMaxWidth || 1920
        );

        if (!avifResult) {
            throw new Error('Failed to convert image to AVIF. Please try again or uncheck "Reduce file size".');
        }

        options?.onProgress?.(50);
        console.log(`[AVIF Only] Converted: ${(file.size / 1024 / 1024).toFixed(2)}MB -> ${(avifResult.size / 1024 / 1024).toFixed(2)}MB`);

        // Step 2: Upload the AVIF file (50-100% progress)
        const s3Url = `https://${bucketName}.s3.${region}.amazonaws.com/${fileName}`;

        const s3Client = new S3Client({
            region: region,
            credentials: {
                accessKeyId: process.env.NEXT_PUBLIC_AWS_ACCESS_KEY_ID || '',
                secretAccessKey: process.env.NEXT_PUBLIC_AWS_SECRET_ACCESS_KEY || ''
            },
            forcePathStyle: false,
        });

        // Build metadata object
        const metadata: Record<string, string> = {
            'assetid': assetId,
            's3url': s3Url,
            'filename': `${sanitizedFileName.split('.')[0]}.avif`,
            'originalfilename': sanitizedFileName,
            'filesize': avifResult.size.toString(),
            'originalsize': file.size.toString(),
            'filetype': 'image/avif',
            'originaltype': file.type,
            'uploadedby': userId,
            'uploadedat': new Date().toISOString(),
            'convertedtoavif': 'true'
        };

        if (options?.workspaceId) {
            metadata['workspaceid'] = options.workspaceId;
        }
        metadata['folderid'] = options?.folderId || '';

        // Convert blob to array buffer
        const arrayBuffer = await avifResult.blob.arrayBuffer();

        options?.onProgress?.(60);

        const command = new PutObjectCommand({
            Bucket: bucketName,
            Key: fileName,
            Body: new Uint8Array(arrayBuffer),
            ContentType: 'image/avif',
            Metadata: metadata
        });

        await s3Client.send(command);

        options?.onProgress?.(100);

        console.log('Upload successful (AVIF only), assetId:', assetId);
        console.log('S3 URL:', s3Url);
        console.log(`Size reduction: ${(file.size / 1024 / 1024).toFixed(2)}MB -> ${(avifResult.size / 1024 / 1024).toFixed(2)}MB (${((1 - avifResult.size / file.size) * 100).toFixed(1)}% smaller)`);

        options?.onSuccess?.(assetId, s3Url);

        return {
            success: true,
            assetId: assetId,
            s3Url: s3Url
        };
    } catch (error: any) {
        console.error("Error uploading image as AVIF:", error);

        options?.onError?.(error);

        return {
            success: false,
            error: error.message || "Failed to convert and upload image"
        };
    }
}
