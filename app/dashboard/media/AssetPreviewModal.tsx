"use client";
import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { loadSignedUrl } from '@/shared/utils/s3Upload';
import { ACTIVE_ENV } from '@/shared/config/api';

interface PreviewVariant {
    s3Url: string;
    s3Key: string;
    fileType: string;
    assetId: string;
    size: number;
}

interface Asset {
    id: string;
    type: string;
    name: string;
    created: string;
    size: string;
    s3Url?: string;
    s3Key?: string;
    private?: boolean;
    previewUrl?: string;
    preview?: PreviewVariant[];
}

interface PaginationInfo {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
    hasMore: boolean;
}

interface AssetPreviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    asset: Asset | null;
    allAssets: Asset[];
    onNavigate: (asset: Asset) => void;
    onDownload: (asset: Asset) => Promise<void>;
    onCopySignedUrl: (asset: Asset) => Promise<void>;
    onCopyAssetId: (asset: Asset) => void;
    onDelete?: (asset: Asset) => Promise<void>;
    // Pagination support
    pagination?: PaginationInfo;
    onLoadPage?: (page: number) => Promise<Asset[]>;
    loadedPages?: Set<number>;
}

// Image cache to store loaded images
const imageCache = new Map<string, HTMLImageElement>();

// Preload an image and cache it
const preloadImage = (url: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
        if (imageCache.has(url)) {
            resolve(imageCache.get(url)!);
            return;
        }

        const img = new Image();
        img.onload = () => {
            imageCache.set(url, img);
            resolve(img);
        };
        img.onerror = reject;
        img.src = url;
    });
};

// Preload range constants
const INITIAL_PRELOAD_COUNT = 10; // Initial preload: 10 forward, 10 backward
const BUFFER_THRESHOLD = 5; // When 5 images remain, load more
const LOAD_MORE_COUNT = 5; // Load 5 more images when threshold reached

// Helper function to get the best preview URL for an image asset
const getImagePreviewUrl = (asset: Asset): string | null => {
    if (asset.type !== 'Image') return asset.s3Url || null;

    // Try to find an AVIF preview first (or any image preview)
    if (asset.preview && Array.isArray(asset.preview) && asset.preview.length > 0) {
        // Prefer AVIF, then any other image preview
        const avifPreview = asset.preview.find(p => p.fileType === 'image/avif');
        if (avifPreview?.s3Url) {
            return avifPreview.s3Url;
        }
        // Fallback to first available preview
        const firstPreview = asset.preview[0];
        if (firstPreview?.s3Url) {
            return firstPreview.s3Url;
        }
    }

    // Fallback to original s3Url
    return asset.s3Url || null;
};

// Helper function to get the original URL (for downloads)
const getOriginalUrl = (asset: Asset): string | null => {
    return asset.s3Url || null;
};

// Thumbnail dimensions for virtual scrolling
const THUMBNAIL_WIDTH = 64; // w-16 = 64px
const THUMBNAIL_GAP = 8; // gap-2 = 8px
const THUMBNAIL_TOTAL_WIDTH = THUMBNAIL_WIDTH + THUMBNAIL_GAP;
const VISIBLE_BUFFER = 10; // Extra thumbnails to render on each side

export default function AssetPreviewModal({ isOpen, onClose, asset, allAssets, onNavigate, onDownload, onCopySignedUrl, onCopyAssetId, onDelete, pagination, onLoadPage, loadedPages }: AssetPreviewModalProps) {
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [imageLoaded, setImageLoaded] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [copiedType, setCopiedType] = useState<'url' | 'id' | null>(null);
    const [videoLoading, setVideoLoading] = useState(false);
    const [videoError, setVideoError] = useState(false);
    const [isNavigating, setIsNavigating] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [signedAssetUrls, setSignedAssetUrls] = useState<Record<string, string>>({});

    // Virtual scrolling state
    const [scrollLeft, setScrollLeft] = useState(0);
    const [containerWidth, setContainerWidth] = useState(0);

    // Track loading pages with ref to avoid re-render cycles
    const loadingPagesRef = useRef<Set<number>>(new Set());
    const [, forceUpdate] = useState(0);

    // Ref to track latest allAssets for use in callbacks (avoids stale closures)
    const allAssetsRef = useRef<Asset[]>(allAssets);
    allAssetsRef.current = allAssets;

    // Track preloaded range
    const preloadedRef = useRef<Set<string>>(new Set());
    const preloadRangeRef = useRef<{ minIndex: number; maxIndex: number }>({ minIndex: -1, maxIndex: -1 });
    const initialLoadDoneRef = useRef(false);
    const thumbnailContainerRef = useRef<HTMLDivElement>(null);
    const modalContainerRef = useRef<HTMLDivElement>(null);

    // Touch swipe handling
    const touchStartRef = useRef<{ x: number; y: number } | null>(null);
    const touchEndRef = useRef<{ x: number; y: number } | null>(null);
    const minSwipeDistance = 50; // Minimum swipe distance in pixels

    // Total items count (from pagination or allAssets length)
    const totalItems = pagination?.totalItems || allAssets.length;
    const itemsPerPage = pagination?.itemsPerPage || 50;

    const currentIndex = allAssets.findIndex(a => a?.id === asset?.id);
    const hasPrevious = pagination ? currentIndex > 0 || pagination.currentPage > 1 : currentIndex > 0;
    const hasNext = pagination ? currentIndex < allAssets.length - 1 || pagination.hasMore : currentIndex < allAssets.length - 1;

    // Calculate visible range for virtual scrolling
    const visibleRange = useMemo(() => {
        const startIndex = Math.max(0, Math.floor(scrollLeft / THUMBNAIL_TOTAL_WIDTH) - VISIBLE_BUFFER);
        const visibleCount = Math.ceil(containerWidth / THUMBNAIL_TOTAL_WIDTH) + (VISIBLE_BUFFER * 2);
        const endIndex = Math.min(totalItems - 1, startIndex + visibleCount);
        return { startIndex, endIndex };
    }, [scrollLeft, containerWidth, totalItems]);

    // Load pages as needed when scrolling through thumbnails
    const loadPageForIndex = useCallback(async (index: number) => {
        if (!pagination || !onLoadPage) return;

        const pageForIndex = Math.floor(index / itemsPerPage) + 1;

        // Check if currently loading - but don't skip if loadedPages says it's loaded
        // because the asset might not be in the array yet
        if (loadingPagesRef.current.has(pageForIndex)) return;

        // Check if asset is actually available at this index
        const assetAtIndex = allAssetsRef.current[index];
        if (assetAtIndex) return; // Asset already loaded, no need to fetch

        // Mark as loading
        loadingPagesRef.current.add(pageForIndex);
        forceUpdate(n => n + 1); // Trigger re-render to show loading state

        try {
            await onLoadPage(pageForIndex);
        } finally {
            loadingPagesRef.current.delete(pageForIndex);
            forceUpdate(n => n + 1); // Trigger re-render to update thumbnails
        }
    }, [pagination, onLoadPage, itemsPerPage]);

    // Preload pages for visible range
    useEffect(() => {
        if (!pagination || !onLoadPage) return;

        const { startIndex, endIndex } = visibleRange;
        const startPage = Math.floor(startIndex / itemsPerPage) + 1;
        const endPage = Math.floor(endIndex / itemsPerPage) + 1;

        for (let page = startPage; page <= endPage; page++) {
            if (!loadedPages?.has(page) && !loadingPagesRef.current.has(page)) {
                loadPageForIndex((page - 1) * itemsPerPage);
            }
        }
    }, [visibleRange, pagination, onLoadPage, itemsPerPage, loadedPages, loadPageForIndex]);

    // Preload images in a specific range
    const preloadImagesInRange = useCallback((startIndex: number, endIndex: number) => {
        const imagesToPreload: { asset: Asset; url: string }[] = [];

        for (let i = startIndex; i <= endIndex; i++) {
            if (i >= 0 && i < allAssets.length) {
                const assetToPreload = allAssets[i];
                if (assetToPreload?.type === 'Image') {
                    // Use preview URL if available for preloading
                    const preloadUrl = getImagePreviewUrl(assetToPreload);
                    if (preloadUrl && !preloadedRef.current.has(preloadUrl)) {
                        imagesToPreload.push({ asset: assetToPreload, url: preloadUrl });
                        preloadedRef.current.add(preloadUrl);
                    }
                }
            }
        }

        // Preload in background
        imagesToPreload.forEach(({ url }) => {
            preloadImage(url).catch(() => {
                // Remove from preloaded set if failed
                preloadedRef.current.delete(url);
            });
        });

        // Update preload range
        if (preloadRangeRef.current.minIndex === -1) {
            preloadRangeRef.current.minIndex = startIndex;
            preloadRangeRef.current.maxIndex = endIndex;
        } else {
            preloadRangeRef.current.minIndex = Math.min(preloadRangeRef.current.minIndex, startIndex);
            preloadRangeRef.current.maxIndex = Math.max(preloadRangeRef.current.maxIndex, endIndex);
        }
    }, [allAssets]);

    // Initial preload: 10 forward and 10 backward
    const initialPreload = useCallback((index: number) => {
        if (initialLoadDoneRef.current) return;

        const startIndex = Math.max(0, index - INITIAL_PRELOAD_COUNT);
        const endIndex = Math.min(allAssets.length - 1, index + INITIAL_PRELOAD_COUNT);

        preloadImagesInRange(startIndex, endIndex);
        initialLoadDoneRef.current = true;
    }, [allAssets.length, preloadImagesInRange]);

    // Check if we need to load more images based on current position
    const checkAndLoadMore = useCallback((index: number) => {
        const { minIndex, maxIndex } = preloadRangeRef.current;

        // Check forward buffer: if we're within BUFFER_THRESHOLD of the max preloaded index
        const forwardRemaining = maxIndex - index;
        if (forwardRemaining <= BUFFER_THRESHOLD && maxIndex < allAssets.length - 1) {
            const newEndIndex = Math.min(allAssets.length - 1, maxIndex + LOAD_MORE_COUNT);
            preloadImagesInRange(maxIndex + 1, newEndIndex);
        }

        // Check backward buffer: if we're within BUFFER_THRESHOLD of the min preloaded index
        const backwardRemaining = index - minIndex;
        if (backwardRemaining <= BUFFER_THRESHOLD && minIndex > 0) {
            const newStartIndex = Math.max(0, minIndex - LOAD_MORE_COUNT);
            preloadImagesInRange(newStartIndex, minIndex - 1);
        }
    }, [allAssets.length, preloadImagesInRange]);

    const handlePrevious = useCallback(async () => {
        if (hasPrevious && !isNavigating) {
            setIsNavigating(true);
            setImageLoaded(false);
            const prevIndex = currentIndex - 1;

            // Check bounds
            if (prevIndex < 0) {
                setTimeout(() => setIsNavigating(false), 100);
                return;
            }

            // Check if we have the previous asset already loaded
            if (prevIndex < allAssets.length && allAssets[prevIndex]) {
                onNavigate(allAssets[prevIndex]);
                checkAndLoadMore(prevIndex);
                setTimeout(() => setIsNavigating(false), 100);
            } else if (pagination && onLoadPage) {
                // Need to load the page containing the previous asset
                const prevPage = Math.floor(prevIndex / itemsPerPage) + 1;

                // Always try to load the page if asset isn't available
                // Even if loadedPages says it's loaded, the asset might not be at this index
                if (!loadingPagesRef.current.has(prevPage)) {
                    loadingPagesRef.current.add(prevPage);
                    forceUpdate(n => n + 1);
                    try {
                        const newAssets = await onLoadPage(prevPage);
                        // After loading, navigate to the correct asset
                        const targetIndexInPage = prevIndex % itemsPerPage;
                        if (newAssets && newAssets[targetIndexInPage]) {
                            onNavigate(newAssets[targetIndexInPage]);
                        } else if (newAssets && newAssets.length > 0) {
                            // Fallback to last asset of the page
                            onNavigate(newAssets[newAssets.length - 1]);
                        } else {
                            // If onLoadPage returns empty, check the ref for latest state
                            const latestAssets = allAssetsRef.current;
                            if (latestAssets[prevIndex]) {
                                onNavigate(latestAssets[prevIndex]);
                            }
                        }
                    } finally {
                        loadingPagesRef.current.delete(prevPage);
                        forceUpdate(n => n + 1);
                        setTimeout(() => setIsNavigating(false), 100);
                    }
                } else {
                    // Page is currently loading, wait and check ref
                    setTimeout(() => {
                        const latestAssets = allAssetsRef.current;
                        if (latestAssets[prevIndex]) {
                            onNavigate(latestAssets[prevIndex]);
                        }
                        setIsNavigating(false);
                    }, 100);
                }
            } else {
                setTimeout(() => setIsNavigating(false), 100);
            }
        }
    }, [hasPrevious, isNavigating, currentIndex, allAssets, onNavigate, checkAndLoadMore, pagination, onLoadPage, itemsPerPage]);

    const handleNext = useCallback(async () => {
        if (hasNext && !isNavigating) {
            setIsNavigating(true);
            setImageLoaded(false);
            const nextIndex = currentIndex + 1;

            // Check if the next index is within bounds (based on total items, not array length)
            if (nextIndex >= totalItems) {
                setTimeout(() => setIsNavigating(false), 100);
                return;
            }

            // Check if we have the next asset already loaded in allAssets
            if (nextIndex < allAssets.length && allAssets[nextIndex]) {
                onNavigate(allAssets[nextIndex]);
                checkAndLoadMore(nextIndex);
                setTimeout(() => setIsNavigating(false), 100);
            } else if (pagination && onLoadPage) {
                // Need to load the page containing the next asset
                const nextPage = Math.floor(nextIndex / itemsPerPage) + 1;

                // Always try to load the page if asset isn't available
                // Even if loadedPages says it's loaded, the asset might not be at this index
                if (!loadingPagesRef.current.has(nextPage)) {
                    loadingPagesRef.current.add(nextPage);
                    forceUpdate(n => n + 1);
                    try {
                        const newAssets = await onLoadPage(nextPage);
                        // After loading, navigate to the correct asset
                        const targetIndexInPage = nextIndex % itemsPerPage;
                        if (newAssets && newAssets[targetIndexInPage]) {
                            onNavigate(newAssets[targetIndexInPage]);
                        } else if (newAssets && newAssets[0]) {
                            // Fallback to first asset if target not found
                            onNavigate(newAssets[0]);
                        } else {
                            // If onLoadPage returns empty (already loaded), check the ref for latest state
                            const latestAssets = allAssetsRef.current;
                            if (latestAssets[nextIndex]) {
                                onNavigate(latestAssets[nextIndex]);
                            }
                        }
                    } finally {
                        loadingPagesRef.current.delete(nextPage);
                        forceUpdate(n => n + 1);
                        setTimeout(() => setIsNavigating(false), 100);
                    }
                } else {
                    // Page is currently loading, wait and check ref
                    setTimeout(() => {
                        const latestAssets = allAssetsRef.current;
                        if (latestAssets[nextIndex]) {
                            onNavigate(latestAssets[nextIndex]);
                        }
                        setIsNavigating(false);
                    }, 100);
                }
            } else {
                setTimeout(() => setIsNavigating(false), 100);
            }
        }
    }, [hasNext, isNavigating, currentIndex, allAssets, onNavigate, checkAndLoadMore, pagination, onLoadPage, itemsPerPage, totalItems]);

    // Touch swipe handlers
    const handleTouchStart = useCallback((e: React.TouchEvent) => {
        touchEndRef.current = null;
        touchStartRef.current = {
            x: e.targetTouches[0].clientX,
            y: e.targetTouches[0].clientY
        };
    }, []);

    const handleTouchMove = useCallback((e: React.TouchEvent) => {
        touchEndRef.current = {
            x: e.targetTouches[0].clientX,
            y: e.targetTouches[0].clientY
        };
    }, []);

    const handleTouchEnd = useCallback(() => {
        if (!touchStartRef.current || !touchEndRef.current) return;

        const distanceX = touchStartRef.current.x - touchEndRef.current.x;
        const distanceY = touchStartRef.current.y - touchEndRef.current.y;
        const isHorizontalSwipe = Math.abs(distanceX) > Math.abs(distanceY);

        if (isHorizontalSwipe && Math.abs(distanceX) > minSwipeDistance) {
            if (distanceX > 0) {
                // Swiped left -> go to next
                handleNext();
            } else {
                // Swiped right -> go to previous
                handlePrevious();
            }
        }

        touchStartRef.current = null;
        touchEndRef.current = null;
    }, [handleNext, handlePrevious, minSwipeDistance]);

    useEffect(() => {
        const loadSignedUrlForAsset = async () => {
            if (!asset?.s3Url || !asset?.s3Key || !asset?.private) {
                return;
            }

            try {
                const bucketName = `${process.env.NEXT_PUBLIC_CLIENT_PRIVATE_BUCKET_NAME}-${ACTIVE_ENV}-private`;
                
                const result = await loadSignedUrl({
                    s3Url: asset.s3Url,
                    bucketName,
                    expireTime: 3600,
                    forceDownload: false,
                });

                if (result.success && result.signedUrl) {
                    setSignedAssetUrls(prev => ({
                        ...prev,
                        [asset.id]: result.signedUrl as string,
                    }));
                }
            } catch (error) {
                console.error('Failed to generate signed asset URL:', error);
            }
        };

        loadSignedUrlForAsset();
    }, [asset?.id, asset?.s3Url, asset?.s3Key, asset?.private]);

    useEffect(() => {
        if (isOpen && asset) {
            // For images, use signed URL if available (for private assets), otherwise preview/original
            let displayUrl: string | null = null;

            if (asset.type === 'Image') {
                // Check if there's a signed URL for this asset (private)
                const signedUrl = signedAssetUrls[asset.id];
                if (signedUrl) {
                    displayUrl = signedUrl;
                } else {
                    displayUrl = getImagePreviewUrl(asset);
                }
            } else {
                // For non-images, check if signed URL is available, otherwise use s3Url
                const signedUrl = signedAssetUrls[asset.id];
                displayUrl = signedUrl || (asset.s3Url || null);
            }

            setPreviewUrl(displayUrl);
            setLoading(false);
            setError(null);
            setVideoLoading(asset.type === 'Video');
            setVideoError(false);

            // Check if image is already cached
            if (asset.type === 'Image' && asset.s3Url && imageCache.has(asset.s3Url)) {
                setImageLoaded(true);
            } else {
                setImageLoaded(false);
            }

            // Initial preload when modal opens
            initialPreload(currentIndex);

            // Also check if we need more preloading based on current position
            if (initialLoadDoneRef.current) {
                checkAndLoadMore(currentIndex);
            }
        } else {
            setPreviewUrl(null);
            setError(null);
            setLoading(false);
            setVideoLoading(false);
            setVideoError(false);
            setImageLoaded(false);
        }
    }, [asset, isOpen, currentIndex, initialPreload, checkAndLoadMore, signedAssetUrls]);

    // Reset preload state when modal closes
    useEffect(() => {
        if (!isOpen) {
            preloadedRef.current.clear();
            preloadRangeRef.current = { minIndex: -1, maxIndex: -1 };
            initialLoadDoneRef.current = false;
            loadingPagesRef.current.clear();
        }
    }, [isOpen]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!isOpen) return;
            if (e.key === 'Escape') {
                if (isFullscreen) {
                    setIsFullscreen(false);
                } else {
                    onClose();
                }
            }
            if (e.key === 'ArrowLeft' && hasPrevious) handlePrevious();
            if (e.key === 'ArrowRight' && hasNext) handleNext();
            if (e.key === 'f' || e.key === 'F') setIsFullscreen(prev => !prev);
        };

        if (isOpen) {
            window.addEventListener('keydown', handleKeyDown);
            return () => window.removeEventListener('keydown', handleKeyDown);
        }
    }, [isOpen, hasPrevious, hasNext, handlePrevious, handleNext, onClose, isFullscreen]);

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

    const handleDownload = useCallback(async () => {
        if (isDownloading || !asset) return;
        setIsDownloading(true);
        try {
            await onDownload(asset);
        } finally {
            setIsDownloading(false);
        }
    }, [isDownloading, asset, onDownload]);

    const handleImageLoad = useCallback(() => {
        setImageLoaded(true);
        // Cache the current image
        if (previewUrl && !imageCache.has(previewUrl)) {
            const img = new Image();
            img.src = previewUrl;
            imageCache.set(previewUrl, img);
        }
    }, [previewUrl]);

    // Scroll thumbnail into view when current asset changes (works with virtual scrolling)
    useEffect(() => {
        if (thumbnailContainerRef.current && currentIndex >= 0) {
            const container = thumbnailContainerRef.current;
            // Calculate scroll position to center the current thumbnail
            const targetScrollLeft = (currentIndex * THUMBNAIL_TOTAL_WIDTH) - (containerWidth / 2) + (THUMBNAIL_WIDTH / 2);
            container.scrollTo({
                left: Math.max(0, targetScrollLeft),
                behavior: 'smooth'
            });
        }
    }, [currentIndex, containerWidth]);

    // Update container width on resize
    useEffect(() => {
        const updateWidth = () => {
            if (thumbnailContainerRef.current) {
                setContainerWidth(thumbnailContainerRef.current.clientWidth);
            }
        };

        updateWidth();
        window.addEventListener('resize', updateWidth);
        return () => window.removeEventListener('resize', updateWidth);
    }, [isOpen]);

    // Handle thumbnail click navigation
    const handleThumbnailClick = useCallback((clickedAsset: Asset, index: number) => {
        if (clickedAsset.id !== asset?.id) {
            setIsNavigating(true);
            setImageLoaded(false);
            onNavigate(clickedAsset);
            checkAndLoadMore(index);
            setTimeout(() => setIsNavigating(false), 100);
        }
    }, [asset, onNavigate, checkAndLoadMore]);

    // Toggle fullscreen mode
    const toggleFullscreen = useCallback(() => {
        setIsFullscreen(prev => !prev);
    }, []);

    // Handle delete with confirmation
    const handleDeleteClick = useCallback(() => {
        setIsDeleteConfirmOpen(true);
    }, []);

    const handleConfirmDelete = useCallback(async () => {
        if (!asset || !onDelete || isDeleting) return;
        setIsDeleting(true);
        try {
            await onDelete(asset);
            setIsDeleteConfirmOpen(false);
            // Navigate to next/previous asset or close modal
            if (hasNext) {
                handleNext();
            } else if (hasPrevious) {
                handlePrevious();
            } else {
                onClose();
            }
        } catch (error) {
            console.error('Delete failed:', error);
        } finally {
            setIsDeleting(false);
        }
    }, [asset, onDelete, isDeleting, hasNext, hasPrevious, handleNext, handlePrevious, onClose]);

    const handleCancelDelete = useCallback(() => {
        setIsDeleteConfirmOpen(false);
    }, []);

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
                    <div className="flex items-center justify-center h-full p-4 bg-gray-50 relative">
                        {/* Loading skeleton with blur placeholder */}
                        {!imageLoaded && (
                            <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
                                <div className="text-center">
                                    <div className="inline-block h-10 w-10 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent mb-3"></div>
                                    <p className="text-sm text-gray-500">Loading image...</p>
                                    <p className="text-xs text-gray-400 mt-1">Size: {asset.size}</p>
                                </div>
                            </div>
                        )}
                        {/* Main image with fade-in transition */}
                        <img
                            key={previewUrl}
                            src={previewUrl}
                            alt={asset.name}
                            className={`max-w-full max-h-full object-contain rounded transition-opacity duration-300 ${imageLoaded ? 'opacity-100' : 'opacity-0'
                                }`}
                            onLoad={handleImageLoad}
                            loading="eager"
                            decoding="async"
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
        <div className={`fixed inset-0 z-50 flex items-center justify-center ${isFullscreen ? 'bg-black' : 'bg-black/75 p-4'}`}>
            {/* Main content */}
            <div
                ref={modalContainerRef}
                className={`bg-white shadow-2xl flex flex-col relative ${isFullscreen
                    ? 'w-full h-full rounded-none'
                    : 'rounded-lg w-full max-w-5xl h-[85vh]'
                    }`}
            >
                {/* Navigation buttons - inside the modal */}
                {hasPrevious && (
                    <button
                        onClick={handlePrevious}
                        disabled={isNavigating}
                        className="absolute left-2 top-1/2 -translate-y-1/2 p-2 bg-black/50 hover:bg-black/70 rounded-full transition-colors z-10 disabled:opacity-50"
                        title="Previous (←)"
                    >
                        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                )}

                {hasNext && (
                    <button
                        onClick={handleNext}
                        disabled={isNavigating}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-black/50 hover:bg-black/70 rounded-full transition-colors z-10 disabled:opacity-50"
                        title="Next (→)"
                    >
                        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                    </button>
                )}
                {/* Header */}
                <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between bg-white">
                    <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-semibold truncate text-gray-900">{asset.name}</h3>
                        <div className="flex items-center gap-3 mt-1">
                            <span className="text-xs text-gray-500">{asset.type}</span>
                            <span className="text-xs text-gray-400">•</span>
                            <span className="text-xs text-gray-500">{asset.size}</span>
                            <span className="text-xs text-gray-400">•</span>
                            <span className="text-xs text-gray-500">{asset.created}</span>
                            {totalItems > 1 && (
                                <>
                                    <span className="text-xs text-gray-400">•</span>
                                    <span className="text-xs text-gray-500">
                                        {currentIndex + 1} of {totalItems}
                                    </span>
                                </>
                            )}
                        </div>
                    </div>
                    <div className="flex items-center gap-2 ml-4">
                        <button
                            onClick={handleCopyUrl}
                            className="px-2.5 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700"
                            title="Copy signed URL"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                            </svg>
                            {copiedType === 'url' ? 'Copied!' : 'Copy URL'}
                        </button>
                        <button
                            onClick={handleCopyId}
                            className="px-2.5 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700"
                            title="Copy asset ID"
                        >
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                            </svg>
                            {copiedType === 'id' ? 'Copied!' : 'Copy ID'}
                        </button>
                        {previewUrl && (
                            <button
                                onClick={handleDownload}
                                disabled={isDownloading}
                                className="px-2.5 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 disabled:opacity-70 disabled:cursor-not-allowed bg-gray-100 hover:bg-gray-200 text-gray-700"
                            >
                                {isDownloading ? (
                                    <>
                                        <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Downloading...
                                    </>
                                ) : (
                                    <>
                                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                        </svg>
                                        Download
                                    </>
                                )}
                            </button>
                        )}
                        {/* Delete button */}
                        {onDelete && (
                            <button
                                onClick={handleDeleteClick}
                                className="px-2.5 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 bg-red-50 hover:bg-red-100 text-red-600"
                                title="Delete asset"
                            >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                                Delete
                            </button>
                        )}
                        {/* Fullscreen toggle button */}
                        <button
                            onClick={toggleFullscreen}
                            className="p-1.5 rounded transition-colors hover:bg-gray-100 text-gray-600"
                            title={isFullscreen ? "Exit fullscreen (F)" : "Fullscreen (F)"}
                        >
                            {isFullscreen ? (
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5l5.25 5.25" />
                                </svg>
                            ) : (
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15" />
                                </svg>
                            )}
                        </button>
                        <button
                            onClick={onClose}
                            className="p-1.5 rounded transition-colors hover:bg-gray-100 text-gray-600"
                            title="Close (Esc)"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Preview area - with touch swipe support */}
                <div
                    className="flex-1 overflow-hidden"
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                >
                    {renderPreview()}
                </div>

                {/* Thumbnail strip at bottom - virtualized */}
                {(allAssets.length > 1 || (pagination && totalItems > 1)) && (
                    <div className="border-t border-gray-200 bg-gray-50">
                        <div
                            ref={thumbnailContainerRef}
                            className="overflow-x-auto scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-transparent p-3"
                            style={{ scrollbarWidth: 'thin' }}
                            onScroll={(e) => {
                                const target = e.target as HTMLDivElement;
                                setScrollLeft(target.scrollLeft);
                            }}
                            onWheel={(e) => {
                                // Convert vertical scroll to horizontal scroll
                                if (thumbnailContainerRef.current) {
                                    e.preventDefault();
                                    thumbnailContainerRef.current.scrollLeft += e.deltaY;
                                }
                            }}
                        >
                            {/* Virtual scroll container with total width */}
                            <div
                                className="relative"
                                style={{
                                    width: `${totalItems * THUMBNAIL_TOTAL_WIDTH - THUMBNAIL_GAP}px`,
                                    height: '64px'
                                }}
                                ref={(el) => {
                                    if (el && containerWidth === 0) {
                                        setContainerWidth(el.parentElement?.clientWidth || 800);
                                    }
                                }}
                            >
                                {/* Render only visible thumbnails */}
                                {Array.from({ length: visibleRange.endIndex - visibleRange.startIndex + 1 }, (_, i) => {
                                    const index = visibleRange.startIndex + i;
                                    const thumbAsset = allAssets[index];
                                    const isCurrentAsset = thumbAsset?.id === asset?.id;
                                    const isLoaded = !!thumbAsset;
                                    const thumbnailUrl = thumbAsset?.type === 'Image' ? getImagePreviewUrl(thumbAsset) : null;
                                    const pageForIndex = Math.floor(index / itemsPerPage) + 1;
                                    const isPageLoading = loadingPagesRef.current.has(pageForIndex);
                                    const isPageLoaded = loadedPages?.has(pageForIndex);

                                    // Auto-trigger page load if not loaded and not loading
                                    if (!isLoaded && !isPageLoading && !isPageLoaded && pagination && onLoadPage) {
                                        // Use setTimeout to avoid calling during render
                                        setTimeout(() => loadPageForIndex(index), 0);
                                    }

                                    return (
                                        <button
                                            key={thumbAsset?.id || `placeholder-${index}`}
                                            data-thumbnail
                                            onClick={() => {
                                                if (isLoaded) {
                                                    handleThumbnailClick(thumbAsset, index);
                                                } else if (!isPageLoading) {
                                                    loadPageForIndex(index);
                                                }
                                            }}
                                            className={`absolute w-16 h-16 rounded-lg overflow-hidden transition-all duration-200 ${isCurrentAsset
                                                ? 'ring-2 ring-primary ring-offset-2 scale-105'
                                                : 'hover:ring-2 hover:ring-gray-300 ring-offset-white opacity-70 hover:opacity-100'
                                                } ring-offset-white`}
                                            style={{
                                                left: `${index * THUMBNAIL_TOTAL_WIDTH}px`,
                                                top: 0
                                            }}
                                            title={thumbAsset?.name || `Loading asset ${index + 1}...`}
                                        >
                                            {!isLoaded ? (
                                                // Loading spinner for unloaded asset - always show spinner since we auto-load
                                                <div className="w-full h-full flex items-center justify-center bg-gray-100">
                                                    <svg className="w-5 h-5 text-gray-400 animate-spin" fill="none" viewBox="0 0 24 24">
                                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                                                    </svg>
                                                </div>
                                            ) : thumbnailUrl ? (
                                                <img
                                                    src={thumbnailUrl}
                                                    alt={thumbAsset.name}
                                                    className="w-full h-full object-cover"
                                                    loading="lazy"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center bg-gray-200">
                                                    {thumbAsset.type === 'Video' ? (
                                                        <svg className="w-6 h-6 text-purple-500" fill="currentColor" viewBox="0 0 20 20">
                                                            <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
                                                        </svg>
                                                    ) : thumbAsset.type === 'PDF' ? (
                                                        <svg className="w-6 h-6 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                                                            <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
                                                        </svg>
                                                    ) : (
                                                        <svg className="w-6 h-6 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                                                            <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
                                                        </svg>
                                                    )}
                                                </div>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                        {/* Show current position indicator */}
                        {pagination && totalItems > allAssets.length && (
                            <div className="px-3 pb-2 text-xs text-gray-500 text-center">
                                {currentIndex + 1} of {totalItems}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Preload hidden images for faster navigation - uses extended range */}
            <div className="hidden">
                {allAssets.slice(
                    Math.max(0, currentIndex - INITIAL_PRELOAD_COUNT),
                    Math.min(allAssets.length, currentIndex + INITIAL_PRELOAD_COUNT + 1)
                ).map((a, idx) => {
                    if (a?.type === 'Image' && a.id !== asset?.id) {
                        // Use preview URL if available for preloading
                        const preloadUrl = getImagePreviewUrl(a);
                        if (preloadUrl) {
                            return (
                                <link
                                    key={a.id || idx}
                                    rel="preload"
                                    as="image"
                                    href={preloadUrl}
                                />
                            );
                        }
                    }
                    return null;
                })}
            </div>

            {/* Delete Confirmation Modal */}
            {isDeleteConfirmOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60]" onClick={handleCancelDelete}>
                    <div
                        className="bg-white rounded-lg shadow-xl w-full max-w-sm mx-4"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="px-5 py-4 border-b border-gray-200">
                            <h3 className="text-base font-semibold text-gray-900">Delete Asset</h3>
                        </div>
                        <div className="px-5 py-6">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="flex-shrink-0 w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                                    <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-gray-900 break-all">{asset?.name}</p>
                                </div>
                            </div>
                            <p className="text-xs text-gray-500">
                                Are you sure you want to delete this asset? This action cannot be undone.
                            </p>
                        </div>
                        <div className="px-5 py-3 bg-gray-50 rounded-b-lg flex items-center justify-end gap-2">
                            <button
                                onClick={handleCancelDelete}
                                disabled={isDeleting}
                                className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleConfirmDelete}
                                disabled={isDeleting}
                                className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                            >
                                {isDeleting ? (
                                    <>
                                        <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Deleting...
                                    </>
                                ) : (
                                    'Delete'
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
