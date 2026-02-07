"use client";
import { useState, useEffect } from 'react';

interface Asset {
    id: string;
    type: string;
    name: string;
    created: string;
    size: string;
    s3Url?: string;
    s3Key?: string;
    private?: boolean;
    previewUrl?: string; // Add previewUrl for pre-generated signed URLs
}

interface AssetPreviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    asset: Asset | null;
    allAssets: Asset[];
    onNavigate: (asset: Asset) => void;
    onDownload: (asset: Asset) => void;
    onCopySignedUrl: (asset: Asset) => Promise<void>;
    onCopyAssetId: (asset: Asset) => void;
}

export default function AssetPreviewModal({ isOpen, onClose, asset, allAssets, onNavigate, onDownload, onCopySignedUrl, onCopyAssetId }: AssetPreviewModalProps) {
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [copiedType, setCopiedType] = useState<'url' | 'id' | null>(null);
    const [videoLoading, setVideoLoading] = useState(false);
    const [videoError, setVideoError] = useState(false);

    const currentIndex = allAssets.findIndex(a => a?.id === asset?.id);
    const hasPrevious = currentIndex > 0;
    const hasNext = currentIndex < allAssets.length - 1;

    const handlePrevious = () => {
        if (hasPrevious) {
            onNavigate(allAssets[currentIndex - 1]);
        }
    };

    const handleNext = () => {
        if (hasNext) {
            onNavigate(allAssets[currentIndex + 1]);
        }
    };

    useEffect(() => {
        if (isOpen && asset) {
            // Direct S3 URL for preview (bucket has public access for domains)
            setPreviewUrl(asset.s3Url || null);
            setLoading(false);
            setError(null);
            setVideoLoading(asset.type === 'Video');
            setVideoError(false);
        } else {
            setPreviewUrl(null);
            setError(null);
            setLoading(false);
            setVideoLoading(false);
            setVideoError(false);
        }
    }, [asset, isOpen]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!isOpen) return;
            if (e.key === 'Escape') onClose();
            if (e.key === 'ArrowLeft' && hasPrevious) handlePrevious();
            if (e.key === 'ArrowRight' && hasNext) handleNext();
        };

        if (isOpen) {
            window.addEventListener('keydown', handleKeyDown);
            return () => window.removeEventListener('keydown', handleKeyDown);
        }
    }, [isOpen, currentIndex, allAssets, hasPrevious, hasNext]);

    useEffect(() => {
        if (copiedType) {
            const timer = setTimeout(() => setCopiedType(null), 2000);
            return () => clearTimeout(timer);
        }
    }, [copiedType]);

    const handleCopyUrl = async () => {
        await onCopySignedUrl(asset!);
        setCopiedType('url');
    };

    const handleCopyId = () => {
        onCopyAssetId(asset!);
        setCopiedType('id');
    };

    if (!isOpen || !asset) return null;

    const renderPreview = () => {
        if (loading) {
            return (
                <div className="flex items-center justify-center h-full">
                    <div className="text-center">
                        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent mb-2"></div>
                        <p className="text-xs text-gray-500">Loading preview...</p>
                    </div>
                </div>
            );
        }

        if (error || !previewUrl) {
            return (
                <div className="flex items-center justify-center h-full">
                    <div className="text-center">
                        <svg className="w-16 h-16 text-gray-300 mx-auto mb-2" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
                        </svg>
                        <p className="text-xs text-gray-500">{error || 'Preview not available'}</p>
                    </div>
                </div>
            );
        }

        switch (asset.type) {
            case 'Image':
                return (
                    <div className="flex items-center justify-center h-full p-4 bg-gray-50">
                        <img
                            src={previewUrl}
                            alt={asset.name}
                            className="max-w-full max-h-full object-contain rounded"
                        />
                    </div>
                );

            case 'Video':
                return (
                    <div className="flex items-center justify-center h-full p-4 bg-black relative">
                        {videoLoading && !videoError && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-10">
                                <div className="text-center">
                                    <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-white border-r-transparent mb-2"></div>
                                    <p className="text-xs text-white">Loading video...</p>
                                </div>
                            </div>
                        )}
                        {videoError ? (
                            <div className="text-center">
                                <svg className="w-16 h-16 text-gray-400 mx-auto mb-2" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
                                </svg>
                                <p className="text-sm text-gray-400 mb-3">Failed to load video</p>
                                <button
                                    onClick={() => onDownload(asset)}
                                    className="px-3 py-1.5 bg-white text-gray-900 rounded text-xs font-medium hover:bg-gray-100 transition-colors"
                                >
                                    Download Video
                                </button>
                            </div>
                        ) : (
                            <video
                                key={previewUrl}
                                src={previewUrl}
                                controls
                                preload="metadata"
                                className="max-w-full max-h-full rounded"
                                onLoadedMetadata={() => setVideoLoading(false)}
                                onCanPlay={() => setVideoLoading(false)}
                                onError={() => {
                                    setVideoLoading(false);
                                    setVideoError(true);
                                }}
                                onLoadStart={() => setVideoLoading(true)}
                            >
                                Your browser does not support video playback.
                            </video>
                        )}
                    </div>
                );

            case 'PDF':
                return (
                    <div className="h-full bg-gray-100">
                        <iframe
                            src={`${previewUrl}#toolbar=1&navpanes=0&scrollbar=1`}
                            className="w-full h-full border-0"
                            title={asset.name}
                        />
                    </div>
                );

            default:
                return (
                    <div className="flex flex-col items-center justify-center h-full">
                        <svg className="w-20 h-20 text-gray-300 mb-3" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
                        </svg>
                        <p className="text-sm font-medium text-gray-700 mb-1">{asset.name}</p>
                        <p className="text-xs text-gray-500 mb-4">Preview not available for this file type</p>
                        <button
                            onClick={() => onDownload(asset)}
                            className="px-3 py-1.5 bg-primary text-white rounded text-xs font-medium hover:opacity-90 transition-opacity"
                        >
                            Download File
                        </button>
                    </div>
                );
        }
    };

    return (
        <div className="fixed inset-0 bg-black/75 z-50 flex items-center justify-center p-4">
            {/* Navigation buttons */}
            {hasPrevious && (
                <button
                    onClick={handlePrevious}
                    className="absolute left-4 top-1/2 -translate-y-1/2 p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors z-10"
                    title="Previous (←)"
                >
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                </button>
            )}

            {hasNext && (
                <button
                    onClick={handleNext}
                    className="absolute right-4 top-1/2 -translate-y-1/2 p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors z-10"
                    title="Next (→)"
                >
                    <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                </button>
            )}

            {/* Main content */}
            <div className="bg-white rounded-lg shadow-2xl w-full max-w-5xl h-[85vh] flex flex-col">
                {/* Header */}
                <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-semibold text-gray-900 truncate">{asset.name}</h3>
                        <div className="flex items-center gap-3 mt-1">
                            <span className="text-xs text-gray-500">{asset.type}</span>
                            <span className="text-xs text-gray-400">•</span>
                            <span className="text-xs text-gray-500">{asset.size}</span>
                            <span className="text-xs text-gray-400">•</span>
                            <span className="text-xs text-gray-500">{asset.created}</span>
                            {allAssets.length > 1 && (
                                <>
                                    <span className="text-xs text-gray-400">•</span>
                                    <span className="text-xs text-gray-500">
                                        {currentIndex + 1} of {allAssets.length}
                                    </span>
                                </>
                            )}
                        </div>
                    </div>
                    <div className="flex items-center gap-2 ml-4">
                        <button
                            onClick={handleCopyUrl}
                            className="px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded text-xs font-medium transition-colors flex items-center gap-1.5"
                            title="Copy signed URL"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                            </svg>
                            {copiedType === 'url' ? 'Copied!' : 'Copy URL'}
                        </button>
                        <button
                            onClick={handleCopyId}
                            className="px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded text-xs font-medium transition-colors flex items-center gap-1.5"
                            title="Copy asset ID"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                            </svg>
                            {copiedType === 'id' ? 'Copied!' : 'Copy ID'}
                        </button>
                        {previewUrl && (
                            <button
                                onClick={() => onDownload(asset)}
                                className="px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded text-xs font-medium transition-colors flex items-center gap-1.5"
                            >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                </svg>
                                Download
                            </button>
                        )}
                        <button
                            onClick={onClose}
                            className="p-1.5 hover:bg-gray-100 rounded transition-colors"
                            title="Close (Esc)"
                        >
                            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Preview area */}
                <div className="flex-1 overflow-hidden">
                    {renderPreview()}
                </div>
            </div>
        </div>
    );
}
