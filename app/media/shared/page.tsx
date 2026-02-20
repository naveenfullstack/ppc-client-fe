"use client";

import { useState, useEffect, useRef, Suspense, useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { jwtVerify, SignJWT } from 'jose';
import axios from 'axios';
import { API_ENDPOINTS, API_HEADERS } from "@/shared/config/api";
import WebsiteHeader from "@/shared/components/header/websiteHeader";
import WebsiteFooter from "@/shared/components/footer/websiteFooter";

export const dynamic = 'force-dynamic';

// Session storage key for guest token
const GUEST_TOKEN_KEY = 'pepcut_shared_guest_token';
const GUEST_TOKEN_DATA_KEY = 'pepcut_shared_token_data';

interface ShareTokenPayload {
    createdUserId: any;
    folder: boolean;
    folderId: string;
    folderName: string;
    workspaceId: string;
    passwordProtection: boolean;
    password: string | null;
    linkExpireDate: string | null;
    allowDownload: boolean;
    includeSubfolders: boolean;
    createdAt: string;
    createdBy: string | null;
    createdByEmail: string | null;
}

interface FolderItem {
    id: string;
    type: string;
    name: string;
    created: string;
    size: string;
    parentId: string | null;
    s3Url?: string;
    s3Key?: string;
    private?: boolean;
    preview?: any[];
}

// Helper function to format file size
const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// Helper function to get file type category
const getFileTypeCategory = (mimeType: string): string => {
    if (mimeType.startsWith('image/')) return 'Image';
    if (mimeType.startsWith('video/')) return 'Video';
    if (mimeType.includes('pdf')) return 'PDF';
    if (mimeType.includes('document') || mimeType.includes('word')) return 'Document';
    if (mimeType.includes('sheet') || mimeType.includes('excel')) return 'Spreadsheet';
    return 'File';
};

// Helper function to get preview URL
const getAssetPreviewUrl = (asset: any): string | null => {
    if (asset.type !== 'Image') return null;
    if (asset.preview && Array.isArray(asset.preview) && asset.preview.length > 0) {
        const avifPreview = asset.preview.find((p: any) => p.fileType === 'image/avif');
        if (avifPreview?.s3Url) return avifPreview.s3Url;
        const firstPreview = asset.preview[0];
        if (firstPreview?.s3Url) return firstPreview.s3Url;
    }
    return asset.s3Url || null;
};

// Hash password using SHA-256
const hashPassword = async (password: string): Promise<string> => {
    const encoder = new TextEncoder();
    const data = encoder.encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};

function SharedMediaContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [mounted, setMounted] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Token and auth state
    const [tokenPayload, setTokenPayload] = useState<ShareTokenPayload | null>(null);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [guestToken, setGuestToken] = useState<string | null>(null);

    // Password modal state
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [passwordInput, setPasswordInput] = useState("");
    const [passwordError, setPasswordError] = useState("");
    const [isValidatingPassword, setIsValidatingPassword] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    // Media state
    const [currentFolder, setCurrentFolder] = useState<string | null>(null);
    const [rootFolderId, setRootFolderId] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [viewMode, setViewMode] = useState<"grid" | "list">("list");
    const [folders, setFolders] = useState<FolderItem[]>([]);
    const [assets, setAssets] = useState<FolderItem[]>([]);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [isLoadingFolder, setIsLoadingFolder] = useState(false);
    const [folderStorage, setFolderStorage] = useState(0);
    const [rootFolderStorage, setRootFolderStorage] = useState<number | null>(null);

    // Cache for folder contents - enables quick back/forth navigation
    const folderCacheRef = useRef<Map<string, {
        folders: FolderItem[];
        assets: FolderItem[];
        storage: number;
        breadcrumb: Array<{ folderId: string; folderName: string }>;
        timestamp: number;
    }>>(new Map());
    const CACHE_TTL = 5 * 60 * 1000; // 5 minutes cache TTL

    // Preview state
    const [previewAsset, setPreviewAsset] = useState<any | null>(null);
    const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
    const [hoverPreviewAsset, setHoverPreviewAsset] = useState<any | null>(null);
    const [hoverPosition, setHoverPosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
    const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Enhanced preview modal state
    const [isNavigating, setIsNavigating] = useState(false);
    const [imageLoaded, setImageLoaded] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const thumbnailContainerRef = useRef<HTMLDivElement>(null);
    const touchStartRef = useRef<{ x: number; y: number } | null>(null);
    const touchEndRef = useRef<{ x: number; y: number } | null>(null);
    const minSwipeDistance = 50;

    // List pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [hasMore, setHasMore] = useState(false);

    // Pagination state for preview modal slider
    const [totalAssets, setTotalAssets] = useState(0);
    const [allPreviewAssets, setAllPreviewAssets] = useState<FolderItem[]>([]);
    const [loadedPages, setLoadedPages] = useState<Set<number>>(new Set([1]));
    const loadingPagesRef = useRef<Set<number>>(new Set());
    const allAssetsRef = useRef<FolderItem[]>([]);
    const [, forceUpdate] = useState(0);

    // Virtual scrolling state
    const [scrollLeft, setScrollLeft] = useState(0);
    const [containerWidth, setContainerWidth] = useState(0);
    const THUMBNAIL_WIDTH = 64;
    const THUMBNAIL_GAP = 8;
    const THUMBNAIL_TOTAL_WIDTH = THUMBNAIL_WIDTH + THUMBNAIL_GAP;
    const VISIBLE_BUFFER = 10;
    const ITEMS_PER_PAGE = 100;

    // Breadcrumb state
    const [breadcrumbPath, setBreadcrumbPath] = useState<Array<{ folderId: string; folderName: string }>>([]);

    // Keep allAssetsRef in sync
    useEffect(() => {
        allAssetsRef.current = allPreviewAssets;
    }, [allPreviewAssets]);

    // Calculate visible range for virtual scrolling
    const visibleRange = useMemo(() => {
        const startIndex = Math.max(0, Math.floor(scrollLeft / THUMBNAIL_TOTAL_WIDTH) - VISIBLE_BUFFER);
        const visibleCount = Math.ceil(containerWidth / THUMBNAIL_TOTAL_WIDTH) + (VISIBLE_BUFFER * 2);
        const endIndex = Math.min(totalAssets - 1, startIndex + visibleCount);
        return { startIndex, endIndex };
    }, [scrollLeft, containerWidth, totalAssets, THUMBNAIL_TOTAL_WIDTH, VISIBLE_BUFFER]);

    useEffect(() => {
        setMounted(true);
    }, []);

    // Initialize and validate token
    useEffect(() => {
        if (!mounted) return;

        const initializeSharedAccess = async () => {
            const token = searchParams.get('token');

            if (!token) {
                setError('Invalid or missing share link');
                setLoading(false);
                return;
            }

            try {
                const jwtSecret = process.env.NEXT_PUBLIC_JWT_SECRET || 'default-secret';
                const secretKey = new TextEncoder().encode(jwtSecret);

                // Verify and decode the share token
                const { payload } = await jwtVerify(token, secretKey);
                const shareData = payload as unknown as ShareTokenPayload;

                // Check if link has expired
                if (shareData.linkExpireDate) {
                    const expiryDate = new Date(shareData.linkExpireDate);
                    if (expiryDate < new Date()) {
                        setError('This share link has expired');
                        setLoading(false);
                        return;
                    }
                }

                // Generate bearer token first for API authentication
                const userId = shareData.createdBy;
                const email = shareData.createdByEmail;
                const bearerToken = await new SignJWT({ userId, email })
                    .setProtectedHeader({ alg: 'HS256' })
                    .setIssuedAt()
                    .setExpirationTime('1h')
                    .sign(secretKey);

                // Validate token exists in folder's sharedUrls (check if admin deleted the token)
                try {
                    const validationClient = axios.create({
                        headers: {
                            ...API_HEADERS,
                            Authorization: `Bearer ${bearerToken}`,
                        },
                        withCredentials: false,
                        timeout: 30000,
                    });

                    const foldersResponse = await validationClient.get(API_ENDPOINTS.GET_FOLDERS(shareData.workspaceId));
                    const allFolders = foldersResponse.data?.folders || [];
                    const targetFolder = allFolders.find((f: any) => f.folderId === shareData.folderId);

                    if (!targetFolder) {
                        setError('This shared folder no longer exists');
                        setLoading(false);
                        return;
                    }

                    // Check if the share token exists in folder's sharedUrls array
                    const sharedUrls: string[] = targetFolder.sharedUrls || [];
                    const tokenExistsInFolder = sharedUrls.some((url: string) => url === token);

                    if (!tokenExistsInFolder) {
                        setError('This share link has been revoked');
                        setLoading(false);
                        return;
                    }
                } catch (validationErr) {
                    setError('Shared access revoked or deleted');
                    setLoading(false);
                    return;
                }

                setTokenPayload(shareData);
                setRootFolderId(shareData.folderId);
                setCurrentFolder(shareData.folderId);

                // Check if password is required
                if (shareData.passwordProtection && shareData.password) {
                    // Store bearer token for later use after password validation
                    sessionStorage.setItem('pendingBearerToken', bearerToken);
                    setShowPasswordModal(true);
                    setLoading(false);
                } else {
                    // No password required, use already generated bearer token
                    await initializeGuestAccess(shareData, bearerToken);
                }
            } catch (err: any) {
                if (err.code === 'ERR_JWT_EXPIRED') {
                    setError('This share link has expired');
                } else {
                    setError('Invalid share link');
                }
                setLoading(false);
            }
        };

        initializeSharedAccess();
    }, [mounted, searchParams]);

    // Initialize guest access with pre-generated bearer token
    const initializeGuestAccess = async (shareData: ShareTokenPayload, bearerToken: string) => {
        try {
            // Store in session storage (lost on refresh/close)
            sessionStorage.setItem(GUEST_TOKEN_KEY, bearerToken);
            sessionStorage.setItem(GUEST_TOKEN_DATA_KEY, JSON.stringify(shareData));

            setGuestToken(bearerToken);
            setIsAuthenticated(true);
            setShowPasswordModal(false);
            setLoading(false);

            // Fetch initial folder contents with includeSubfolders from shareData
            await fetchFolderContents(shareData.folderId, shareData.workspaceId, bearerToken, shareData.includeSubfolders);
        } catch (err) {
            console.error('Failed to initialize guest access:', err);
            setError('Failed to initialize shared access');
            setLoading(false);
        }
    };

    // Generate bearer token for API access (1 hour validity)
    // Matches backend generateToken(userId, email, tokenExpiration) pattern
    const generateBearerToken = async (shareData: ShareTokenPayload): Promise<string> => {
        const jwtSecret = process.env.NEXT_PUBLIC_JWT_SECRET || 'default-secret';
        const secretKey = new TextEncoder().encode(jwtSecret);

        const userId = shareData.createdBy;
        const email = shareData.createdByEmail;

        const token = await new SignJWT({ userId, email })
            .setProtectedHeader({ alg: 'HS256' })
            .setIssuedAt()
            .setExpirationTime('1h')
            .sign(secretKey);

        return token;
    };

    // Validate password
    const handlePasswordSubmit = async () => {
        if (!passwordInput.trim() || !tokenPayload) return;

        setIsValidatingPassword(true);
        setPasswordError("");

        try {
            const hashedInput = await hashPassword(passwordInput);

            if (hashedInput === tokenPayload.password) {
                // Password correct, use stored bearer token
                const storedBearerToken = sessionStorage.getItem('pendingBearerToken');
                if (storedBearerToken) {
                    sessionStorage.removeItem('pendingBearerToken');
                    await initializeGuestAccess(tokenPayload, storedBearerToken);
                } else {
                    // Fallback: generate new bearer token
                    const newBearerToken = await generateBearerToken(tokenPayload);
                    await initializeGuestAccess(tokenPayload, newBearerToken);
                }
            } else {
                setPasswordError("Incorrect password");
            }
        } catch (err) {
            setPasswordError("Failed to validate password");
        } finally {
            setIsValidatingPassword(false);
        }
    };

    // Fetch folder contents
    const fetchFolderContents = async (folderId: string, workspaceId: string, token: string, includeSubfolders: boolean = false, forceRefresh: boolean = false) => {
        // Check cache first (unless force refresh)
        if (!forceRefresh) {
            const cached = folderCacheRef.current.get(folderId);
            if (cached && (Date.now() - cached.timestamp) < CACHE_TTL) {
                // Use cached data
                if (includeSubfolders) {
                    setFolders(cached.folders);
                } else {
                    setFolders([]);
                }
                setAssets(cached.assets);
                setFolderStorage(cached.storage);
                setBreadcrumbPath(cached.breadcrumb);
                return;
            }
        }

        try {
            // Create a custom axios instance with guest token and API headers
            const guestApiClient = axios.create({
                headers: {
                    ...API_HEADERS,
                    Authorization: `Bearer ${token}`,
                },
                withCredentials: false,
                timeout: 30000,
            });

            // Fetch folders
            const foldersResponse = await guestApiClient.get(API_ENDPOINTS.GET_FOLDERS(workspaceId));
            const allFolders = foldersResponse.data?.folders || [];

            // Filter folders to show only children of current folder
            const childFolders = allFolders
                .filter((folder: any) => {
                    const parentId = folder.parentFolderId || folder.parentId || null;
                    return parentId === folderId;
                })
                .map((folder: any) => ({
                    id: folder.folderId,
                    type: 'Folder',
                    name: folder.folderName,
                    created: new Date(folder.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                    }),
                    size: '',
                    parentId: folder.parentFolderId || folder.parentId || null,
                }));

            // Fetch assets with pagination
            const assetsResponse = await guestApiClient.get(
                API_ENDPOINTS.FOLDER_MEDIA(workspaceId, folderId, ITEMS_PER_PAGE, currentPage)
            );
            const assetsData = assetsResponse.data?.items || [];
            const apiTotalItems = assetsResponse.data?.totalItems || assetsData.length;
            const apiTotalPages = assetsResponse.data?.totalPages || 1;
            const apiHasMore = assetsResponse.data?.hasMore || false;

            // Update pagination state
            setTotalPages(apiTotalPages);
            setHasMore(apiHasMore);

            // Filter raw assets by parent folder first
            const filteredRawAssets = assetsData.filter((asset: any) => {
                const assetParentId = asset.folderId || asset.folderid || null;
                return assetParentId === folderId;
            });

            // Set total assets count for slider pagination
            setTotalAssets(apiTotalItems);

            // Calculate folder storage from filtered raw assets
            const totalSize = filteredRawAssets.reduce((acc: number, asset: any) => {
                return acc + (asset.size || parseInt(asset.filesize || '0'));
            }, 0);
            setFolderStorage(totalSize);

            // For root folder, fetch ALL nested assets to get total storage (including all subfolders)
            if (rootFolderStorage === null && rootFolderId) {
                try {
                    // Use GET_MEDIA_NESTED to get totalStorage from API response
                    const nestedResponse = await guestApiClient.get(
                        API_ENDPOINTS.GET_MEDIA_NESTED(workspaceId, rootFolderId, 1, 1)
                    );
                    // Use totalStorage from API response directly
                    const apiTotalStorage = nestedResponse.data?.totalStorage || 0;
                    setRootFolderStorage(apiTotalStorage);
                } catch (err) {
                    console.error('Failed to fetch nested assets for storage calculation:', err);
                    // Fallback to current folder assets if nested fetch fails
                    setRootFolderStorage(totalSize);
                }
            }

            // Transform filtered assets
            const transformedAssets = filteredRawAssets.map((asset: any) => ({
                id: asset.fileId || asset.assetId,
                type: getFileTypeCategory(asset.filetype || asset.type || ''),
                name: asset.filename || asset.fileName || 'Unnamed File',
                created: new Date(asset.createdAt || asset.uploadedat || '').toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                }),
                size: formatFileSize(asset.size || parseInt(asset.filesize || '0')),
                parentId: asset.folderId || asset.folderid || null,
                s3Url: asset.s3Url,
                s3Key: asset.s3Key,
                private: asset.private || false,
                preview: asset.preview || undefined,
            }));

            // Only show subfolders if includeSubfolders is enabled
            if (includeSubfolders) {
                setFolders(childFolders);
            } else {
                setFolders([]);
            }
            setAssets(transformedAssets);

            // Initialize allPreviewAssets with proper size for pagination
            // Create array with totalItems length, fill first page assets at correct positions
            const initialPreviewAssets = new Array(apiTotalItems).fill(null);
            transformedAssets.forEach((asset: FolderItem, idx: number) => {
                initialPreviewAssets[idx] = asset;
            });
            setAllPreviewAssets(initialPreviewAssets);
            setLoadedPages(new Set([1]));

            // Fetch breadcrumb path
            let breadcrumb: Array<{ folderId: string; folderName: string }> = [];
            if (folderId !== rootFolderId) {
                try {
                    const pathResponse = await guestApiClient.get(API_ENDPOINTS.GET_FOLDER_PATH(folderId));
                    breadcrumb = pathResponse.data?.path || [];
                    setBreadcrumbPath(breadcrumb);
                } catch {
                    setBreadcrumbPath([]);
                }
            } else {
                setBreadcrumbPath([]);
            }

            // Cache the results
            folderCacheRef.current.set(folderId, {
                folders: childFolders,
                assets: transformedAssets,
                storage: totalSize,
                breadcrumb,
                timestamp: Date.now(),
            });
        } catch (err: any) {
            console.error('Failed to fetch folder contents:', err);
            setError('Failed to load folder contents');
        }
    };

    // Handle page change for list pagination
    const handlePageChange = async (newPage: number) => {
        if (!guestToken || !tokenPayload || !currentFolder) return;
        if (newPage < 1 || newPage > totalPages) return;

        setCurrentPage(newPage);
        setIsLoadingFolder(true);
        await fetchFolderContents(currentFolder, tokenPayload.workspaceId, guestToken, tokenPayload.includeSubfolders);
        setIsLoadingFolder(false);
    };

    // Handle folder navigation
    const handleFolderClick = async (folderId: string) => {
        if (!tokenPayload?.includeSubfolders) return;
        if (!guestToken || !tokenPayload) return;

        // Check if folder is within allowed tree
        setCurrentFolder(folderId);
        setCurrentPage(1); // Reset to first page when navigating folders
        setIsLoadingFolder(true);
        await fetchFolderContents(folderId, tokenPayload.workspaceId, guestToken, tokenPayload.includeSubfolders);
        setIsLoadingFolder(false);
    };

    // Handle breadcrumb navigation
    const handleBreadcrumbClick = async (folderId: string | null) => {
        if (!guestToken || !tokenPayload) return;

        const targetFolder = folderId || rootFolderId;
        if (!targetFolder) return;

        setCurrentPage(1); // Reset to first page when navigating
        setIsLoadingFolder(true);
        // Don't allow navigating above root folder
        if (!folderId && rootFolderId) {
            setCurrentFolder(rootFolderId);
            setBreadcrumbPath([]);
            await fetchFolderContents(rootFolderId, tokenPayload.workspaceId, guestToken, tokenPayload.includeSubfolders);
        } else if (folderId) {
            setCurrentFolder(folderId);
            await fetchFolderContents(folderId, tokenPayload.workspaceId, guestToken, tokenPayload.includeSubfolders);
        }
        setIsLoadingFolder(false);
    };

    // Handle refresh
    const handleRefresh = async () => {
        if (!guestToken || !tokenPayload || !currentFolder) return;

        setIsRefreshing(true);
        // Force refresh bypasses cache
        await fetchFolderContents(currentFolder, tokenPayload.workspaceId, guestToken, tokenPayload.includeSubfolders, true);
        setIsRefreshing(false);
    };

    // Load additional page for slider pagination
    const loadSliderPage = useCallback(async (page: number): Promise<FolderItem[]> => {
        if (!guestToken || !tokenPayload || !currentFolder) return [];
        if (loadedPages.has(page) || loadingPagesRef.current.has(page)) return [];

        loadingPagesRef.current.add(page);
        forceUpdate(n => n + 1);

        try {
            const guestApiClient = axios.create({
                headers: {
                    ...API_HEADERS,
                    Authorization: `Bearer ${guestToken}`,
                },
                withCredentials: false,
                timeout: 30000,
            });

            const response = await guestApiClient.get(
                API_ENDPOINTS.FOLDER_MEDIA(tokenPayload.workspaceId, currentFolder, ITEMS_PER_PAGE, page)
            );
            const assetsData = response.data?.items || [];

            // Filter assets by current folder
            const filteredAssets = assetsData.filter((asset: any) => {
                const assetParentId = asset.folderId || asset.folderid || null;
                return assetParentId === currentFolder;
            });

            // Transform assets
            const newAssets: FolderItem[] = filteredAssets.map((asset: any) => ({
                id: asset.fileId || asset.assetId,
                type: getFileTypeCategory(asset.filetype || asset.type || ''),
                name: asset.filename || asset.fileName || 'Unnamed File',
                created: new Date(asset.createdAt || asset.uploadedat || '').toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                }),
                size: formatFileSize(asset.size || parseInt(asset.filesize || '0')),
                parentId: asset.folderId || asset.folderid || null,
                s3Url: asset.s3Url,
                s3Key: asset.s3Key,
                private: asset.private || false,
                preview: asset.preview || undefined,
            }));

            // Update allPreviewAssets at correct positions
            setAllPreviewAssets(prev => {
                const updated = [...prev];
                const startIndex = (page - 1) * ITEMS_PER_PAGE;
                newAssets.forEach((asset, idx) => {
                    if (startIndex + idx < updated.length) {
                        updated[startIndex + idx] = asset;
                    }
                });
                return updated;
            });

            setLoadedPages(prev => new Set([...prev, page]));
            return newAssets;
        } catch (err) {
            console.error('Failed to load slider page:', err);
            return [];
        } finally {
            loadingPagesRef.current.delete(page);
            forceUpdate(n => n + 1);
        }
    }, [guestToken, tokenPayload, currentFolder, loadedPages, ITEMS_PER_PAGE]);

    // Load page for specific index
    const loadPageForIndex = useCallback(async (index: number) => {
        const pageForIndex = Math.floor(index / ITEMS_PER_PAGE) + 1;

        if (loadingPagesRef.current.has(pageForIndex)) return;

        const assetAtIndex = allAssetsRef.current[index];
        if (assetAtIndex) return;

        await loadSliderPage(pageForIndex);
    }, [ITEMS_PER_PAGE, loadSliderPage]);

    // Handle asset click (preview)
    const handleAssetClick = (asset: FolderItem) => {
        setPreviewAsset(asset);
        setIsPreviewModalOpen(true);
        setImageLoaded(false);
        setScrollLeft(0); // Reset scroll position
    };

    // Get current preview index and navigation state (using allPreviewAssets for pagination)
    const currentPreviewIndex = allPreviewAssets.findIndex(a => a?.id === previewAsset?.id);
    const hasPreviousAsset = currentPreviewIndex > 0;
    const hasNextAsset = currentPreviewIndex < totalAssets - 1;

    // Navigate to previous asset with pagination support
    const handlePreviousAsset = useCallback(async () => {
        if (hasPreviousAsset && !isNavigating) {
            setIsNavigating(true);
            setImageLoaded(false);
            const prevIndex = currentPreviewIndex - 1;

            if (prevIndex < 0) {
                setTimeout(() => setIsNavigating(false), 100);
                return;
            }

            // Check if asset is loaded
            const prevAsset = allAssetsRef.current[prevIndex];
            if (prevAsset) {
                setPreviewAsset(prevAsset);
                setTimeout(() => setIsNavigating(false), 100);
            } else {
                // Load the page containing this asset
                const pageForIndex = Math.floor(prevIndex / ITEMS_PER_PAGE) + 1;
                if (!loadingPagesRef.current.has(pageForIndex)) {
                    const newAssets = await loadSliderPage(pageForIndex);
                    const targetIndexInPage = prevIndex % ITEMS_PER_PAGE;
                    if (newAssets[targetIndexInPage]) {
                        setPreviewAsset(newAssets[targetIndexInPage]);
                    } else {
                        // Check ref again after load
                        const latestAssets = allAssetsRef.current;
                        if (latestAssets[prevIndex]) {
                            setPreviewAsset(latestAssets[prevIndex]);
                        }
                    }
                }
                setTimeout(() => setIsNavigating(false), 100);
            }
        }
    }, [hasPreviousAsset, isNavigating, currentPreviewIndex, ITEMS_PER_PAGE, loadSliderPage]);

    // Navigate to next asset with pagination support
    const handleNextAsset = useCallback(async () => {
        if (hasNextAsset && !isNavigating) {
            setIsNavigating(true);
            setImageLoaded(false);
            const nextIndex = currentPreviewIndex + 1;

            if (nextIndex >= totalAssets) {
                setTimeout(() => setIsNavigating(false), 100);
                return;
            }

            // Check if asset is loaded
            const nextAsset = allAssetsRef.current[nextIndex];
            if (nextAsset) {
                setPreviewAsset(nextAsset);
                setTimeout(() => setIsNavigating(false), 100);
            } else {
                // Load the page containing this asset
                const pageForIndex = Math.floor(nextIndex / ITEMS_PER_PAGE) + 1;
                if (!loadingPagesRef.current.has(pageForIndex)) {
                    const newAssets = await loadSliderPage(pageForIndex);
                    const targetIndexInPage = nextIndex % ITEMS_PER_PAGE;
                    if (newAssets[targetIndexInPage]) {
                        setPreviewAsset(newAssets[targetIndexInPage]);
                    } else {
                        // Check ref again after load
                        const latestAssets = allAssetsRef.current;
                        if (latestAssets[nextIndex]) {
                            setPreviewAsset(latestAssets[nextIndex]);
                        }
                    }
                }
                setTimeout(() => setIsNavigating(false), 100);
            }
        }
    }, [hasNextAsset, isNavigating, currentPreviewIndex, totalAssets, ITEMS_PER_PAGE, loadSliderPage]);

    // Handle thumbnail click with pagination support
    const handleThumbnailClick = useCallback(async (clickedAsset: FolderItem, index: number) => {
        if (clickedAsset?.id !== previewAsset?.id) {
            setImageLoaded(false);
            if (clickedAsset) {
                setPreviewAsset(clickedAsset);
            } else {
                // Asset not loaded, load it first
                await loadPageForIndex(index);
                const loadedAsset = allAssetsRef.current[index];
                if (loadedAsset) {
                    setPreviewAsset(loadedAsset);
                }
            }
        }
    }, [previewAsset, loadPageForIndex]);

    // Toggle fullscreen
    const toggleFullscreen = useCallback(() => {
        setIsFullscreen(prev => !prev);
    }, []);

    // Close preview modal
    const closePreviewModal = useCallback(() => {
        setIsPreviewModalOpen(false);
        setPreviewAsset(null);
        setIsFullscreen(false);
        setImageLoaded(false);
    }, []);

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
                handleNextAsset();
            } else {
                handlePreviousAsset();
            }
        }

        touchStartRef.current = null;
        touchEndRef.current = null;
    }, [handleNextAsset, handlePreviousAsset, minSwipeDistance]);

    // Keyboard navigation for preview modal
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!isPreviewModalOpen) return;

            switch (e.key) {
                case 'ArrowLeft':
                    handlePreviousAsset();
                    break;
                case 'ArrowRight':
                    handleNextAsset();
                    break;
                case 'Escape':
                    if (isFullscreen) {
                        setIsFullscreen(false);
                    } else {
                        closePreviewModal();
                    }
                    break;
                case 'f':
                case 'F':
                    toggleFullscreen();
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isPreviewModalOpen, handlePreviousAsset, handleNextAsset, isFullscreen, closePreviewModal, toggleFullscreen]);

    // Scroll thumbnail into view when current asset changes (works with virtual scrolling)
    useEffect(() => {
        if (thumbnailContainerRef.current && currentPreviewIndex >= 0) {
            const container = thumbnailContainerRef.current;
            const thumbLeft = currentPreviewIndex * THUMBNAIL_TOTAL_WIDTH;
            const thumbRight = thumbLeft + THUMBNAIL_WIDTH;
            const scrollLeft = container.scrollLeft;
            const containerWidth = container.clientWidth;

            // Check if thumbnail is out of view
            if (thumbLeft < scrollLeft || thumbRight > scrollLeft + containerWidth) {
                // Scroll to center the thumbnail
                const targetScroll = thumbLeft - (containerWidth / 2) + (THUMBNAIL_WIDTH / 2);
                container.scrollTo({ left: Math.max(0, targetScroll), behavior: 'smooth' });
            }
        }
    }, [currentPreviewIndex, THUMBNAIL_TOTAL_WIDTH, THUMBNAIL_WIDTH]);

    // Initialize container dimensions when modal opens
    useEffect(() => {
        if (isPreviewModalOpen && thumbnailContainerRef.current) {
            const container = thumbnailContainerRef.current;
            setContainerWidth(container.clientWidth);
            setScrollLeft(container.scrollLeft);
        }
    }, [isPreviewModalOpen]);

    // Disable page scroll when preview modal is open
    useEffect(() => {
        if (isPreviewModalOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isPreviewModalOpen]);

    // Handle download
    const handleDownloadAsset = async (asset: any) => {
        if (!tokenPayload?.allowDownload || !asset.s3Url || isDownloading) return;

        setIsDownloading(true);
        try {
            // For public assets, download directly
            const response = await fetch(asset.s3Url);
            if (!response.ok) throw new Error('Download failed');

            const blob = await response.blob();
            const blobUrl = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = asset.name;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(blobUrl);
        } catch (err) {
            console.error('Download error:', err);
            setError('Failed to download file');
        } finally {
            setIsDownloading(false);
        }
    };

    // Handle hover preview
    const handleMouseEnter = (asset: any, event: React.MouseEvent) => {
        if (asset.type !== 'Image') return;

        if (hoverTimeoutRef.current) {
            clearTimeout(hoverTimeoutRef.current);
        }

        // Get the bounding rect of the hovered element
        const target = event.currentTarget as HTMLElement;
        const rect = target.getBoundingClientRect();

        hoverTimeoutRef.current = setTimeout(() => {
            setHoverPreviewAsset(asset);
            // Position at the left side of the hovered item, above it
            setHoverPosition({ x: rect.left, y: rect.top });
        }, 500);
    };

    const handleMouseLeave = () => {
        if (hoverTimeoutRef.current) {
            clearTimeout(hoverTimeoutRef.current);
        }
        setHoverPreviewAsset(null);
    };

    // Filter files by search
    const filteredFiles = [...folders, ...assets].filter(file =>
        file.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const filteredFolders = filteredFiles.filter(file => file.type === 'Folder');
    const filteredAssets = filteredFiles.filter(file => file.type !== 'Folder');

    // Prevent hydration mismatch
    if (!mounted) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
                    <p className="mt-2 text-gray-600">Loading...</p>
                </div>
            </div>
        );
    }

    // Show error state
    if (error && !showPasswordModal) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
                <div className="bg-white rounded border border-gray-200 p-8 max-w-2xl w-full">
                    <div className="text-center mb-6">
                        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        </div>
                        <h2 className="text-xl font-semibold text-gray-900 mb-2">Access Denied</h2>
                        <p className="text-gray-600">{error}</p>
                    </div>
                </div>
            </div>
        );
    }

    // Show loading state
    if (loading && !showPasswordModal) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
                    <p className="mt-2 text-gray-600">Loading shared folder...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            <WebsiteHeader />

            {/* Password Modal */}
            {showPasswordModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
                        <div className="px-6 py-5 border-b border-gray-200">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                                    <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                    </svg>
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-900">Password Required</h3>
                                    <p className="text-sm text-gray-500">This folder is password protected</p>
                                </div>
                            </div>
                        </div>
                        <div className="px-6 py-5">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                Enter password to access "{tokenPayload?.folderName}"
                            </label>
                            <div className="relative">
                                <input
                                    type={showPassword ? "text" : "password"}
                                    value={passwordInput}
                                    onChange={(e) => setPasswordInput(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handlePasswordSubmit()}
                                    placeholder="Enter password"
                                    className="w-full text-black px-4 py-2.5 pr-10 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                                    autoFocus
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
                                >
                                    {showPassword ? (
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                                        </svg>
                                    ) : (
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                        </svg>
                                    )}
                                </button>
                            </div>
                            {passwordError && (
                                <p className="mt-2 text-sm text-red-600">{passwordError}</p>
                            )}
                        </div>
                        <div className="px-6 py-4 bg-gray-50 rounded-b-lg flex justify-end">
                            <button
                                onClick={handlePasswordSubmit}
                                disabled={!passwordInput.trim() || isValidatingPassword}
                                className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isValidatingPassword ? 'Verifying...' : 'Access Folder'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Main Content */}
            <div className="flex-1">
                {isAuthenticated && (
                    <div className="max-w-7xl mx-auto p-4 sm:p-6">
                        {/* Header */}
                        <div className="mb-4 sm:mb-6">
                            <div className="flex items-center gap-3 mb-2">
                                <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                                    <svg className="w-6 h-6 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
                                        <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                                    </svg>
                                </div>
                                <div>
                                    <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">
                                        {tokenPayload?.folderName || 'Shared Folder'}
                                    </h1>
                                    <p className="text-xs sm:text-sm text-gray-500">
                                        Shared folder • {tokenPayload?.allowDownload ? 'Downloads enabled' : 'View only'}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Breadcrumb Navigation */}
                        {(currentFolder !== rootFolderId || breadcrumbPath.length > 0) && tokenPayload?.includeSubfolders && (
                            <div className="mb-3 sm:mb-4 flex items-center gap-2 text-xs sm:text-sm flex-wrap">
                                <button
                                    onClick={() => handleBreadcrumbClick(null)}
                                    className="text-gray-600 hover:text-gray-900 transition-colors"
                                >
                                    {tokenPayload?.folderName || 'Home'}
                                </button>
                                {breadcrumbPath
                                    .filter(folder => {
                                        // Filter to show only folders within the shared tree
                                        const rootIndex = breadcrumbPath.findIndex(f => f.folderId === rootFolderId);
                                        const currentIndex = breadcrumbPath.indexOf(folder);
                                        return currentIndex > rootIndex;
                                    })
                                    .map((folder, index, arr) => (
                                        <div key={folder.folderId} className="flex items-center gap-2">
                                            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                            </svg>
                                            {index === arr.length - 1 ? (
                                                <span className="text-gray-900 font-medium">{folder.folderName}</span>
                                            ) : (
                                                <button
                                                    onClick={() => handleBreadcrumbClick(folder.folderId)}
                                                    className="text-gray-600 hover:text-gray-900 transition-colors"
                                                >
                                                    {folder.folderName}
                                                </button>
                                            )}
                                        </div>
                                    ))}
                            </div>
                        )}

                        {/* Error Banner */}
                        {error && (
                            <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-center justify-between">
                                <p className="text-sm text-red-800">{error}</p>
                                <button
                                    onClick={() => setError(null)}
                                    className="px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-300 rounded hover:bg-red-50 transition-colors"
                                >
                                    Dismiss
                                </button>
                            </div>
                        )}

                        {/* Search and View Toggle */}
                        <div className="bg-white border border-gray-200 rounded-lg mb-4 sm:mb-6 relative">
                            {/* Folder Loading Overlay */}
                            {isLoadingFolder && (
                                <div className="absolute inset-0 bg-white/80 z-10 flex items-center justify-center rounded-lg">
                                    <div className="w-6 h-6 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin"></div>
                                </div>
                            )}

                            <div className="px-3 sm:px-4 py-2.5 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                    {currentFolder !== rootFolderId && tokenPayload?.includeSubfolders && (
                                        <button
                                            onClick={() => {
                                                const parentFolder = breadcrumbPath.length > 1
                                                    ? breadcrumbPath[breadcrumbPath.length - 2]?.folderId
                                                    : rootFolderId;
                                                handleBreadcrumbClick(parentFolder || null);
                                            }}
                                            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                                        >
                                            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                            </svg>
                                        </button>
                                    )}
                                    <div className="relative flex-1">
                                        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                        </svg>
                                        <input
                                            type="text"
                                            placeholder="Search files..."
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            className="w-full pl-10 pr-4 py-2 text-sm border-0 focus:outline-none focus:ring-0"
                                        />
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 flex-shrink-0">
                                    {filteredFiles.length > 0 && (
                                        <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden">
                                            <button
                                                onClick={() => setViewMode("list")}
                                                className={`p-2 ${viewMode === "list" ? "bg-gray-100" : "hover:bg-gray-50"} transition-colors`}
                                            >
                                                <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                                </svg>
                                            </button>
                                            <button
                                                onClick={() => setViewMode("grid")}
                                                className={`p-2 ${viewMode === "grid" ? "bg-gray-100" : "hover:bg-gray-50"} transition-colors`}
                                            >
                                                <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                                                </svg>
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* List View */}
                            {viewMode === "list" && (
                                <div className="overflow-x-auto">
                                    {filteredFiles.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center py-16 px-4">
                                            <svg className="w-16 h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                                            </svg>
                                            <p className="text-gray-500 text-sm">This folder is empty</p>
                                        </div>
                                    ) : (
                                        <table className="w-full min-w-[600px]">
                                            <thead className="bg-gray-50 border-y border-gray-200">
                                                <tr>
                                                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                                                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                                                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Size</th>
                                                    <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-500 uppercase">Created</th>
                                                    {tokenPayload?.allowDownload && (
                                                        <th className="px-4 py-2.5 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                                                    )}
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-200">
                                                {/* Folders */}
                                                {filteredFolders.length > 0 && (
                                                    <tr>
                                                        <td colSpan={tokenPayload?.allowDownload ? 5 : 4} className="px-4 py-2 bg-gray-50">
                                                            <span className="text-xs font-medium text-gray-500 uppercase">Folders</span>
                                                        </td>
                                                    </tr>
                                                )}
                                                {filteredFolders.map((folder) => (
                                                    <tr key={folder.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => handleFolderClick(folder.id)}>
                                                        <td className="px-4 py-3">
                                                            <div className="flex items-center gap-3">
                                                                <svg className="w-5 h-5 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
                                                                    <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                                                                </svg>
                                                                <span className="text-sm text-gray-900">{folder.name}</span>
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-3 text-sm text-gray-500">Folder</td>
                                                        <td className="px-4 py-3 text-sm text-gray-500">—</td>
                                                        <td className="px-4 py-3 text-sm text-gray-500">{folder.created}</td>
                                                        {tokenPayload?.allowDownload && (
                                                            <td className="px-4 py-3 text-right">—</td>
                                                        )}
                                                    </tr>
                                                ))}

                                                {/* Files */}
                                                {filteredAssets.length > 0 && (
                                                    <tr>
                                                        <td colSpan={tokenPayload?.allowDownload ? 5 : 4} className="px-4 py-2 bg-gray-50">
                                                            <span className="text-xs font-medium text-gray-500 uppercase">Files</span>
                                                        </td>
                                                    </tr>
                                                )}
                                                {filteredAssets.map((asset) => (
                                                    <tr
                                                        key={asset.id}
                                                        className="hover:bg-gray-50 cursor-pointer"
                                                        onClick={() => handleAssetClick(asset)}
                                                        onMouseEnter={(e) => handleMouseEnter(asset, e)}
                                                        onMouseLeave={handleMouseLeave}
                                                    >
                                                        <td className="px-4 py-3">
                                                            <div className="flex items-center gap-3">
                                                                <FileIcon type={asset.type} />
                                                                <span className="text-sm text-gray-900 truncate max-w-[300px]">{asset.name}</span>
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-3 text-sm text-gray-500">{asset.type}</td>
                                                        <td className="px-4 py-3 text-sm text-gray-500">{asset.size}</td>
                                                        <td className="px-4 py-3 text-sm text-gray-500">{asset.created}</td>
                                                        {tokenPayload?.allowDownload && (
                                                            <td className="px-4 py-3 text-right">
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleDownloadAsset(asset);
                                                                    }}
                                                                    className="text-xs text-primary hover:underline"
                                                                >
                                                                    Download
                                                                </button>
                                                            </td>
                                                        )}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    )}
                                </div>
                            )}

                            {/* Grid View */}
                            {viewMode === "grid" && (
                                <div className="p-3 sm:p-4">
                                    {filteredFiles.length === 0 ? (
                                        <div className="flex flex-col items-center justify-center py-16 px-4">
                                            <svg className="w-16 h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                                            </svg>
                                            <p className="text-gray-500 text-sm">This folder is empty</p>
                                        </div>
                                    ) : (
                                        <>
                                            {/* Folders Grid */}
                                            {filteredFolders.length > 0 && (
                                                <div className="mb-6">
                                                    <h3 className="text-xs font-medium text-gray-500 uppercase mb-3">Folders</h3>
                                                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                                                        {filteredFolders.map((folder) => (
                                                            <div
                                                                key={folder.id}
                                                                onClick={() => handleFolderClick(folder.id)}
                                                                className="bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-lg p-4 cursor-pointer transition-colors"
                                                            >
                                                                <svg className="w-10 h-10 text-yellow-500 mx-auto mb-2" fill="currentColor" viewBox="0 0 20 20">
                                                                    <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                                                                </svg>
                                                                <p className="text-sm text-gray-900 text-center truncate">{folder.name}</p>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            {/* Files Grid */}
                                            {filteredAssets.length > 0 && (
                                                <div>
                                                    <h3 className="text-xs font-medium text-gray-500 uppercase mb-3">Files</h3>
                                                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                                                        {filteredAssets.map((asset) => (
                                                            <div
                                                                key={asset.id}
                                                                onClick={() => handleAssetClick(asset)}
                                                                className="bg-white border border-gray-200 rounded-lg overflow-hidden cursor-pointer hover:shadow-md transition-shadow"
                                                            >
                                                                <div className="aspect-square bg-gray-100 flex items-center justify-center">
                                                                    {asset.type === 'Image' && asset.s3Url ? (
                                                                        <img
                                                                            src={getAssetPreviewUrl(asset) || asset.s3Url}
                                                                            alt={asset.name}
                                                                            className="w-full h-full object-cover"
                                                                        />
                                                                    ) : (
                                                                        <FileIcon type={asset.type} size="large" />
                                                                    )}
                                                                </div>
                                                                <div className="p-2">
                                                                    <p className="text-xs text-gray-900 truncate">{asset.name}</p>
                                                                    <p className="text-xs text-gray-500">{asset.size}</p>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </>
                                    )}
                                </div>
                            )}

                            {/* Pagination - shows in both list and grid view */}
                            {totalPages > 1 && (
                                <div className="my-4 flex items-center justify-center gap-2 px-4">
                                    <button
                                        onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                                        disabled={currentPage === 1}
                                        className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                        </svg>
                                        Previous
                                    </button>

                                    <div className="flex items-center gap-1">
                                        {/* First page */}
                                        {currentPage > 2 && (
                                            <>
                                                <button
                                                    onClick={() => handlePageChange(1)}
                                                    className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                                                >
                                                    1
                                                </button>
                                                {currentPage > 3 && <span className="px-2 text-gray-500">...</span>}
                                            </>
                                        )}

                                        {/* Previous page */}
                                        {currentPage > 1 && (
                                            <button
                                                onClick={() => handlePageChange(currentPage - 1)}
                                                className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                                            >
                                                {currentPage - 1}
                                            </button>
                                        )}

                                        {/* Current page */}
                                        <button
                                            disabled
                                            className="px-3 py-1.5 text-sm font-medium text-white bg-primary border border-primary rounded-lg cursor-default"
                                        >
                                            {currentPage}
                                        </button>

                                        {/* Next page */}
                                        {currentPage < totalPages && (
                                            <button
                                                onClick={() => handlePageChange(currentPage + 1)}
                                                className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                                            >
                                                {currentPage + 1}
                                            </button>
                                        )}

                                        {/* Last page */}
                                        {currentPage < totalPages - 1 && (
                                            <>
                                                {currentPage < totalPages - 2 && <span className="px-2 text-gray-500">...</span>}
                                                <button
                                                    onClick={() => handlePageChange(totalPages)}
                                                    className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                                                >
                                                    {totalPages}
                                                </button>
                                            </>
                                        )}
                                    </div>

                                    <button
                                        onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                                        disabled={currentPage === totalPages}
                                        className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
                                    >
                                        Next
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                        </svg>
                                    </button>

                                    <span className="ml-4 text-sm text-gray-600">
                                        Page {currentPage} of {totalPages} ({totalAssets} items)
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Hover Preview */}
            {hoverPreviewAsset && hoverPreviewAsset.type === 'Image' && (
                <div
                    className="fixed z-50 bg-white rounded-lg shadow-xl border border-gray-200 p-2 pointer-events-none"
                    style={{
                        left: hoverPosition.x,
                        top: hoverPosition.y - 10,
                        width: '220px',
                        transform: 'translateY(-100%)',
                    }}
                >
                    <div className="flex items-center justify-between mb-2 px-1">
                        <span className="text-xs font-medium text-gray-900 truncate flex-1 mr-2">
                            {hoverPreviewAsset.name}
                        </span>
                    </div>
                    <div className="relative bg-gray-100 rounded overflow-hidden" style={{ minHeight: '150px' }}>
                        <img
                            src={getAssetPreviewUrl(hoverPreviewAsset) || hoverPreviewAsset.s3Url}
                            alt={hoverPreviewAsset.name}
                            className="w-full h-auto max-h-[200px] object-contain rounded"
                        />
                    </div>
                </div>
            )}

            {/* Enhanced Preview Modal - Like Admin Media */}
            {isPreviewModalOpen && previewAsset && (
                <div className={`fixed inset-0 z-50 flex items-center justify-center ${isFullscreen ? 'bg-black' : 'bg-black/75 p-4'}`}>
                    <div
                        className={`bg-white shadow-2xl flex flex-col relative ${isFullscreen
                            ? 'w-full h-full rounded-none'
                            : 'rounded-lg w-full max-w-5xl h-[85vh]'
                            }`}
                    >
                        {/* Navigation buttons - inside the modal */}
                        {hasPreviousAsset && (
                            <button
                                onClick={handlePreviousAsset}
                                disabled={isNavigating}
                                className="absolute left-2 top-1/2 -translate-y-1/2 p-2 bg-black/50 hover:bg-black/70 rounded-full transition-colors z-10 disabled:opacity-50"
                                title="Previous (←)"
                            >
                                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                </svg>
                            </button>
                        )}

                        {hasNextAsset && (
                            <button
                                onClick={handleNextAsset}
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
                                <h3 className="text-sm font-semibold truncate text-gray-900">{previewAsset.name}</h3>
                                <div className="flex items-center gap-3 mt-1">
                                    <span className="text-xs text-gray-500">{previewAsset.type}</span>
                                    <span className="text-xs text-gray-400">•</span>
                                    <span className="text-xs text-gray-500">{previewAsset.size}</span>
                                    <span className="text-xs text-gray-400">•</span>
                                    <span className="text-xs text-gray-500">{previewAsset.created}</span>
                                    {totalAssets > 1 && (
                                        <>
                                            <span className="text-xs text-gray-400">•</span>
                                            <span className="text-xs text-gray-500">
                                                {currentPreviewIndex + 1} of {totalAssets}
                                            </span>
                                        </>
                                    )}
                                </div>
                            </div>
                            <div className="flex items-center gap-2 ml-4">
                                {/* Download button */}
                                {tokenPayload?.allowDownload && previewAsset.s3Url && (
                                    <button
                                        onClick={() => handleDownloadAsset(previewAsset)}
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
                                    onClick={closePreviewModal}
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
                            className="flex-1 overflow-hidden flex items-center justify-center bg-gray-100"
                            onTouchStart={handleTouchStart}
                            onTouchMove={handleTouchMove}
                            onTouchEnd={handleTouchEnd}
                        >
                            {previewAsset.type === 'Image' && previewAsset.s3Url ? (
                                <div className="relative w-full h-full flex items-center justify-center p-4">
                                    {!imageLoaded && (
                                        <div className="absolute inset-0 flex items-center justify-center">
                                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                                        </div>
                                    )}
                                    <img
                                        src={getAssetPreviewUrl(previewAsset) || previewAsset.s3Url}
                                        alt={previewAsset.name}
                                        className={`max-w-full max-h-full object-contain transition-opacity duration-200 ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
                                        onLoad={() => setImageLoaded(true)}
                                    />
                                </div>
                            ) : previewAsset.type === 'Video' && previewAsset.s3Url ? (
                                <video
                                    key={previewAsset.id}
                                    src={previewAsset.s3Url}
                                    controls
                                    autoPlay
                                    className="max-w-full max-h-full"
                                />
                            ) : previewAsset.type === 'PDF' && previewAsset.s3Url ? (
                                <div className="h-full w-full bg-gray-100">
                                    <iframe
                                        src={`${previewAsset.s3Url}#toolbar=${tokenPayload?.allowDownload ? '1' : '0'}&navpanes=0&scrollbar=1`}
                                        className="w-full h-full border-0"
                                        title={previewAsset.name}
                                    />
                                </div>
                            ) : (
                                <div className="text-center">
                                    <FileIcon type={previewAsset.type} size="large" />
                                    <p className="mt-4 text-gray-500">Preview not available</p>
                                    {tokenPayload?.allowDownload && previewAsset.s3Url && (
                                        <button
                                            onClick={() => handleDownloadAsset(previewAsset)}
                                            className="mt-4 px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity flex items-center gap-2 mx-auto"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                            </svg>
                                            Download File
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Thumbnail strip at bottom - Virtual scrolling */}
                        {totalAssets > 1 && (
                            <div className="border-t border-gray-200 bg-gray-50">
                                <div
                                    ref={thumbnailContainerRef}
                                    className="overflow-x-auto scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-transparent p-3"
                                    style={{ scrollbarWidth: 'thin' }}
                                    onScroll={(e) => {
                                        const target = e.target as HTMLDivElement;
                                        setScrollLeft(target.scrollLeft);
                                        setContainerWidth(target.clientWidth);
                                    }}
                                    onWheel={(e) => {
                                        // Convert vertical scroll to horizontal scroll
                                        if (thumbnailContainerRef.current) {
                                            e.preventDefault();
                                            thumbnailContainerRef.current.scrollLeft += e.deltaY;
                                        }
                                    }}
                                >
                                    {/* Virtual scroll container */}
                                    <div
                                        className="relative"
                                        style={{
                                            width: `${totalAssets * THUMBNAIL_TOTAL_WIDTH}px`,
                                            height: '64px'
                                        }}
                                    >
                                        {/* Render only visible thumbnails */}
                                        {Array.from({ length: visibleRange.endIndex - visibleRange.startIndex }, (_, i) => {
                                            const index = visibleRange.startIndex + i;
                                            const thumbAsset = allPreviewAssets[index];

                                            // Trigger load for this page if not loaded
                                            if (!thumbAsset) {
                                                loadPageForIndex(index);
                                            }

                                            const isCurrentAsset = thumbAsset?.id === previewAsset?.id;
                                            const thumbnailUrl = thumbAsset?.type === 'Image' ? getAssetPreviewUrl(thumbAsset) : null;

                                            return (
                                                <button
                                                    key={thumbAsset?.id || `placeholder-${index}`}
                                                    data-thumbnail
                                                    onClick={() => handleThumbnailClick(thumbAsset, index)}
                                                    className={`absolute flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden transition-all duration-200 ${isCurrentAsset
                                                        ? 'ring-2 ring-primary ring-offset-2 scale-105'
                                                        : 'hover:ring-2 hover:ring-gray-300 ring-offset-white opacity-70 hover:opacity-100'
                                                        } ring-offset-white`}
                                                    style={{
                                                        left: `${index * THUMBNAIL_TOTAL_WIDTH}px`,
                                                        top: 0
                                                    }}
                                                    title={thumbAsset?.name || `Asset ${index + 1}`}
                                                >
                                                    {thumbAsset ? (
                                                        thumbnailUrl ? (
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
                                                        )
                                                    ) : (
                                                        // Loading spinner for unloaded asset
                                                        <div className="w-full h-full flex items-center justify-center bg-gray-100">
                                                            <svg className="w-5 h-5 text-gray-400 animate-spin" fill="none" viewBox="0 0 24 24">
                                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                                                            </svg>
                                                        </div>
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            <WebsiteFooter />
        </div>
    );
}

function FileIcon({ type, size = "small" }: { type: string; size?: "small" | "medium" | "large" }) {
    const iconClass = size === "large" ? "w-20 h-20" : size === "medium" ? "w-12 h-12" : "w-5 h-5";

    switch (type) {
        case 'Folder':
            return (
                <svg className={`${iconClass} text-yellow-500`} fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                </svg>
            );
        case 'Image':
            return (
                <svg className={`${iconClass} text-green-500`} fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                </svg>
            );
        case 'Video':
            return (
                <svg className={`${iconClass} text-purple-500`} fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
                </svg>
            );
        case 'PDF':
            return (
                <svg className={`${iconClass} text-red-500`} fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
                </svg>
            );
        default:
            return (
                <svg className={`${iconClass} text-gray-500`} fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
                </svg>
            );
    }
}

export default function SharedMediaPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent"></div>
                    <p className="mt-2 text-gray-600">Loading...</p>
                </div>
            </div>
        }>
            <SharedMediaContent />
        </Suspense>
    );
}
