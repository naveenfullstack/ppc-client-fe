import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { ACTIVE_ENV, apiClient, API_ENDPOINTS } from "@/shared/config/api";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getUser } from "./auth";

export interface S3UploadOptions {
    onProgress?: (progress: number) => void;
    onError?: (error: Error) => void;
    onSuccess?: (assetId: string, s3Url: string) => void;
}

export interface S3UploadResult {
    success: boolean;
    assetId?: string;
    s3Url?: string;
    error?: string;
}

/**
 * Uploads a file to S3 and returns the assetId
 * @param file - The file to upload
 * @param options - Optional callbacks for progress, error, and success
 * @returns Promise with upload result containing assetId or error
 */
export async function uploadToS3(
    file: File,
    options?: S3UploadOptions
): Promise<S3UploadResult> {
    try {
        const user = getUser();
        const userId = user?.userId || 'anonymous';

        const bucketName = `${process.env.NEXT_PUBLIC_S3_BUCKET_NAME}-${ACTIVE_ENV}-${process.env.NEXT_PUBLIC_AWS_ID}`;

        // Remove spaces and special characters from filename
        const sanitizedFileName = file.name.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9.-]/g, '');
        const assetId = `${Date.now()}-${sanitizedFileName.split('.')[0]}`;
        const fileExtension = sanitizedFileName.split('.').pop();
        const fileName = `assets/${assetId}.${fileExtension}`;

        console.log('Uploading to bucket:', bucketName);
        console.log('File name:', fileName);
        console.log('User ID:', userId);
        console.log('File size:', file.size, 'bytes');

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
            Metadata: {
                'assetid': assetId,
                'filename': sanitizedFileName,
                'filesize': file.size.toString(),
                'filetype': file.type,
                'uploadedby': userId,
                'uploadedat': new Date().toISOString()
            }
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

        // Generate S3 URL
        const region = process.env.NEXT_PUBLIC_AWS_DEFAULT_REGION || 'us-east-1';
        const s3Url = `https://${bucketName}.s3.${region}.amazonaws.com/${fileName}`;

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
        'image/bmp'
    ];

    const maxSizeMB = options?.maxSizeMB || 10;
    const maxSizeBytes = maxSizeMB * 1024 * 1024;

    // Check file type
    if (!allowedTypes.includes(file.type)) {
        return {
            valid: false,
            error: `Invalid file type. Allowed types: ${allowedTypes.map(t => t.split('/')[1].toUpperCase()).join(', ')}`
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
 * @returns Promise with signed URL or error
 */
export async function generateSignedUrl(
    s3Url: string,
    expiresIn: number = 900, // 15 minutes in seconds
    forceDownload: boolean = false,
    isPrivate: boolean = false
): Promise<{ success: boolean; signedUrl?: string; error?: string }> {
    try {
        // Parse the S3 URL to extract bucket and key
        const url = new URL(s3Url);
        const pathParts = url.pathname.split('/').filter(part => part);
        const key = pathParts.join('/');

        // Determine bucket name based on whether it's a private asset
        const bucketSuffix = isPrivate ? '-private' : '';
        const bucketName = `${process.env.NEXT_PUBLIC_S3_BUCKET_NAME}-${ACTIVE_ENV}-${process.env.NEXT_PUBLIC_AWS_ID}${bucketSuffix}`;

        const s3Client = new S3Client({
            region: process.env.NEXT_PUBLIC_AWS_DEFAULT_REGION,
            credentials: {
                accessKeyId: process.env.NEXT_PUBLIC_AWS_ACCESS_KEY_ID!,
                secretAccessKey: process.env.NEXT_PUBLIC_AWS_SECRET_ACCESS_KEY!,
            },
        });

        const commandParams: any = {
            Bucket: bucketName,
            Key: key,
        };

        // Add response headers for download if forceDownload is true
        if (forceDownload) {
            commandParams.ResponseContentDisposition = 'attachment';
        }

        const command = new GetObjectCommand(commandParams);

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

export interface LoadSignedUrlOptions {
    s3Url: string;
    bucketName?: string;
    expireTime?: number;
    forceDownload?: boolean;
    apiEndpoint?: string;
}

export async function loadSignedUrl(
    options: LoadSignedUrlOptions
): Promise<{ success: boolean; signedUrl?: string; bucketName?: string; s3Key?: string; error?: string }> {
    try {
        if (!options?.s3Url) {
            return { success: false, error: 'Missing s3Url' };
        }

        const url = new URL(options.s3Url);
        const s3Key = url.pathname.startsWith('/') ? url.pathname.slice(1) : url.pathname;

        const defaultBucketBase = process.env.NEXT_PUBLIC_S3_BUCKET_NAME;
        const bucketName = options.bucketName
            || (defaultBucketBase ? `${defaultBucketBase}-${ACTIVE_ENV}` : url.hostname.split('.')[0]);

        const endpoint = options.apiEndpoint || API_ENDPOINTS.GET_SIGN_URL;

        const response = await apiClient.post(endpoint, {
            bucketName,
            s3Key,
            expireTime: options.expireTime ?? 3600,
            forceDownload: options.forceDownload ?? false,
        });

        const data = response?.data;
        if (!data?.signedUrl) {
            return {
                success: false,
                error: 'Signed URL not returned by API',
                bucketName,
                s3Key,
            };
        }

        return {
            success: true,
            signedUrl: data.signedUrl,
            bucketName,
            s3Key,
        };
    } catch (error: any) {
        console.error('Error loading signed URL:', error);
        return {
            success: false,
            error: error.message || 'Failed to load signed URL',
        };
    }
}
