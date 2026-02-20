"use client";

import { useState, useRef, useCallback, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { uploadToS3, validateFile, uploadImageWithPreview, uploadImageAsAvifOnly, isConvertibleImage } from "@/shared/utils/s3UploadClient";
import Cookies from "js-cookie";

interface UploadFile {
    id: string;
    file: File;
    progress: number;
    status: 'pending' | 'uploading' | 'success' | 'error';
    error?: string;
}

function MediaUploadContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [workspaceId, setWorkspaceId] = useState(() => {
        try {
            const workspaceCookie = Cookies.get('pepcut_selected_workspace');
            if (workspaceCookie) {
                const workspaceData = JSON.parse(workspaceCookie);
                return workspaceData.workspaceId || 'default-workspace';
            }
        } catch (e) {
            console.error('Failed to parse workspace cookie:', e);
        }
        return 'default-workspace';
    });

    const folderId = searchParams.get('folder');
    const [files, setFiles] = useState<UploadFile[]>([]);
    const [isDragging, setIsDragging] = useState(false);
    const [isPrivate, setIsPrivate] = useState(false);
    const [reduceFileSize, setReduceFileSize] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadStartTime, setUploadStartTime] = useState<number | null>(null);
    const [elapsedTime, setElapsedTime] = useState(0);
    const [urlInput, setUrlInput] = useState('');
    const [isLoadingUrl, setIsLoadingUrl] = useState(false);

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);

        const droppedFiles = Array.from(e.dataTransfer.files);
        addFiles(droppedFiles);
    }, []);

    const addFiles = (newFiles: File[]) => {
        const validFiles: UploadFile[] = [];

        newFiles.forEach((file) => {
            // Accept all files, only check size (max 500MB)
            if (file.size <= 500 * 1024 * 1024) {
                validFiles.push({
                    id: `${Date.now()}-${Math.random()}`,
                    file,
                    progress: 0,
                    status: 'pending'
                });
            }
        });

        setFiles(prev => [...prev, ...validFiles]);
    };

    const fetchFileFromUrl = async (url: string): Promise<File | null> => {
        try {
            // Use backend API to fetch the file (bypasses CORS)
            const response = await fetch('/api/fetch-url', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ url }),
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Failed to fetch file');
            }

            const result = await response.json();

            if (!result.success) {
                throw new Error('Failed to fetch file from URL');
            }

            // Convert base64 back to blob
            const base64Data = result.data;
            const byteCharacters = atob(base64Data);
            const byteNumbers = new Array(byteCharacters.length);
            for (let i = 0; i < byteCharacters.length; i++) {
                byteNumbers[i] = byteCharacters.charCodeAt(i);
            }
            const byteArray = new Uint8Array(byteNumbers);
            const blob = new Blob([byteArray], { type: result.contentType });

            // Create a File object from the blob
            const file = new File([blob], result.filename, { type: result.contentType });
            return file;
        } catch (error: any) {
            console.error('Error fetching file from URL:', error);
            throw error;
        }
    };

    const handleAddFromUrl = async () => {
        if (!urlInput.trim()) return;

        setIsLoadingUrl(true);
        try {
            const file = await fetchFileFromUrl(urlInput.trim());
            if (file) {
                addFiles([file]);
                setUrlInput(''); // Clear input after successful add
            }
        } catch (error: any) {
            alert(`Failed to fetch file: ${error.message || 'Please check the URL and try again.'}`);
        } finally {
            setIsLoadingUrl(false);
        }
    };

    const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const selectedFiles = Array.from(e.target.files);
            addFiles(selectedFiles);
        }
    };

    const removeFile = (id: string) => {
        setFiles(prev => prev.filter(f => f.id !== id));
    };

    const uploadFile = async (uploadFile: UploadFile) => {
        setFiles(prev => prev.map(f =>
            f.id === uploadFile.id ? { ...f, status: 'uploading' as const } : f
        ));

        try {
            // Check if file is a convertible image - use image upload with AVIF preview
            const isImage = isConvertibleImage(uploadFile.file);

            const uploadOptions = {
                useClientBucket: true,
                usePrivateBucket: isPrivate,
                workspaceId: workspaceId,
                folderId: folderId || undefined,
                onProgress: (progress: number) => {
                    setFiles(prev => prev.map(f =>
                        f.id === uploadFile.id ? { ...f, progress } : f
                    ));
                },
                onError: (error: Error) => {
                    setFiles(prev => prev.map(f =>
                        f.id === uploadFile.id ? {
                            ...f,
                            status: 'error' as const,
                            error: error.message
                        } : f
                    ));
                },
                onSuccess: () => {
                    setFiles(prev => prev.map(f =>
                        f.id === uploadFile.id ? {
                            ...f,
                            status: 'success' as const,
                            progress: 100
                        } : f
                    ));
                }
            };

            // Use different upload methods based on file type and reduceFileSize setting
            let result;
            if (isImage) {
                if (reduceFileSize) {
                    // Convert to AVIF only (no original file)
                    result = await uploadImageAsAvifOnly(uploadFile.file, {
                        ...uploadOptions,
                        avifQuality: 50,
                        avifMaxWidth: 1920
                    });
                } else {
                    // Upload original + AVIF preview
                    result = await uploadImageWithPreview(uploadFile.file, {
                        ...uploadOptions,
                        avifQuality: 50,
                        avifMaxWidth: 1920
                    });
                }
            } else {
                // Non-image files
                result = await uploadToS3(uploadFile.file, uploadOptions);
            }

            if (!result.success) {
                setFiles(prev => prev.map(f =>
                    f.id === uploadFile.id ? {
                        ...f,
                        status: 'error' as const,
                        error: result.error
                    } : f
                ));
            }
        } catch (error: any) {
            setFiles(prev => prev.map(f =>
                f.id === uploadFile.id ? {
                    ...f,
                    status: 'error' as const,
                    error: error.message
                } : f
            ));
        }
    };

    const handleUploadAll = async () => {
        setIsUploading(true);
        setUploadStartTime(Date.now());
        setElapsedTime(0);
        const pendingFiles = files.filter(f => f.status === 'pending' || f.status === 'error');

        for (const file of pendingFiles) {
            await uploadFile(file);
        }

        setIsUploading(false);
        setUploadStartTime(null);
    };

    const handleBack = (uploadComplete = false) => {
        if (folderId) {
            router.push(`/dashboard/media?folder=${folderId}${uploadComplete ? '&refresh=true' : ''}`);
        } else {
            router.push(`/dashboard/media${uploadComplete ? '?refresh=true' : ''}`);
        }
    };

    const formatFileSize = (bytes: number) => {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
    };

    const formatElapsedTime = (ms: number) => {
        const seconds = Math.floor(ms / 1000);
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        if (minutes > 0) {
            return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
        }
        return `0:${remainingSeconds.toString().padStart(2, '0')}`;
    };

    // Estimate AVIF compression savings (typically 70-90% for images)
    const estimateAvifSize = (originalSize: number) => {
        // AVIF typically achieves 70-90% reduction, use conservative 75%
        return Math.round(originalSize * 0.15);
    };

    // Calculate total sizes for all pending images
    const calculateTotalSizes = () => {
        const pendingImages = files.filter(f =>
            f.status === 'pending' && isConvertibleImage(f.file)
        );
        const pendingOther = files.filter(f =>
            f.status === 'pending' && !isConvertibleImage(f.file)
        );

        const totalImageSize = pendingImages.reduce((sum, f) => sum + f.file.size, 0);
        const totalOtherSize = pendingOther.reduce((sum, f) => sum + f.file.size, 0);
        const estimatedImageSize = pendingImages.reduce((sum, f) => sum + estimateAvifSize(f.file.size), 0);

        return {
            totalOriginal: totalImageSize + totalOtherSize,
            totalAfterReduce: estimatedImageSize + totalOtherSize,
            savings: totalImageSize - estimatedImageSize,
            imageCount: pendingImages.length,
            otherCount: pendingOther.length
        };
    };

    const totals = calculateTotalSizes();

    const getStatusIcon = (status: UploadFile['status']) => {
        switch (status) {
            case 'pending':
                return (
                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                );
            case 'uploading':
                return (
                    <svg className="animate-spin w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                );
            case 'success':
                return (
                    <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                );
            case 'error':
                return (
                    <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                );
        }
    };

    const allCompleted = files.length > 0 && files.every(f => f.status === 'success');
    const hasFiles = files.length > 0;
    const pendingCount = files.filter(f => f.status === 'pending' || f.status === 'error').length;
    const uploadedCount = files.filter(f => f.status === 'success').length;
    const totalCount = files.length;

    // Stopwatch timer during upload
    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (uploadStartTime) {
            interval = setInterval(() => {
                setElapsedTime(Date.now() - uploadStartTime);
            }, 1000);
        }
        return () => {
            if (interval) clearInterval(interval);
        };
    }, [uploadStartTime]);

    // Auto-navigate when all files are uploaded
    useEffect(() => {
        if (allCompleted && !isUploading) {
            const timer = setTimeout(() => {
                handleBack(true);
            }, 2500); // Wait 2.5 seconds to allow S3 event handlers to process
            return () => clearTimeout(timer);
        }
    }, [allCompleted, isUploading]);

    return (
        <DashboardLayout>
            <div className={`p-4 sm:p-6 max-w-4xl`}>
                {/* Header */}
                <div className="mb-4 sm:mb-6 flex items-center gap-3">
                    <button
                        onClick={() => handleBack()}
                        disabled={isUploading}
                        className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        title="Go back"
                    >
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                    <div>
                        <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">
                            {isUploading ? 'Uploading Files...' : 'Upload Files'}
                        </h1>
                        <p className="text-xs sm:text-sm text-gray-600 mt-0.5">
                            {isUploading
                                ? `${uploadedCount} of ${totalCount} files uploaded`
                                : 'Upload single or multiple files'}
                        </p>
                    </div>
                </div>

                {/* Privacy Selector - Hidden during upload */}
                {!isUploading && (
                    <div className="mb-4">
                        <h2 className="text-sm font-semibold text-gray-900 mb-2">Select Storage Type</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <button
                                onClick={() => setIsPrivate(false)}
                                className={`flex items-start gap-3 p-4 border-2 rounded-lg transition-all ${!isPrivate
                                    ? 'border-primary bg-blue-50'
                                    : 'border-gray-200 bg-white hover:border-gray-300'
                                    }`}
                            >
                                <svg className={`w-5 h-5 flex-shrink-0 mt-0.5 ${!isPrivate ? 'text-primary' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <div className="flex-1 text-left">
                                    <p className={`text-sm font-semibold ${!isPrivate ? 'text-primary' : 'text-gray-900'}`}>
                                        Public Storage
                                    </p>
                                    <p className="text-xs text-gray-500 mt-0.5">
                                        Files are accessible via public URL. Best for website assets and public content.
                                    </p>
                                </div>
                                {!isPrivate && (
                                    <svg className="w-5 h-5 text-primary flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                    </svg>
                                )}
                            </button>
                            <button
                                onClick={() => setIsPrivate(true)}
                                className={`flex items-start gap-3 p-4 border-2 rounded-lg transition-all ${isPrivate
                                    ? 'border-primary bg-blue-50'
                                    : 'border-gray-200 bg-white hover:border-gray-300'
                                    }`}
                            >
                                <svg className={`w-5 h-5 flex-shrink-0 mt-0.5 ${isPrivate ? 'text-primary' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                </svg>
                                <div className="flex-1 text-left">
                                    <p className={`text-sm font-semibold ${isPrivate ? 'text-primary' : 'text-gray-900'}`}>
                                        Private Storage
                                    </p>
                                    <p className="text-xs text-gray-500 mt-0.5">
                                        Files require authentication. Best for sensitive data and private documents.
                                    </p>
                                </div>
                                {isPrivate && (
                                    <svg className="w-5 h-5 text-primary flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                    </svg>
                                )}
                            </button>
                        </div>
                    </div>
                )}

                {/* Image Optimization Option */}
                {!isUploading && (
                    <div className="mb-4">
                        <label className="flex items-start gap-3 p-4 bg-white border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                            <input
                                type="checkbox"
                                checked={reduceFileSize}
                                onChange={(e) => setReduceFileSize(e.target.checked)}
                                className="mt-0.5 w-4 h-4 text-primary bg-gray-100 border-gray-300 rounded focus:ring-primary focus:ring-2"
                            />
                            <div className="flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <p className="text-sm font-semibold text-gray-900">
                                        Reduce file size (Images only)
                                    </p>
                                    {!reduceFileSize && totals.imageCount > 0 && totals.savings > 0 && (
                                        <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full font-medium">
                                            💡 Could save ~{formatFileSize(totals.savings)}
                                        </span>
                                    )}
                                    {reduceFileSize && totals.imageCount > 0 && totals.savings > 0 && (
                                        <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
                                            💾 Saving ~{formatFileSize(totals.savings)}
                                        </span>
                                    )}
                                </div>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    Convert images to optimized AVIF format. Reduces file size by up to 90% with minimal quality loss.
                                    <span className="text-amber-600 font-medium"> Original files will not be kept.</span>
                                </p>
                            </div>
                            <svg className={`w-5 h-5 flex-shrink-0 ${reduceFileSize ? 'text-green-500' : 'text-gray-300'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                        </label>
                    </div>
                )}

                {/* URL Upload Section */}
                {!isUploading && (
                    <div className="bg-white border border-gray-200 rounded-lg p-4 mb-4">
                        <div className="flex items-start gap-2 mb-2">
                            <svg className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                            </svg>
                            <div className="flex-1">
                                <p className="text-sm font-semibold text-gray-900">Upload from URL</p>
                                <p className="text-xs text-gray-500">Paste a public asset URL to upload it directly</p>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <input
                                type="url"
                                value={urlInput}
                                onChange={(e) => setUrlInput(e.target.value)}
                                onKeyPress={(e) => {
                                    if (e.key === 'Enter' && urlInput.trim()) {
                                        handleAddFromUrl();
                                    }
                                }}
                                placeholder="https://example.com/image.jpg"
                                className="flex-1 px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                                disabled={isLoadingUrl}
                            />
                            <button
                                onClick={handleAddFromUrl}
                                disabled={!urlInput.trim() || isLoadingUrl}
                                className="px-4 py-2 bg-primary text-white rounded text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                            >
                                {isLoadingUrl ? (
                                    <>
                                        <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Loading...
                                    </>
                                ) : (
                                    <>
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                        </svg>
                                        Add URL
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                )}

                {/* Drag and Drop Area */}
                {!isUploading && (
                    <div
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        className={`border-2 border-dashed rounded-lg p-6 mb-4 transition-colors ${isDragging
                            ? 'border-primary bg-blue-50'
                            : 'border-gray-300 bg-white'
                            }`}
                    >
                        <div className="flex flex-col items-center justify-center text-center">
                            <svg className="w-10 h-10 text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                            </svg>
                            <p className="text-sm font-medium text-gray-900 mb-1">
                                Drag and drop files here
                            </p>
                            <p className="text-xs text-gray-500 mb-3">
                                or click to browse
                            </p>

                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="px-4 py-2 bg-primary text-white rounded text-sm font-medium hover:opacity-90 transition-opacity"
                            >
                                Browse Files
                            </button>
                            <input
                                ref={fileInputRef}
                                type="file"
                                multiple
                                onChange={handleFileInputChange}
                                className="hidden"
                            />
                            <p className="text-xs text-gray-400 mt-2">
                                All file types supported
                            </p>
                        </div>
                    </div>
                )}

                {/* Upload Queue */}
                {hasFiles && (
                    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                        <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <h2 className="text-sm font-semibold text-gray-900">
                                        Upload Queue
                                    </h2>
                                    <span className="text-xs text-gray-500">
                                        ({files.length} {files.length === 1 ? 'file' : 'files'})
                                    </span>
                                    <span className="text-xs text-gray-400">•</span>
                                    <span className="text-xs font-medium text-gray-700">
                                        Total: {formatFileSize(totals.totalOriginal)}
                                    </span>
                                    {isUploading && (
                                        <>
                                            <span className="text-xs text-gray-400">•</span>
                                            <span className="text-xs font-mono text-gray-600 bg-gray-100 px-2 py-0.5 rounded flex items-center gap-1">
                                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                {formatElapsedTime(elapsedTime)}
                                            </span>
                                        </>
                                    )}
                                </div>
                                <div className="flex items-center gap-2">
                                    {allCompleted ? (
                                        <button
                                            onClick={() => handleBack(true)}
                                            className="px-3 py-1.5 bg-primary text-white rounded text-xs font-medium hover:opacity-90 transition-opacity"
                                        >
                                            Done
                                        </button>
                                    ) : (
                                        <>
                                            {!isUploading && (
                                                <button
                                                    onClick={() => setFiles([])}
                                                    className="px-3 py-1.5 bg-white border border-gray-300 text-gray-700 rounded text-xs font-medium hover:bg-gray-50 transition-colors"
                                                >
                                                    Clear All
                                                </button>
                                            )}
                                            <button
                                                onClick={handleUploadAll}
                                                disabled={isUploading || pendingCount === 0}
                                                className="px-3 py-1.5 bg-primary text-white rounded text-xs font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                                            >
                                                {isUploading ? (
                                                    <>
                                                        <svg className="animate-spin w-3.5 h-3.5" fill="none" viewBox="0 0 24 24">
                                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                        </svg>
                                                        {uploadedCount}/{totalCount}
                                                    </>
                                                ) : (
                                                    <>
                                                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                                        </svg>
                                                        Upload All ({pendingCount})
                                                    </>
                                                )}
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className={`divide-y divide-gray-200 overflow-y-auto ${isUploading ? 'max-h-[calc(100vh-250px)]' : 'max-h-[500px]'}`}>
                            {files.map((uploadFile) => (
                                <div key={uploadFile.id} className="p-4">
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-3 flex-1 min-w-0">
                                            {getStatusIcon(uploadFile.status)}
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-medium text-gray-900 truncate">
                                                    {uploadFile.file.name}
                                                </p>
                                                <span className="text-xs text-gray-500">
                                                    {formatFileSize(uploadFile.file.size)}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {uploadFile.status === 'success' && (
                                                <span className="text-xs font-medium text-green-600">
                                                    Complete
                                                </span>
                                            )}
                                            {uploadFile.status === 'uploading' && (
                                                <span className="text-xs font-medium text-blue-600">
                                                    {uploadFile.progress}%
                                                </span>
                                            )}
                                            {uploadFile.status !== 'uploading' && (
                                                <button
                                                    onClick={() => removeFile(uploadFile.id)}
                                                    className="p-1 hover:bg-gray-100 rounded transition-colors"
                                                    title="Remove"
                                                >
                                                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                    </svg>
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {/* Progress Bar */}
                                    {uploadFile.status === 'uploading' && (
                                        <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                                            <div
                                                className="bg-blue-500 h-2 rounded-full transition-none"
                                                style={{ width: `${uploadFile.progress}%` }}
                                            ></div>
                                        </div>
                                    )}

                                    {/* Error Message */}
                                    {uploadFile.status === 'error' && uploadFile.error && (
                                        <p className="text-xs text-red-600 mt-1">
                                            {uploadFile.error}
                                        </p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
}

export default function MediaUploadPage() {
    return (
        <Suspense fallback={
            <DashboardLayout>
                <div className="flex items-center justify-center h-screen">
                    <div className="text-center">
                        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]" role="status">
                            <span className="!absolute !-m-px !h-px !w-px !overflow-hidden !whitespace-nowrap !border-0 !p-0 ![clip:rect(0,0,0,0)]">Loading...</span>
                        </div>
                    </div>
                </div>
            </DashboardLayout>
        }>
            <MediaUploadContent />
        </Suspense>
    );
}
