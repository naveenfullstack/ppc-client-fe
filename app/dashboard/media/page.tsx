"use client";

export const dynamic = 'force-dynamic';

import { useState, useRef, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { SignJWT, jwtVerify } from 'jose';
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { uploadToS3, validateFile, deleteFromS3, generateSignedUrl } from "@/shared/utils/s3UploadClient";
import { getUser, getAuthToken, validateToken } from "@/shared/utils/auth";
import Cookies from "js-cookie";
import { useFolders, useFolderTree, useFolderPath, useUpdateFolder, useDeleteFolder, useCreateFolder } from "@/shared/hooks/useFolders";
import { useAssets, useFolderAssets, useNestedAssets, bytesToGB, getFileTypeCategory, formatFileSize } from "@/shared/hooks/useAssets";
import { apiClient, API_ENDPOINTS } from "@/shared/config/api";
import AssetPreviewModal from './AssetPreviewModal';

// Helper function to get the best preview URL for an image asset
const getAssetPreviewUrl = (asset: any): string | null => {
    if (asset.type !== 'Image') return null;

    // Try to find an AVIF preview first (or any image preview)
    if (asset.preview && Array.isArray(asset.preview) && asset.preview.length > 0) {
        // Prefer AVIF, then any other image preview
        const avifPreview = asset.preview.find((p: any) => p.fileType === 'image/avif');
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

function MediaContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const queryClient = useQueryClient();
    const [mounted, setMounted] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [viewMode, setViewMode] = useState<"grid" | "list">("list");
    const [currentFolder, setCurrentFolder] = useState<string | null>(null);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [uploading, setUploading] = useState(false);
    const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
    const [editingFolderName, setEditingFolderName] = useState("");
    const [workspaceId, setWorkspaceId] = useState("default-workspace");
    const [isCreateFolderModalOpen, setIsCreateFolderModalOpen] = useState(false);
    const [newFolderName, setNewFolderName] = useState("");
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<{ type: 'folder' | 'asset', id: string, name: string, s3Key?: string, private?: boolean, hasContents?: boolean, isCurrentFolder?: boolean } | null>(null);
    const [isDeleteAllAssetsModalOpen, setIsDeleteAllAssetsModalOpen] = useState(false);
    const [isDeletingAllAssets, setIsDeletingAllAssets] = useState(false);
    const [deleteAllProgress, setDeleteAllProgress] = useState({ deleted: 0, total: 0 });
    const [error, setError] = useState<string | null>(null);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [deletingAssetId, setDeletingAssetId] = useState<string | null>(null);
    const [previewAsset, setPreviewAsset] = useState<any | null>(null);
    const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
    const [hoverPreviewAsset, setHoverPreviewAsset] = useState<any | null>(null);
    const [hoverPosition, setHoverPosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
    const fileInputRef = useRef<HTMLInputElement>(null);
    const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Share modal states
    const [isShareModalOpen, setIsShareModalOpen] = useState(false);
    const [shareFolder, setShareFolder] = useState<{ id: string; name: string } | null>(null);

    // Pagination state
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(50);

    // Preview modal pagination state - stores all loaded assets across pages
    const [previewAllAssets, setPreviewAllAssets] = useState<any[]>([]);
    const [previewLoadedPages, setPreviewLoadedPages] = useState<Set<number>>(new Set());

    const [sharePassword, setSharePassword] = useState("");
    const [sharePasswordEnabled, setSharePasswordEnabled] = useState(false);
    const [shareExpiryEnabled, setShareExpiryEnabled] = useState(false);
    const [shareExpiryDays, setShareExpiryDays] = useState(7);
    const [shareAllowDownload, setShareAllowDownload] = useState(true);
    const [shareIncludeSubfolders, setShareIncludeSubfolders] = useState(false);
    const [shareLinkCopied, setShareLinkCopied] = useState<string | null>(null);
    const [isGeneratingShareLink, setIsGeneratingShareLink] = useState(false);
    const [shareLinks, setShareLinks] = useState<Array<{
        id: string;
        url: string;
        token: string;
        password: boolean;
        passwordHash?: string;
        expiryDate: string | null;
        allowDownload: boolean;
        includeSubfolders: boolean;
        folderId: string;
        folderName: string;
        createdAt: Date;
    }>>([]);
    const [shareModalTab, setShareModalTab] = useState<'create' | 'manage'>('manage');
    const [isDeletingShareLink, setIsDeletingShareLink] = useState<string | null>(null);

    // Asset menu states
    const [openAssetMenuId, setOpenAssetMenuId] = useState<string | null>(null);
    const [assetDetailsModal, setAssetDetailsModal] = useState<any | null>(null);
    const [isAssetDetailsModalOpen, setIsAssetDetailsModalOpen] = useState(false);
    const [linkGenerationModal, setLinkGenerationModal] = useState<any | null>(null);
    const [isLinkGenerationModalOpen, setIsLinkGenerationModalOpen] = useState(false);
    const [linkExpiryOption, setLinkExpiryOption] = useState<'1hour' | '24hours' | '7days' | 'forever'>('1hour');
    const [generatedLinks, setGeneratedLinks] = useState<Array<{
        generatedTime: string;
        url: string;
        expiry: string;
        expireIn: string;
    }>>([]);
    const [isGeneratingLink, setIsGeneratingLink] = useState(false);
    const [copiedLinkIndex, setCopiedLinkIndex] = useState<number | null>(null);
    const [copiedS3UrlIndex, setCopiedS3UrlIndex] = useState<number | null>(null);
    const [deletingLinkIndex, setDeletingLinkIndex] = useState<number | null>(null);
    const [copiedAssetId, setCopiedAssetId] = useState<string | null>(null);
    const [showPrivateAssetWarning, setShowPrivateAssetWarning] = useState(false);
    const [privateAssetForWarning, setPrivateAssetForWarning] = useState<any | null>(null);

    // Prevent hydration mismatch by ensuring client-side only rendering
    useEffect(() => {
        setMounted(true);
    }, []);

    // Read folder ID and page from URL on mount
    useEffect(() => {
        if (mounted) {
            const folderIdFromUrl = searchParams.get('folder');
            if (folderIdFromUrl) {
                setCurrentFolder(folderIdFromUrl);
            }

            // Read page from URL
            const pageFromUrl = searchParams.get('page');
            if (pageFromUrl) {
                const pageNum = parseInt(pageFromUrl, 10);
                if (!isNaN(pageNum) && pageNum > 0) {
                    setCurrentPage(pageNum);
                }
            }

            // Check if we should refresh after upload
            const shouldRefresh = searchParams.get('refresh');
            if (shouldRefresh === 'true') {
                // Wait for backend to process uploads, then do comprehensive refresh
                setTimeout(async () => {
                    await Promise.all([refetchAssets(), refetchFolders(), refetchFolderTree(), refetchAllAssets()]);
                }, 1500);

                // Remove the refresh parameter from URL
                const params = new URLSearchParams(searchParams.toString());
                params.delete('refresh');
                const newUrl = params.toString()
                    ? `/dashboard/media?${params.toString()}`
                    : '/dashboard/media';
                router.replace(newUrl);
            }
        }
    }, [mounted, searchParams]);

    // Fetch folders from API
    const { data: foldersData, isLoading: foldersLoading, refetch: refetchFolders } = useFolders(workspaceId);
    const { data: folderTreeData, isLoading: folderTreeLoading, refetch: refetchFolderTree } = useFolderTree(workspaceId);
    const { data: folderPathData } = useFolderPath(currentFolder);
    const updateFolderMutation = useUpdateFolder(workspaceId);
    const deleteFolderMutation = useDeleteFolder(workspaceId);
    const createFolderMutation = useCreateFolder(workspaceId);

    // Fetch assets from API (uses FOLDER_MEDIA when currentFolder is set)
    const { data: assetsData, isLoading: assetsLoading, refetch: refetchAssets } = useFolderAssets(workspaceId, currentFolder, itemsPerPage, currentPage);

    // Fetch all assets for workspace-wide storage stats (uses different query key)
    const { data: allAssetsData, refetch: refetchAllAssets } = useAssets(workspaceId);

    // Get workspace ID from cookie on mount
    useEffect(() => {
        try {
            const workspaceCookie = Cookies.get('pepcut_selected_workspace');
            if (workspaceCookie) {
                const workspaceData = JSON.parse(workspaceCookie);
                setWorkspaceId(workspaceData.workspaceId || 'default-workspace');
            }
        } catch (e) {
            console.error('Failed to parse workspace cookie:', e);
        }
    }, []);

    // Transform API assets to match component structure
    const apiAssets = assetsData?.items.map(asset => {
        // Parse folderid if it exists (check both folderId and folderid fields, handle as string)
        let parentFolderId = null;
        const folderIdValue = asset.folderId || asset.folderid;

        if (folderIdValue) {
            // If it's a non-empty string, use it directly
            if (typeof folderIdValue === 'string' && folderIdValue.trim() !== '') {
                parentFolderId = folderIdValue;
            } else if (typeof folderIdValue !== 'string') {
                // Fallback: try to parse as JSON array (for backward compatibility)
                try {
                    const folderIds = JSON.parse(String(folderIdValue));
                    parentFolderId = Array.isArray(folderIds) ? folderIds[0] || null : null;
                } catch (e) {
                    console.error('Failed to parse folderid:', e);
                }
            }
        }

        return {
            id: asset.fileId || asset.assetId,
            type: getFileTypeCategory(asset.filetype || asset.type || ''),
            name: asset.filename || asset.fileName || 'Unnamed File',
            created: new Date(asset.createdAt || asset.uploadedat || '').toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            }),
            size: formatFileSize(asset.size || parseInt(asset.filesize || '0')),
            parentId: parentFolderId,
            s3Url: asset.s3Url,
            s3Key: asset.s3Key,
            private: asset.private || false,
            preview: asset.preview || undefined,
        };
    }) || [];

    // Transform API folders to match component structure
    // Only show folders whose parentFolderId matches the current folder (nested display)
    const apiFolders = foldersData?.folders
        .filter(folder => {
            // Backend returns parentFolderId, normalize to handle both
            const folderParentId = folder.parentFolderId || folder.parentId || null;
            const currentFolderId = currentFolder || null;
            return folderParentId === currentFolderId;
        })
        .map(folder => ({
            id: folder.folderId,
            type: 'Folder',
            name: folder.folderName,
            created: new Date(folder.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
            size: '',
            parentId: folder.parentFolderId || folder.parentId || null,
        })) || [];

    // Filter assets to show only those in the current folder (nested display)
    const filteredApiAssets = apiAssets.filter(asset => {
        const assetParentId = asset.parentId || null;
        const currentFolderId = currentFolder || null;
        return assetParentId === currentFolderId;
    });

    // Get breadcrumb path from API
    const breadcrumbPath = folderPathData?.path || [];

    // Combine folders and assets for display
    // apiFolders: filtered to show only child folders of current directory
    // filteredApiAssets: filtered to show only assets in current folder
    const files = [...apiFolders, ...filteredApiAssets];

    const filteredFiles = files.filter(file =>
        file.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const folders = filteredFiles.filter(file => file.type === 'Folder');
    const assets = filteredFiles.filter(file => file.type !== 'Folder');

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as HTMLElement;
            if (!target.closest('.asset-menu-dropdown') && !target.closest('.asset-menu-button')) {
                setOpenAssetMenuId(null);
            }
        };

        if (openAssetMenuId) {
            document.addEventListener('mousedown', handleClickOutside);
            return () => document.removeEventListener('mousedown', handleClickOutside);
        }
    }, [openAssetMenuId]);

    // Prevent hydration mismatch
    if (!mounted) {
        return (
            <DashboardLayout>
                <div className="p-6">
                    <div className="mb-6">
                        <h1 className="text-2xl font-semibold text-gray-900">Media</h1>
                        <p className="text-sm text-gray-600 mt-1">Loading...</p>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    // Helper function to build URL with current folder and page
    const buildMediaUrl = (folderId: string | null, page: number) => {
        const params = new URLSearchParams();
        if (folderId) {
            params.set('folder', folderId);
        }
        if (page > 1) {
            params.set('page', page.toString());
        }
        const queryString = params.toString();
        return queryString ? `/dashboard/media?${queryString}` : '/dashboard/media';
    };

    // Handle page change with URL update
    const handlePageChange = (newPage: number) => {
        setCurrentPage(newPage);
        router.push(buildMediaUrl(currentFolder, newPage));
    };

    const handleFolderClick = (folderId: string) => {
        setCurrentFolder(folderId);
        setCurrentPage(1); // Reset to first page when navigating
        router.push(buildMediaUrl(folderId, 1));
    };

    const handleBreadcrumbClick = (folderId: string | null) => {
        setCurrentFolder(folderId);
        setCurrentPage(1); // Reset to first page when navigating
        router.push(buildMediaUrl(folderId, 1));
    };

    const handleUploadClick = () => {
        if (!uploading) {
            // Navigate to upload page
            if (currentFolder) {
                router.push(`/dashboard/media/upload?folder=${currentFolder}`);
            } else {
                router.push('/dashboard/media/upload');
            }
        }
    };

    const handleCancelUpload = () => {
        setUploading(false);
        setUploadProgress(0);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleEditFolder = (folderId: string, currentName: string) => {
        setEditingFolderId(folderId);
        setEditingFolderName(currentName);
    };

    const handleSaveFolderName = async () => {
        if (!editingFolderId || !editingFolderName.trim()) return;

        try {
            await updateFolderMutation.mutateAsync({
                folderId: editingFolderId,
                folderName: editingFolderName.trim()
            });
            setEditingFolderId(null);
            setEditingFolderName("");
            setError(null);
        } catch (error: any) {
            console.error('Failed to update folder:', error);
            setError(error.response?.data?.message || 'Failed to update folder name');
        }
    };

    const handleCancelEdit = () => {
        setEditingFolderId(null);
        setEditingFolderName("");
    };

    const handleRefresh = async () => {
        setIsRefreshing(true);
        await Promise.all([refetchFolders(), refetchFolderTree(), refetchAssets(), refetchAllAssets()]);
        setIsRefreshing(false);
    };

    const handleDeleteFolder = async (folderId: string, folderName: string) => {
        // Check if folder has any assets inside it (use allAssetsData for workspace-wide check)
        const folderAssets = allAssetsData?.items.filter(asset => {
            const assetFolderId = asset.folderId || asset.folderid;
            return assetFolderId === folderId;
        }) || [];

        // Check if folder has any subfolders
        const subFolders = foldersData?.folders.filter(folder => {
            const parentId = folder.parentFolderId || folder.parentId;
            return parentId === folderId;
        }) || [];

        const hasContents = folderAssets.length > 0 || subFolders.length > 0;

        setDeleteTarget({ type: 'folder', id: folderId, name: folderName, hasContents });
        setIsDeleteModalOpen(true);
    };

    const handleDeleteCurrentFolder = async () => {
        if (!currentFolder) return;

        // Get current folder name from breadcrumb
        const currentFolderName = breadcrumbPath.length > 0
            ? breadcrumbPath[breadcrumbPath.length - 1].folderName
            : 'Current Folder';

        // Check if current folder is empty (no assets and no subfolders)
        const hasAssets = filteredApiAssets.length > 0;
        const hasSubfolders = apiFolders.length > 0;
        const hasContents = hasAssets || hasSubfolders;

        setDeleteTarget({
            type: 'folder',
            id: currentFolder,
            name: currentFolderName,
            hasContents,
            isCurrentFolder: true
        });
        setIsDeleteModalOpen(true);
    };

    const handleDeleteAllAssets = () => {
        if (!currentFolder) return;
        // Use totalItems from API for accurate count (not just current page)
        const totalAssets = assetsData?.totalItems || filteredApiAssets.length;
        if (totalAssets === 0) return;
        setDeleteAllProgress({ deleted: 0, total: totalAssets });
        setIsDeleteAllAssetsModalOpen(true);
    };

    const confirmDeleteAllAssets = async () => {
        if (!currentFolder) return;

        setIsDeletingAllAssets(true);
        let successCount = 0;
        let errorCount = 0;
        let currentDeletePage = 1;
        const deletePageSize = 50;
        let hasMoreToDelete = true;

        try {
            // Paginate through all pages and delete all assets
            while (hasMoreToDelete) {
                // Fetch assets for current page (always page 1 since we're deleting)
                const response = await apiClient.get(
                    API_ENDPOINTS.FOLDER_MEDIA(workspaceId, currentFolder, deletePageSize, 1)
                );
                const pageAssets = response.data.items || [];

                if (pageAssets.length === 0) {
                    hasMoreToDelete = false;
                    break;
                }

                // Delete all assets on this page
                for (const asset of pageAssets) {
                    try {
                        const fileName = asset.filename || asset.fileName || '';
                        const fileExtension = fileName.split('.').pop() || '';
                        const keyToDelete = asset.s3Key || `${workspaceId}/${asset.fileId || asset.assetId}.${fileExtension}`;
                        const isPrivateAsset = asset.private || false;

                        const result = await deleteFromS3(keyToDelete, workspaceId, fileExtension, true, isPrivateAsset);

                        if (result.success) {
                            successCount++;
                        } else {
                            errorCount++;
                        }

                        // Update progress
                        setDeleteAllProgress(prev => ({ ...prev, deleted: successCount + errorCount }));
                    } catch (err) {
                        errorCount++;
                        setDeleteAllProgress(prev => ({ ...prev, deleted: successCount + errorCount }));
                    }
                }

                // Check if there are more pages
                hasMoreToDelete = response.data.hasMore || false;
                currentDeletePage++;

                // Safety limit to prevent infinite loops (max 100 iterations = 5000 files)
                if (currentDeletePage > 100) {
                    hasMoreToDelete = false;
                }
            }

            setIsDeleteAllAssetsModalOpen(false);
            setIsDeletingAllAssets(false);
            setDeleteAllProgress({ deleted: 0, total: 0 });

            if (errorCount > 0) {
                setError(`Deleted ${successCount} files. Failed to delete ${errorCount} files.`);
            } else {
                setError(null);
            }

            // Refresh after deletion
            setTimeout(async () => {
                await handleRefresh();
            }, 1500);
        } catch (error: any) {
            console.error('Failed to delete all assets:', error);
            setIsDeleteAllAssetsModalOpen(false);
            setIsDeletingAllAssets(false);
            setDeleteAllProgress({ deleted: 0, total: 0 });
            setError(error.message || 'Failed to delete all assets');
        }
    };

    const handleDeleteAsset = async (assetId: string, fileName: string, s3Key?: string, isPrivate?: boolean) => {
        setDeleteTarget({ type: 'asset', id: assetId, name: fileName, s3Key, private: isPrivate });
        setIsDeleteModalOpen(true);
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;

        try {
            if (deleteTarget.type === 'folder') {
                const wasCurrentFolder = deleteTarget.isCurrentFolder;
                await deleteFolderMutation.mutateAsync(deleteTarget.id);
                setIsDeleteModalOpen(false);
                setDeleteTarget(null);

                // If we deleted the current folder, navigate to parent folder
                if (wasCurrentFolder) {
                    // Get parent folder from breadcrumb (second to last item, as last is current folder)
                    const parentFolderId = breadcrumbPath.length > 1
                        ? breadcrumbPath[breadcrumbPath.length - 2].folderId
                        : null;

                    setCurrentFolder(parentFolderId);
                    router.push(buildMediaUrl(parentFolderId, 1));
                }
            } else if (deleteTarget.type === 'asset') {
                // Close modal immediately for instant feedback
                setIsDeleteModalOpen(false);
                const assetIdToDelete = deleteTarget.id;
                setDeleteTarget(null);

                // Set deleting state to show spinner
                setDeletingAssetId(assetIdToDelete);

                // Use s3Key if available, otherwise fall back to constructing it
                const fileExtension = deleteTarget.name.split('.').pop() || '';
                const keyToDelete = deleteTarget.s3Key || `${workspaceId}/${assetIdToDelete}.${fileExtension}`;

                // Determine if it's a private asset
                const isPrivateAsset = deleteTarget.private || false;

                // Delete from S3 - use correct bucket based on private flag
                const result = await deleteFromS3(keyToDelete, workspaceId, fileExtension, true, isPrivateAsset);

                if (!result.success) {
                    setError(result.error || 'Failed to delete file');
                } else {
                    setError(null);
                }

                // Wait 1.5 seconds then auto-refresh
                setTimeout(async () => {
                    await handleRefresh();
                    // Clear deleting state after refresh
                    setDeletingAssetId(null);
                }, 1500);
            }
        } catch (error: any) {
            console.error('Failed to delete:', error);
            setIsDeleteModalOpen(false);
            setDeleteTarget(null);
            setError(error.response?.data?.message || error.message || 'Failed to delete');
        }
    };

    const handleCreateFolder = async () => {
        if (!newFolderName.trim()) {
            setError('Please enter a folder name');
            return;
        }

        try {
            await createFolderMutation.mutateAsync({
                folderName: newFolderName.trim(),
                workspaceId: workspaceId,
                parentFolderId: currentFolder
            });
            setIsCreateFolderModalOpen(false);
            setNewFolderName("");
            setError(null);

            // Auto-refresh after folder creation
            setTimeout(() => {
                refetchFolders();
                refetchFolderTree();
            }, 500);
        } catch (error: any) {
            console.error('Failed to create folder:', error);
            setError(error.response?.data?.message || 'Failed to create folder');
        }
    };

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        // Validate file
        const validation = validateFile(file);
        if (!validation.valid) {
            setError(validation.error || "Invalid file");
            return;
        }

        // Get user info from cookie
        const user = getUser();
        const userId = user?.userId || 'anonymous';

        setUploading(true);
        setUploadProgress(0);

        try {
            const result = await uploadToS3(file, {
                useClientBucket: true,
                workspaceId: workspaceId,
                folderId: currentFolder?.toString(),
                onProgress: (progress) => {
                    setUploadProgress(progress);
                },
                onError: (error) => {
                    console.error('Upload error:', error);
                    setError(error.message || 'Upload failed');
                    setUploading(false);
                    setUploadProgress(0);
                },
                onSuccess: (_assetId, _s3Url) => {
                    console.log('Upload successful! Refreshing asset list...');
                    setError(null);

                    // Wait for S3 event handler to process, then do full refresh
                    setTimeout(async () => {
                        await Promise.all([refetchAssets(), refetchFolders(), refetchFolderTree(), refetchAllAssets()]);
                    }, 2000);

                    setTimeout(() => {
                        setUploading(false);
                        setUploadProgress(0);
                        // Reset file input
                        if (fileInputRef.current) {
                            fileInputRef.current.value = '';
                        }
                    }, 2500);
                }
            });

            if (!result.success) {
                setError(result.error || 'Upload failed');
                setUploading(false);
                setUploadProgress(0);
            }
        } catch (error: any) {
            console.error('Upload error:', error);
            setError(error.message || 'Upload failed');
            setUploading(false);
            setUploadProgress(0);
        }
    };

    const handleAssetClick = async (file: any) => {
        // Initialize preview with current page assets at the correct position
        // If on page 2, assets should be at indices 50-99, not 0-49
        const startIndex = (currentPage - 1) * itemsPerPage;
        const totalItems = assetsData?.totalItems || filteredApiAssets.length;

        // Create array with correct size, filled with nulls, then place assets at correct position
        const initialAssets: any[] = new Array(totalItems).fill(null);
        filteredApiAssets.forEach((asset, i) => {
            initialAssets[startIndex + i] = asset;
        });

        setPreviewAllAssets(initialAssets);
        setPreviewLoadedPages(new Set([currentPage]));
        setPreviewAsset(file);
        setIsPreviewModalOpen(true);
    };

    const handleClosePreview = () => {
        setIsPreviewModalOpen(false);
        setPreviewAsset(null);
        // Clear loaded assets to free memory
        setPreviewAllAssets([]);
        setPreviewLoadedPages(new Set());
    };

    // Load a specific page for the preview modal
    const handleLoadPreviewPage = async (page: number): Promise<any[]> => {
        if (previewLoadedPages.has(page)) {
            return [];
        }

        try {
            const response = await apiClient.get(
                currentFolder
                    ? API_ENDPOINTS.FOLDER_MEDIA(workspaceId, currentFolder, itemsPerPage, page)
                    : API_ENDPOINTS.GET_MEDIA(workspaceId, itemsPerPage, page)
            );

            const newAssets = response.data.items.map((asset: any) => {
                let parentFolderId = null;
                const folderIdValue = asset.folderId || asset.folderid;
                if (folderIdValue && typeof folderIdValue === 'string' && folderIdValue.trim() !== '') {
                    parentFolderId = folderIdValue;
                }

                return {
                    id: asset.fileId || asset.assetId,
                    type: getFileTypeCategory(asset.filetype || asset.type || ''),
                    name: asset.filename || asset.fileName || 'Unnamed File',
                    created: new Date(asset.createdAt || asset.uploadedat || '').toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                    }),
                    size: formatFileSize(asset.size || parseInt(asset.filesize || '0')),
                    parentId: parentFolderId,
                    s3Url: asset.s3Url,
                    s3Key: asset.s3Key,
                    private: asset.private || false,
                    preview: asset.preview || undefined,
                };
            }).filter((asset: any) => {
                const assetParentId = asset.parentId || null;
                const currentFolderId = currentFolder || null;
                return assetParentId === currentFolderId;
            });

            // Merge new assets into the correct position
            setPreviewAllAssets(prev => {
                const newAll = [...prev];
                const startIndex = (page - 1) * itemsPerPage;

                // Ensure array is large enough
                while (newAll.length < startIndex + newAssets.length) {
                    newAll.push(null);
                }

                // Insert new assets at the correct position
                newAssets.forEach((asset: any, i: number) => {
                    newAll[startIndex + i] = asset;
                });

                return newAll;
            });

            setPreviewLoadedPages(prev => new Set([...prev, page]));

            return newAssets;
        } catch (error) {
            console.error('Failed to load page for preview:', error);
            return [];
        }
    };

    const handleNavigateAsset = (asset: any) => {
        setPreviewAsset(asset);
    };

    const handleDownloadAsset = async (asset: any) => {
        if (!asset.s3Url) return;

        try {
            // Generate signed URL for download
            const result = await generateSignedUrl(asset.s3Url, 300, true, asset.private || false);

            if (result.success && result.signedUrl) {
                // Fetch the file as blob
                const response = await fetch(result.signedUrl);
                if (!response.ok) throw new Error('Download failed');

                const blob = await response.blob();

                // Create blob URL and trigger download
                const blobUrl = window.URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = blobUrl;
                link.download = asset.name;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);

                // Clean up blob URL
                window.URL.revokeObjectURL(blobUrl);
            } else {
                setError('Failed to generate download URL');
            }
        } catch (error: any) {
            console.error('Download error:', error);
            setError('Failed to download file');
        }
    };

    const handleCopySignedUrl = async (asset: any) => {
        if (!asset.s3Url) return;

        try {
            // Generate signed URL with 1 hour expiry
            const result = await generateSignedUrl(asset.s3Url, 3600, true, asset.private || false);

            if (result.success && result.signedUrl) {
                await navigator.clipboard.writeText(result.signedUrl);
            } else {
                setError('Failed to generate signed URL');
            }
        } catch (error: any) {
            console.error('Copy URL error:', error);
            setError('Failed to copy signed URL');
        }
    };

    const handleCopyAssetId = async (asset: any) => {
        if (!asset.id) return;

        try {
            await navigator.clipboard.writeText(asset.id);
        } catch (error: any) {
            console.error('Copy ID error:', error);
            setError('Failed to copy asset ID');
        }
    };

    const handleDeleteAssetFromPreview = async (asset: any) => {
        if (!asset.id) return;

        try {
            // Use s3Key if available, otherwise fall back to constructing it
            const fileExtension = asset.name.split('.').pop() || '';
            const keyToDelete = asset.s3Key || `${workspaceId}/${asset.id}.${fileExtension}`;

            // Determine if it's a private asset
            const isPrivateAsset = asset.private || false;

            // Delete from S3 - use correct bucket based on private flag
            const result = await deleteFromS3(keyToDelete, workspaceId, fileExtension, true, isPrivateAsset);

            if (!result.success) {
                setError(result.error || 'Failed to delete file');
                throw new Error(result.error || 'Failed to delete file');
            } else {
                setError(null);
            }

            // Wait then auto-refresh
            setTimeout(async () => {
                await handleRefresh();
            }, 1500);
        } catch (error: any) {
            console.error('Delete error:', error);
            setError('Failed to delete file');
            throw error;
        }
    };

    // Share folder handlers
    const handleOpenShareModal = async (folderId: string, folderName: string) => {
        setShareFolder({ id: folderId, name: folderName });
        setSharePassword("");
        setSharePasswordEnabled(false);
        setShareExpiryEnabled(false);
        setShareExpiryDays(7);
        setShareAllowDownload(true);
        setShareIncludeSubfolders(false);
        setShareLinkCopied(null);
        setShareModalTab('manage');
        setIsShareModalOpen(true);

        // Load existing share links from folder data
        const folder = foldersData?.folders.find(f => f.folderId === folderId);
        if (folder?.sharedUrls && folder.sharedUrls.length > 0) {
            const jwtSecret = process.env.NEXT_PUBLIC_JWT_SECRET || 'default-secret';
            const secretKey = new TextEncoder().encode(jwtSecret);
            const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || '';

            // Decode each token to get link details
            const decodedLinks = await Promise.all(
                folder.sharedUrls.map(async (token, index) => {
                    try {
                        const { payload } = await jwtVerify(token, secretKey);
                        return {
                            id: `link-${index}-${Date.now()}`,
                            url: `${baseUrl}/media/shared?token=${token}`,
                            token: token,
                            password: payload.passwordProtection as boolean || false,
                            passwordHash: payload.password as string || undefined,
                            expiryDate: payload.linkExpireDate as string || null,
                            allowDownload: payload.allowDownload as boolean ?? true,
                            includeSubfolders: payload.includeSubfolders as boolean ?? false,
                            folderId: payload.folderId as string || folderId,
                            folderName: payload.folderName as string || folderName,
                            createdAt: new Date(payload.createdAt as string || Date.now())
                        };
                    } catch (e) {
                        // Token might be expired or invalid, still show it
                        return {
                            id: `link-${index}-${Date.now()}`,
                            url: `${baseUrl}/media/shared?token=${token}`,
                            token: token,
                            password: false,
                            expiryDate: null,
                            allowDownload: true,
                            includeSubfolders: false,
                            folderId: folderId,
                            folderName: folderName,
                            createdAt: new Date()
                        };
                    }
                })
            );
            setShareLinks(decodedLinks);
        } else {
            setShareLinks([]);
        }
    };

    const handleCloseShareModal = () => {
        setIsShareModalOpen(false);
        setShareFolder(null);
        setSharePassword("");
        setShareLinks([]);
    };

    const handleGenerateShareLink = async () => {
        if (!shareFolder) return;

        setIsGeneratingShareLink(true);
        try {
            const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || '';

            // Calculate expiry date if enabled
            let expiryDate: string | null = null;
            if (shareExpiryEnabled) {
                const expiry = new Date();
                expiry.setDate(expiry.getDate() + shareExpiryDays);
                expiryDate = expiry.toISOString();
            }

            // Hash password using SHA-256 (bcrypt-like for client-side)
            let passwordHash: string | undefined;
            if (sharePasswordEnabled && sharePassword) {
                const encoder = new TextEncoder();
                const data = encoder.encode(sharePassword);
                const hashBuffer = await crypto.subtle.digest('SHA-256', data);
                const hashArray = Array.from(new Uint8Array(hashBuffer));
                passwordHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
            }

            // Get JWT secret from environment
            const jwtSecret = process.env.NEXT_PUBLIC_JWT_SECRET || 'default-secret';
            const secretKey = new TextEncoder().encode(jwtSecret);

            // Get current user ID from auth token and email from user cookie
            const authToken = getAuthToken();
            const decodedToken = authToken ? validateToken(authToken) : null;
            const userId = decodedToken?.userId || null;
            const user = getUser();
            const userEmail = user?.email || null;

            // Create JWT payload
            const payload = {
                folder: true,
                folderId: shareFolder.id,
                folderName: shareFolder.name,
                workspaceId: workspaceId,
                passwordProtection: sharePasswordEnabled,
                password: passwordHash || null,
                linkExpireDate: expiryDate,
                allowDownload: shareAllowDownload,
                includeSubfolders: shareIncludeSubfolders,
                createdAt: new Date().toISOString(),
                createdBy: userId,
                createdByEmail: userEmail,
            };

            // Generate JWT token
            const token = await new SignJWT(payload)
                .setProtectedHeader({ alg: 'HS256' })
                .setIssuedAt()
                .setExpirationTime(expiryDate ? new Date(expiryDate).getTime() / 1000 : '365d')
                .sign(secretKey);

            // Get existing tokens from current links
            const existingTokens = shareLinks.map(link => link.token);
            const updatedTokens = [...existingTokens, token];

            // Save tokens to folder via API
            await apiClient.put(API_ENDPOINTS.UPDATE_FOLDER(shareFolder.id), {
                folderName: shareFolder.name,
                sharedUrls: updatedTokens
            });

            // Refresh folders data
            await refetchFolders();

            // Generate share URL with token
            const generatedLink = `${baseUrl}/media/shared?token=${token}`;

            // Add new link to the list
            const newLink = {
                id: `link-${Date.now()}`,
                url: generatedLink,
                token: token,
                password: sharePasswordEnabled,
                passwordHash: passwordHash,
                expiryDate: expiryDate,
                allowDownload: shareAllowDownload,
                includeSubfolders: shareIncludeSubfolders,
                folderId: shareFolder.id,
                folderName: shareFolder.name,
                createdAt: new Date()
            };
            setShareLinks(prev => [newLink, ...prev]);

            // Reset form for next link
            setSharePassword("");
            setSharePasswordEnabled(false);
            setShareExpiryEnabled(false);
            setShareExpiryDays(7);
            setShareAllowDownload(true);
            setShareIncludeSubfolders(false);
            setShareModalTab('manage');
        } catch (error) {
            console.error('Failed to generate share link:', error);
            setError('Failed to generate share link');
        } finally {
            setIsGeneratingShareLink(false);
        }
    };

    const handleCopyShareLink = async (linkUrl: string, linkId: string) => {
        try {
            await navigator.clipboard.writeText(linkUrl);
            setShareLinkCopied(linkId);
            setTimeout(() => setShareLinkCopied(null), 2000);
        } catch (error) {
            console.error('Failed to copy link:', error);
        }
    };

    const handleDeleteShareLink = async (linkId: string) => {
        if (!shareFolder) return;

        setIsDeletingShareLink(linkId);
        try {
            // Find the link to delete and get its token
            const linkToDelete = shareLinks.find(link => link.id === linkId);
            if (!linkToDelete) return;

            // Get remaining tokens (exclude the one being deleted)
            const remainingTokens = shareLinks
                .filter(link => link.id !== linkId)
                .map(link => link.token);

            // Update folder via API with remaining tokens
            await apiClient.put(API_ENDPOINTS.UPDATE_FOLDER(shareFolder.id), {
                folderName: shareFolder.name,
                sharedUrls: remainingTokens
            });

            // Refresh folders data
            await refetchFolders();

            // Update local state
            setShareLinks(prev => prev.filter(link => link.id !== linkId));
        } catch (error) {
            console.error('Failed to delete share link:', error);
            setError('Failed to delete share link');
        } finally {
            setIsDeletingShareLink(null);
        }
    };

    const formatShareLinkExpiry = (expiryDate: string | null) => {
        if (!expiryDate) return 'Never expires';
        const expiry = new Date(expiryDate);
        const now = new Date();
        const daysLeft = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        if (daysLeft <= 0) return 'Expired';
        if (daysLeft === 1) return '1 day left';
        return `${daysLeft} days left`;
    };

    // Calculate expiration status for generated URLs
    const calculateUrlExpiration = (generatedTime: string, expireIn: string) => {
        if (expireIn === 'never') return { status: 'active', timeLeft: 'Never expires', expired: false };

        const generated = new Date(generatedTime);
        const now = new Date();

        // Convert expireIn to seconds
        let expirySeconds = 0;
        if (expireIn.endsWith('m')) {
            expirySeconds = parseInt(expireIn) * 60;
        } else if (expireIn.endsWith('h')) {
            expirySeconds = parseInt(expireIn) * 3600;
        } else if (expireIn.endsWith('d')) {
            expirySeconds = parseInt(expireIn) * 86400;
        }

        const expiryTime = new Date(generated.getTime() + expirySeconds * 1000);
        const timeLeftMs = expiryTime.getTime() - now.getTime();

        if (timeLeftMs <= 0) {
            return { status: 'expired', timeLeft: 'Expired', expired: true };
        }

        // Format time left
        const daysLeft = Math.floor(timeLeftMs / (1000 * 60 * 60 * 24));
        const hoursLeft = Math.floor((timeLeftMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutesLeft = Math.floor((timeLeftMs % (1000 * 60 * 60)) / (1000 * 60));

        let timeLeftStr = '';
        if (daysLeft > 0) {
            timeLeftStr = `${daysLeft}d ${hoursLeft}h left`;
        } else if (hoursLeft > 0) {
            timeLeftStr = `${hoursLeft}h ${minutesLeft}m left`;
        } else {
            timeLeftStr = `${minutesLeft}m left`;
        }

        return { status: 'active', timeLeft: timeLeftStr, expired: false };
    };

    // Asset menu handlers
    const toggleAssetMenu = (assetId: string) => {
        setOpenAssetMenuId(openAssetMenuId === assetId ? null : assetId);
    };

    const handleViewAssetDetails = (asset: any) => {
        setAssetDetailsModal(asset);
        setIsAssetDetailsModalOpen(true);
        setOpenAssetMenuId(null);
    };

    const handleCloseAssetDetails = () => {
        setIsAssetDetailsModalOpen(false);
        setAssetDetailsModal(null);
    };

    const handleOpenLinkGeneration = (asset: any) => {
        setLinkGenerationModal(asset);
        setIsLinkGenerationModalOpen(true);
        setGeneratedLinks([]);
        setLinkExpiryOption('1hour');
        setOpenAssetMenuId(null);
    };

    const handleCloseLinkGeneration = () => {
        setIsLinkGenerationModalOpen(false);
        setLinkGenerationModal(null);
        setGeneratedLinks([]);
        setCopiedLinkIndex(null);
    };

    const handleGenerateAssetLink = async () => {
        if (!linkGenerationModal) return;

        setIsGeneratingLink(true);
        try {
            let expirySeconds;
            let expiryLabel;
            let expireInFormat;

            switch (linkExpiryOption) {
                case '1hour':
                    expirySeconds = 3600;
                    expiryLabel = '1 hour';
                    expireInFormat = '1h';
                    break;
                case '24hours':
                    expirySeconds = 86400;
                    expiryLabel = '24 hours';
                    expireInFormat = '24h';
                    break;
                case '7days':
                    expirySeconds = 604800;
                    expiryLabel = '7 days';
                    expireInFormat = '7d';
                    break;
                case 'forever':
                    expirySeconds = 3153600000; // 100 years - effectively never expires
                    expiryLabel = 'Never';
                    expireInFormat = 'never';
                    break;
                default:
                    expirySeconds = 3600;
                    expiryLabel = '1 hour';
                    expireInFormat = '1h';
            }

            const result = await generateSignedUrl(
                linkGenerationModal.s3Url,
                expirySeconds,
                true,
                linkGenerationModal.private || false
            );

            if (result.success && result.signedUrl) {
                const newLink = {
                    url: result.signedUrl,
                    expiry: expiryLabel,
                    generatedTime: new Date().toISOString(),
                    expireIn: expireInFormat
                };
                setGeneratedLinks(prev => [...prev, newLink]);
            } else {
                setError('Failed to generate link');
            }
        } catch (error: any) {
            console.error('Link generation error:', error);
            setError('Failed to generate link');
        } finally {
            setIsGeneratingLink(false);
        }
    };

    const handleCopyGeneratedLink = async (url: string, index: number) => {
        try {
            await navigator.clipboard.writeText(url);
            setCopiedLinkIndex(index);
            setTimeout(() => setCopiedLinkIndex(null), 2000);
        } catch (error: any) {
            console.error('Copy error:', error);
            setError('Failed to copy link');
        }
    };

    const handleDeleteGeneratedUrl = async (index: number) => {
        if (!linkGenerationModal) return;

        setDeletingLinkIndex(index);
        try {
            // Remove the link from local state
            setGeneratedLinks(prev => prev.filter((_, i) => i !== index));
        } catch (error: any) {
            console.error('Failed to delete generated URL:', error);
            setError('Failed to delete link');
        } finally {
            setDeletingLinkIndex(null);
        }
    };

    const handleDeleteFromMenu = (asset: any) => {
        setOpenAssetMenuId(null);
        handleDeleteAsset(asset.id, asset.name, asset.s3Key, asset.private);
    };

    return (
        <DashboardLayout>
            <div className="p-4 sm:p-6">
                {/* Header */}
                <div className="mb-4 sm:mb-6">
                    <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">Media</h1>
                    <p className="text-xs sm:text-sm text-gray-600 mt-1">Manage and organize your files</p>
                </div>

                {/* Breadcrumb Navigation */}
                {(currentFolder !== null || breadcrumbPath.length > 0) && (
                    <div className="mb-3 sm:mb-4 flex items-center gap-2 text-xs sm:text-sm flex-wrap">
                        <button
                            onClick={() => handleBreadcrumbClick(null)}
                            className="text-gray-600 hover:text-gray-900 transition-colors"
                        >
                            Home
                        </button>
                        {breadcrumbPath.map((folder, index) => (
                            <div key={folder.folderId} className="flex items-center gap-2">
                                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                                {index === breadcrumbPath.length - 1 ? (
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

                {/* Storage Summary */}
                <div className="bg-white border border-gray-200 rounded-lg p-3 sm:p-4 mb-4 sm:mb-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6 w-full lg:w-auto">
                        <div>
                            <p className="text-xs text-gray-500">Total Storage Used</p>
                            <p className="text-lg font-semibold text-gray-900">
                                {allAssetsData ? bytesToGB(allAssetsData.totalStorage) : '0.00'} GB
                            </p>
                        </div>
                        {/* Show folder storage when inside a folder */}
                        {currentFolder && assetsData && (
                            <>
                                <div className="hidden sm:block h-8 w-px bg-gray-200"></div>
                                <div>
                                    <p className="text-xs text-gray-500">Folder Storage</p>
                                    <p className="text-lg font-semibold text-gray-900">
                                        {bytesToGB(assetsData.totalStorage)} GB
                                    </p>
                                </div>
                            </>
                        )}
                        <div className="hidden sm:block h-8 w-px bg-gray-200"></div>
                        <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs text-gray-600">
                            <span>
                                <span className="inline-block w-2 h-2 rounded-full bg-green-500 mr-1"></span>
                                Images: {allAssetsData ? bytesToGB(allAssetsData.totalImages) : '0.00'} GB
                            </span>
                            <span>
                                <span className="inline-block w-2 h-2 rounded-full bg-purple-500 mr-1"></span>
                                Videos: {allAssetsData ? bytesToGB(allAssetsData.totalVideos) : '0.00'} GB
                            </span>
                            <span>
                                <span className="inline-block w-2 h-2 rounded-full bg-orange-500 mr-1"></span>
                                Documents: {allAssetsData ? bytesToGB(allAssetsData.totalDocuments) : '0.00'} GB
                            </span>
                        </div>
                    </div>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                        <button
                            onClick={handleRefresh}
                            disabled={isRefreshing}
                            className="w-full sm:w-auto px-3 py-1.5 bg-white border border-gray-300 text-gray-800 rounded text-sm font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                            title="Refresh"
                        >
                            <svg className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                        </button>
                        <button
                            onClick={() => setIsCreateFolderModalOpen(true)}
                            className="w-full sm:w-auto px-3 py-1.5 bg-white border border-gray-300 text-gray-800 rounded text-sm font-medium hover:bg-gray-50 transition-colors flex items-center justify-center gap-1.5"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
                            </svg>
                            Create Folder
                        </button>
                        {uploading ? (
                            <div className="flex items-center gap-2 w-full sm:w-auto">
                                <button
                                    disabled
                                    className="flex-1 sm:flex-none px-3 py-1.5 bg-primary text-white rounded text-sm font-medium opacity-75 cursor-not-allowed flex items-center justify-center gap-1.5"
                                >
                                    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Uploading {uploadProgress}%
                                </button>
                                <button
                                    onClick={handleCancelUpload}
                                    className="p-1.5 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
                                    title="Cancel upload"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                        ) : (
                            <button
                                onClick={handleUploadClick}
                                className="w-full sm:w-auto px-3 py-1.5 bg-primary text-white rounded text-sm font-medium hover:opacity-90 transition-opacity flex items-center justify-center gap-1.5"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                </svg>
                                Upload File
                            </button>
                        )}
                        <input
                            ref={fileInputRef}
                            type="file"
                            onChange={handleFileChange}
                            className="hidden"
                            accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                        />
                    </div>
                </div>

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

                {/* Search and Actions */}
                <div className="bg-white border border-gray-200 rounded-lg mb-4 sm:mb-6">
                    <div className="px-3 sm:px-4 py-2.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                            {currentFolder !== null && (
                                <button
                                    onClick={() => {
                                        // Go back one folder level at a time
                                        if (breadcrumbPath.length > 1) {
                                            // Go to parent folder (second to last in breadcrumb)
                                            const parentFolder = breadcrumbPath[breadcrumbPath.length - 2];
                                            handleBreadcrumbClick(parentFolder.folderId);
                                        } else {
                                            // If only one level deep, go to root
                                            handleBreadcrumbClick(null);
                                        }
                                    }}
                                    className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
                                    title="Go back"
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
                            {currentFolder !== null && (
                                <>
                                    {filteredApiAssets.length > 0 && (
                                        <button
                                            onClick={handleDeleteAllAssets}
                                            className="px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 border border-red-200 rounded transition-colors flex items-center gap-1.5"
                                            title="Delete all files in this folder"
                                        >
                                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 13h6m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                            </svg>
                                            Delete All Files
                                        </button>
                                    )}
                                    <button
                                        onClick={handleDeleteCurrentFolder}
                                        className="px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 border border-red-200 rounded transition-colors flex items-center gap-1.5"
                                        title="Delete this folder"
                                    >
                                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                        </svg>
                                        Delete Folder
                                    </button>
                                </>
                            )}
                            {filteredFiles.length > 0 && (
                                <div className="flex items-center bg-gray-100 rounded p-0.5">
                                    <button
                                        onClick={() => setViewMode("list")}
                                        className={`p-1.5 rounded transition-colors ${viewMode === "list" ? "bg-white shadow-sm" : "hover:bg-gray-200"}`}
                                        title="List view"
                                    >
                                        <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                        </svg>
                                    </button>
                                    <button
                                        onClick={() => setViewMode("grid")}
                                        className={`p-1.5 rounded transition-colors ${viewMode === "grid" ? "bg-white shadow-sm" : "hover:bg-gray-200"}`}
                                        title="Grid view"
                                    >
                                        <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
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
                                <table className="w-full min-w-[600px]">
                                    <thead className="bg-gray-50 border-y border-gray-200">
                                        <tr>
                                            <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-600">Name</th>
                                            <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-600">Type</th>
                                            <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-600">Size</th>
                                            <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-600">Created</th>
                                            <th className="px-4 py-2.5 text-right text-xs font-medium text-gray-600">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td colSpan={5} className="px-4 py-12 text-center">
                                                <div className="flex flex-col items-center justify-center">
                                                    <svg className="w-12 h-12 text-gray-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
                                                    </svg>
                                                    <p className="text-xs text-gray-500 mb-3">{currentFolder !== null ? 'This folder is empty' : 'No files found'}</p>
                                                    <button
                                                        onClick={handleUploadClick}
                                                        disabled={uploading}
                                                        className="px-3 py-1.5 text-xs font-medium text-gray-900 bg-white border border-gray-900 rounded hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                    >
                                                        Upload File
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            ) : (
                                <table className="w-full min-w-[600px]">
                                    <thead className="bg-gray-50 border-y border-gray-200">
                                        <tr>
                                            <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-600">Name</th>
                                            <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-600">Type</th>
                                            <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-600">Size</th>
                                            <th className="px-4 py-2.5 text-left text-xs font-medium text-gray-600">Created</th>
                                            <th className="px-4 py-2.5 text-right text-xs font-medium text-gray-600">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {folders.length > 0 && (
                                            <tr className="bg-gray-50">
                                                <td colSpan={5} className="px-4 py-2">
                                                    <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Folders</span>
                                                </td>
                                            </tr>
                                        )}
                                        {foldersLoading && (
                                            <tr>
                                                <td colSpan={5} className="px-4 py-8 text-center text-sm text-gray-500">
                                                    Loading folders...
                                                </td>
                                            </tr>
                                        )}
                                        {folders.map((file) => (
                                            <tr
                                                key={file.id}
                                                onClick={() => String(editingFolderId) !== String(file.id) && handleFolderClick(file.id ?? '')}
                                                className="hover:bg-gray-50 transition-colors cursor-pointer"
                                            >
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-2">
                                                        <FileIcon type={file.type} />
                                                        {String(editingFolderId) === String(file.id) ? (
                                                            <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                                                                <input
                                                                    type="text"
                                                                    value={editingFolderName}
                                                                    onChange={(e) => setEditingFolderName(e.target.value)}
                                                                    className="text-sm text-gray-900 border border-blue-500 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                                    autoFocus
                                                                    onKeyDown={(e) => {
                                                                        if (e.key === 'Enter') handleSaveFolderName();
                                                                        if (e.key === 'Escape') handleCancelEdit();
                                                                    }}
                                                                />
                                                                <button
                                                                    onClick={handleSaveFolderName}
                                                                    className="p-1 text-green-600 hover:bg-green-50 rounded transition-colors"
                                                                    title="Save"
                                                                >
                                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                                    </svg>
                                                                </button>
                                                                <button
                                                                    onClick={handleCancelEdit}
                                                                    className="p-1 text-gray-600 hover:bg-gray-100 rounded transition-colors"
                                                                    title="Cancel"
                                                                >
                                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                                    </svg>
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <span className="text-sm text-gray-900">
                                                                {file.name}
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-sm text-gray-600">{file.type}</td>
                                                <td className="px-4 py-3 text-sm text-gray-600"></td>
                                                <td className="px-4 py-3 text-sm text-gray-600">{file.created}</td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleEditFolder(file.id ?? '', file.name || '');
                                                            }}
                                                            className="px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 rounded transition-colors"
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleOpenShareModal(file.id ?? '', file.name || 'Unnamed Folder');
                                                            }}
                                                            className="px-2 py-1 text-xs text-gray-600 hover:bg-gray-100 rounded transition-colors flex items-center gap-1"
                                                            title="Share folder"
                                                        >
                                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                                                            </svg>
                                                            Share
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                        {assets.length > 0 && (
                                            <tr className="bg-gray-50">
                                                <td colSpan={5} className="px-4 py-2">
                                                    <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Files</span>
                                                </td>
                                            </tr>
                                        )}
                                        {assets.map((file) => (
                                            <tr
                                                key={file.id}
                                                onClick={() => handleAssetClick(file)}
                                                className="hover:bg-gray-50 transition-colors cursor-pointer relative"
                                                onMouseEnter={(e) => {
                                                    if (file.type === 'Image') {
                                                        const rect = e.currentTarget.getBoundingClientRect();
                                                        const position = { x: rect.left + 20, y: rect.top };
                                                        // Clear any existing timeout
                                                        if (hoverTimeoutRef.current) {
                                                            clearTimeout(hoverTimeoutRef.current);
                                                        }
                                                        // Set a delay before showing the preview
                                                        hoverTimeoutRef.current = setTimeout(() => {
                                                            setHoverPosition(position);
                                                            setHoverPreviewAsset(file);
                                                        }, 500);
                                                    }
                                                }}
                                                onMouseLeave={() => {
                                                    // Clear the timeout if user leaves before delay completes
                                                    if (hoverTimeoutRef.current) {
                                                        clearTimeout(hoverTimeoutRef.current);
                                                        hoverTimeoutRef.current = null;
                                                    }
                                                    setHoverPreviewAsset(null);
                                                }}
                                            >
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-2">
                                                        {deletingAssetId === file.id && (
                                                            <svg className="animate-spin w-4 h-4 text-red-600" fill="none" viewBox="0 0 24 24">
                                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                            </svg>
                                                        )}
                                                        <FileIcon type={file.type} />
                                                        <span className="text-sm text-gray-900 truncate">
                                                            {file.name}
                                                        </span>
                                                        {(file as any).private && (
                                                            <svg className="w-3.5 h-3.5 text-gray-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20" aria-label="Private">
                                                                <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                                                            </svg>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-sm text-gray-600">{file.type}</td>
                                                <td className="px-4 py-3 text-sm text-gray-600">{file.size}</td>
                                                <td className="px-4 py-3 text-sm text-gray-600">{file.created}</td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleOpenLinkGeneration(file);
                                                            }}
                                                            className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded transition-colors"
                                                            title="Generate Link"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                                                            </svg>
                                                        </button>
                                                        <button
                                                            onClick={async (e) => {
                                                                e.stopPropagation();
                                                                if (file.type === 'Folder') return;
                                                                try {
                                                                    const previewUrl = getAssetPreviewUrl(file);
                                                                    const urlToCopy = previewUrl || (file as any).s3Url;
                                                                    await navigator.clipboard.writeText(urlToCopy);
                                                                    setCopiedAssetId(file.id!);
                                                                    setTimeout(() => setCopiedAssetId(null), 2000);
                                                                    // Check if asset is private and show warning after copy
                                                                    if ((file as any).private) {
                                                                        setPrivateAssetForWarning(file);
                                                                        setShowPrivateAssetWarning(true);
                                                                    }
                                                                } catch (error) {
                                                                    console.error('Copy error:', error);
                                                                }
                                                            }}
                                                            className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded transition-colors focus:outline-none"
                                                            title="Copy URL"
                                                        >
                                                            {copiedAssetId === file.id ? (
                                                                <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                                </svg>
                                                            ) : (
                                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                                                </svg>
                                                            )}
                                                        </button>
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                if (file.type === 'Folder') return;
                                                                handleDeleteAsset(file.id!, file.name, (file as any).s3Key, (file as any).private);
                                                            }}
                                                            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                                                            title="Delete"
                                                        >
                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                            </svg>
                                                        </button>
                                                    </div>
                                                </td>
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
                                    <svg className="w-12 h-12 text-gray-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
                                    </svg>
                                    <p className="text-xs text-gray-500 mb-3">{currentFolder !== null ? 'This folder is empty' : 'No files found'}</p>
                                    <button
                                        onClick={handleUploadClick}
                                        disabled={uploading}
                                        className="px-3 py-1.5 text-xs font-medium text-gray-900 bg-white border border-gray-900 rounded hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        Upload File
                                    </button>
                                </div>
                            ) : (
                                <>
                                    {folders.length > 0 && (
                                        <>
                                            <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-3">Folders</h3>
                                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8 gap-3 sm:gap-4 mb-6">
                                                {folders.map((file) => (
                                                    <div
                                                        key={file.id}
                                                        onClick={() => String(editingFolderId) !== String(file.id) && handleFolderClick(file.id ?? '')}
                                                        className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md hover:border-gray-300 transition-all group relative cursor-pointer"
                                                    >
                                                        <div className="flex flex-col items-center">
                                                            <div className="mb-3">
                                                                <FileIcon type={file.type} size="medium" />
                                                            </div>
                                                            {String(editingFolderId) === String(file.id) ? (
                                                                <div className="flex flex-col items-center gap-2 w-full mb-1">
                                                                    <input
                                                                        type="text"
                                                                        value={editingFolderName}
                                                                        onChange={(e) => setEditingFolderName(e.target.value)}
                                                                        className="text-sm text-gray-900 text-center border border-blue-500 rounded px-2 py-1 w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                                        autoFocus
                                                                        onClick={(e) => e.stopPropagation()}
                                                                        onKeyDown={(e) => {
                                                                            if (e.key === 'Enter') handleSaveFolderName();
                                                                            if (e.key === 'Escape') handleCancelEdit();
                                                                        }}
                                                                    />
                                                                    <div className="flex items-center gap-1">
                                                                        <button
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                handleSaveFolderName();
                                                                            }}
                                                                            className="p-1 text-green-600 hover:bg-green-50 rounded transition-colors"
                                                                            title="Save"
                                                                        >
                                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                                            </svg>
                                                                        </button>
                                                                        <button
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                handleCancelEdit();
                                                                            }}
                                                                            className="p-1 text-gray-600 hover:bg-gray-100 rounded transition-colors"
                                                                            title="Cancel"
                                                                        >
                                                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                                                            </svg>
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            ) : (
                                                                <p className="text-sm font-medium text-gray-900 text-center truncate w-full mb-1">
                                                                    {file.name || 'Unnamed'}
                                                                </p>
                                                            )}
                                                            <div className="flex items-center gap-1 mt-2">
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleEditFolder(file.id ?? '', file.name || '');
                                                                    }}
                                                                    className="px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 rounded transition-colors"
                                                                    title="Edit"
                                                                >
                                                                    Edit
                                                                </button>
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleOpenShareModal(file.id ?? '', file.name || 'Unnamed Folder');
                                                                    }}
                                                                    className="p-1.5 text-gray-600 hover:bg-gray-100 rounded transition-colors"
                                                                    title="Share folder"
                                                                >
                                                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                                                                    </svg>
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </>
                                    )}
                                    {assets.length > 0 && (
                                        <>
                                            <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-3">Files</h3>
                                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8 gap-3 sm:gap-4">
                                                {assets.map((file) => (
                                                    <div
                                                        key={file.id}
                                                        onClick={() => handleAssetClick(file)}
                                                        className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md hover:border-gray-300 transition-all group relative cursor-pointer"
                                                    >
                                                        {(file as any).private && (
                                                            <div className="absolute top-2 left-2 bg-gray-100 rounded-full p-1.5" title="Private">
                                                                <svg className="w-3 h-3 text-gray-600" fill="currentColor" viewBox="0 0 20 20" aria-label="Private">
                                                                    <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                                                                </svg>
                                                            </div>
                                                        )}
                                                        <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleOpenLinkGeneration(file);
                                                                }}
                                                                className="bg-white/90 hover:bg-white text-gray-600 hover:text-gray-700 p-1.5 rounded-lg shadow-sm transition-all"
                                                                title="Generate Link"
                                                            >
                                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                                                                </svg>
                                                            </button>
                                                            <button
                                                                onClick={async (e) => {
                                                                    e.stopPropagation();
                                                                    if (file.type === 'Folder') return;
                                                                    try {
                                                                        const previewUrl = getAssetPreviewUrl(file);
                                                                        const urlToCopy = previewUrl || (file as any).s3Url;
                                                                        await navigator.clipboard.writeText(urlToCopy);
                                                                        setCopiedAssetId(file.id!);
                                                                        setTimeout(() => setCopiedAssetId(null), 2000);
                                                                        // Check if asset is private and show warning after copy
                                                                        if ((file as any).private) {
                                                                            setPrivateAssetForWarning(file);
                                                                            setShowPrivateAssetWarning(true);
                                                                        }
                                                                    } catch (error) {
                                                                        console.error('Copy error:', error);
                                                                    }
                                                                }}
                                                                className="bg-white/90 hover:bg-white text-gray-600 hover:text-gray-700 p-1.5 rounded-lg shadow-sm transition-all focus:outline-none"
                                                                title="Copy URL"
                                                            >
                                                                {copiedAssetId === file.id ? (
                                                                    <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                                    </svg>
                                                                ) : (
                                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                                                    </svg>
                                                                )}
                                                            </button>
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    if (file.type === 'Folder') return;
                                                                    handleDeleteAsset(file.id!, file.name, (file as any).s3Key, (file as any).private);
                                                                }}
                                                                className="bg-white/90 hover:bg-white text-gray-600 hover:text-red-600 p-1.5 rounded-lg shadow-sm transition-all"
                                                                title="Delete"
                                                            >
                                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                </svg>
                                                            </button>
                                                        </div>
                                                        <div className="flex flex-col items-center">
                                                            <div className="mb-3 relative">
                                                                {deletingAssetId === file.id && (
                                                                    <div className="absolute -left-6 top-1/2 -translate-y-1/2">
                                                                        <svg className="animate-spin w-5 h-5 text-red-600" fill="none" viewBox="0 0 24 24">
                                                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                                        </svg>
                                                                    </div>
                                                                )}
                                                                <FileIcon type={file.type} size="medium" />
                                                            </div>
                                                            <p className="text-sm font-medium text-gray-900 text-center truncate w-full mb-1">
                                                                {file.name}
                                                            </p>
                                                            <p className="text-xs text-gray-500 mb-3">{file.size}</p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </>
                                    )}
                                </>
                            )}
                        </div>
                    )}

                    {/* Pagination */}
                    {assetsData && assetsData.totalPages > 1 && (
                        <div className="my-4 flex items-center justify-center gap-2">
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
                                {currentPage < assetsData.totalPages && (
                                    <button
                                        onClick={() => handlePageChange(currentPage + 1)}
                                        className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                                    >
                                        {currentPage + 1}
                                    </button>
                                )}

                                {/* Last page */}
                                {currentPage < assetsData.totalPages - 1 && (
                                    <>
                                        {currentPage < assetsData.totalPages - 2 && <span className="px-2 text-gray-500">...</span>}
                                        <button
                                            onClick={() => handlePageChange(assetsData.totalPages)}
                                            className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                                        >
                                            {assetsData.totalPages}
                                        </button>
                                    </>
                                )}
                            </div>

                            <button
                                onClick={() => handlePageChange(Math.min(assetsData.totalPages, currentPage + 1))}
                                disabled={currentPage === assetsData.totalPages}
                                className="px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
                            >
                                Next
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                            </button>

                            <span className="ml-4 text-sm text-gray-600">
                                Page {currentPage} of {assetsData.totalPages} ({assetsData.totalItems} items)
                            </span>
                        </div>
                    )}
                </div>
            </div>

            {/* Delete Confirmation Modal */}
            {isDeleteModalOpen && deleteTarget && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-sm">
                        {deleteTarget.type === 'folder' && deleteTarget.hasContents ? (
                            <>
                                <div className="px-5 py-4 border-b border-gray-200">
                                    <h3 className="text-base font-semibold text-gray-900">Cannot Delete Folder</h3>
                                </div>
                                <div className="px-5 py-6">
                                    <div className="flex items-center gap-3 mb-3">
                                        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
                                            <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                            </svg>
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-gray-900">"{deleteTarget.name}" is not empty</p>
                                        </div>
                                    </div>
                                    <p className="text-xs text-gray-500 mb-3">
                                        This folder contains files or subfolders. To delete this folder:
                                    </p>
                                    <ol className="text-xs text-gray-600 space-y-1 list-decimal list-inside">
                                        <li>Navigate inside the folder</li>
                                        <li>Delete all files and subfolders inside it</li>
                                        <li>Use the "Delete Folder" button to delete the empty folder</li>
                                    </ol>
                                </div>
                                <div className="px-5 py-3 bg-gray-50 rounded-b-lg flex items-center justify-end">
                                    <button
                                        onClick={() => {
                                            setIsDeleteModalOpen(false);
                                            setDeleteTarget(null);
                                        }}
                                        className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                                    >
                                        Close
                                    </button>
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="px-5 py-4 border-b border-gray-200">
                                    <h3 className="text-base font-semibold text-gray-900">Are you sure want to delete</h3>
                                </div>
                                <div className="px-5 py-6">
                                    <p className="text-sm text-gray-700 mb-2">
                                        "{deleteTarget.name}"
                                    </p>
                                    <p className="text-xs text-gray-500">
                                        This action cannot be undone. The {deleteTarget.type === 'folder' ? 'folder' : 'file'} will be permanently deleted.
                                    </p>
                                </div>
                                <div className="px-5 py-3 bg-gray-50 rounded-b-lg flex items-center justify-end gap-2">
                                    <button
                                        onClick={() => {
                                            setIsDeleteModalOpen(false);
                                            setDeleteTarget(null);
                                        }}
                                        className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={confirmDelete}
                                        disabled={deleteFolderMutation.isPending}
                                        className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {deleteFolderMutation.isPending ? 'Deleting...' : 'Delete'}
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* Delete All Assets Confirmation Modal */}
            {isDeleteAllAssetsModalOpen && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-sm">
                        <div className="px-5 py-4 border-b border-gray-200">
                            <h3 className="text-base font-semibold text-gray-900">Delete All Files</h3>
                        </div>
                        <div className="px-5 py-6">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="flex-shrink-0 w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center">
                                    <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                    </svg>
                                </div>
                                <div>
                                    {isDeletingAllAssets ? (
                                        <p className="text-sm font-medium text-gray-900">
                                            Deleting {deleteAllProgress.deleted} of {deleteAllProgress.total} files...
                                        </p>
                                    ) : (
                                        <p className="text-sm font-medium text-gray-900">
                                            {deleteAllProgress.total} file{deleteAllProgress.total !== 1 ? 's' : ''} will be deleted
                                        </p>
                                    )}
                                </div>
                            </div>
                            {isDeletingAllAssets && deleteAllProgress.total > 0 && (
                                <div className="mb-3">
                                    <div className="w-full bg-gray-200 rounded-full h-2">
                                        <div
                                            className="bg-orange-500 h-2 rounded-full transition-all duration-300"
                                            style={{ width: `${(deleteAllProgress.deleted / deleteAllProgress.total) * 100}%` }}
                                        ></div>
                                    </div>
                                    <p className="text-xs text-gray-500 mt-1 text-center">
                                        {Math.round((deleteAllProgress.deleted / deleteAllProgress.total) * 100)}% complete
                                    </p>
                                </div>
                            )}
                            <p className="text-xs text-gray-500">
                                This will permanently delete all files in this folder. Subfolders will not be affected. This action cannot be undone.
                            </p>
                        </div>
                        <div className="px-5 py-3 bg-gray-50 rounded-b-lg flex items-center justify-end gap-2">
                            <button
                                onClick={() => {
                                    setIsDeleteAllAssetsModalOpen(false);
                                    setDeleteAllProgress({ deleted: 0, total: 0 });
                                }}
                                disabled={isDeletingAllAssets}
                                className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmDeleteAllAssets}
                                disabled={isDeletingAllAssets}
                                className="px-3 py-1.5 text-xs font-medium text-white bg-orange-600 rounded hover:bg-orange-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isDeletingAllAssets ? 'Deleting...' : 'Delete All Files'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Create Folder Modal */}
            {isCreateFolderModalOpen && (
                <div className="fixed inset-0 bg-black/40 bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
                        <div className="px-5 py-4 border-b border-gray-200">
                            <h3 className="text-base font-semibold text-gray-900">Create New Folder</h3>
                            {currentFolder && breadcrumbPath.length > 0 && (
                                <p className="text-xs text-gray-500 mt-1">
                                    Creating in: <span className="font-medium text-gray-700">{breadcrumbPath[breadcrumbPath.length - 1]?.folderName}</span>
                                </p>
                            )}
                        </div>
                        <div className="px-5 py-4">
                            <label className="block text-xs font-medium text-gray-700 mb-2">
                                Folder Name
                            </label>
                            <input
                                type="text"
                                value={newFolderName}
                                onChange={(e) => setNewFolderName(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleCreateFolder();
                                    if (e.key === 'Escape') {
                                        setIsCreateFolderModalOpen(false);
                                        setNewFolderName("");
                                    }
                                }}
                                placeholder="Enter folder name"
                                className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                                autoFocus
                            />
                        </div>
                        <div className="px-5 py-3 bg-gray-50 rounded-b-lg flex items-center justify-end gap-2">
                            <button
                                onClick={() => {
                                    setIsCreateFolderModalOpen(false);
                                    setNewFolderName("");
                                }}
                                className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleCreateFolder}
                                disabled={!newFolderName.trim() || createFolderMutation.isPending}
                                className="px-3 py-1.5 text-xs font-medium text-white bg-primary rounded hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
                            >
                                {createFolderMutation.isPending ? (
                                    <>
                                        <svg className="animate-spin w-3 h-3" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Creating...
                                    </>
                                ) : (
                                    <>
                                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                        </svg>
                                        Create
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Share Folder Modal */}
            {isShareModalOpen && shareFolder && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-lg overflow-hidden">
                        {/* Header */}
                        <div className="px-5 py-4 border-b border-gray-200">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
                                        <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h3 className="text-sm font-semibold text-gray-900">Share Folder</h3>
                                        <p className="text-xs text-gray-500 truncate max-w-[200px]">{shareFolder.name}</p>
                                    </div>
                                </div>
                                <button
                                    onClick={handleCloseShareModal}
                                    className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded transition-colors"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            </div>
                        </div>

                        {/* Tabs */}
                        <div className="px-5 pt-3 border-b border-gray-200">
                            <div className="flex gap-4">
                                <button
                                    onClick={() => setShareModalTab('manage')}
                                    className={`pb-2.5 text-xs font-medium border-b-2 transition-colors ${shareModalTab === 'manage'
                                        ? 'border-primary text-primary'
                                        : 'border-transparent text-gray-500 hover:text-gray-700'
                                        }`}
                                >
                                    Manage Links ({shareLinks.length})
                                </button>
                                <button
                                    onClick={() => setShareModalTab('create')}
                                    className={`pb-2.5 text-xs font-medium border-b-2 transition-colors ${shareModalTab === 'create'
                                        ? 'border-primary text-primary'
                                        : 'border-transparent text-gray-500 hover:text-gray-700'
                                        }`}
                                >
                                    + Create New Link
                                </button>
                            </div>
                        </div>

                        {/* Content */}
                        <div className="px-5 py-4">
                            {shareModalTab === 'manage' ? (
                                /* Manage Links Tab */
                                <div className="space-y-3" style={{ maxHeight: '280px', overflowY: 'auto' }}>
                                    {shareLinks.length === 0 ? (
                                        <div className="text-center py-8">
                                            <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                                                <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                                                </svg>
                                            </div>
                                            <p className="text-sm text-gray-600 mb-1">No share links yet</p>
                                            <p className="text-xs text-gray-400 mb-4">Create a link to share this folder</p>
                                            <button
                                                onClick={() => setShareModalTab('create')}
                                                className="px-3 py-1.5 text-xs font-medium text-white bg-primary rounded hover:opacity-90 transition-opacity"
                                            >
                                                Create First Link
                                            </button>
                                        </div>
                                    ) : (
                                        shareLinks.map((link) => (
                                            <div key={link.id} className="bg-gray-50 rounded-lg p-3 border border-gray-100">
                                                {/* Link URL Row */}
                                                <div className="flex items-center gap-2 mb-2">
                                                    <input
                                                        type="text"
                                                        value={link.url}
                                                        readOnly
                                                        className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-gray-200 rounded text-gray-600 truncate focus:outline-none"
                                                    />
                                                    <button
                                                        onClick={() => handleCopyShareLink(link.url, link.id)}
                                                        className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors flex items-center gap-1 ${shareLinkCopied === link.id
                                                            ? 'bg-green-50 text-green-600 border border-green-200'
                                                            : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-100'
                                                            }`}
                                                    >
                                                        {shareLinkCopied === link.id ? (
                                                            <>
                                                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                                </svg>
                                                                Copied
                                                            </>
                                                        ) : (
                                                            <>
                                                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                                                </svg>
                                                                Copy
                                                            </>
                                                        )}
                                                    </button>
                                                    <button
                                                        onClick={() => handleDeleteShareLink(link.id)}
                                                        disabled={isDeletingShareLink === link.id}
                                                        className="p-1.5 text-red-500 hover:bg-red-50 rounded transition-colors disabled:opacity-50"
                                                        title="Delete link"
                                                    >
                                                        {isDeletingShareLink === link.id ? (
                                                            <svg className="animate-spin w-3.5 h-3.5" fill="none" viewBox="0 0 24 24">
                                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                            </svg>
                                                        ) : (
                                                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                            </svg>
                                                        )}
                                                    </button>
                                                </div>
                                                {/* Link Info Row */}
                                                <div className="flex items-center gap-3 text-xs text-gray-500">
                                                    {link.password && (
                                                        <span className="flex items-center gap-1">
                                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                                            </svg>
                                                            Password
                                                        </span>
                                                    )}
                                                    <span className="flex items-center gap-1">
                                                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                        </svg>
                                                        {formatShareLinkExpiry(link.expiryDate)}
                                                    </span>
                                                    {link.allowDownload && (
                                                        <span className="flex items-center gap-1">
                                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                                            </svg>
                                                            Downloads
                                                        </span>
                                                    )}
                                                    <span className="flex items-center gap-1">
                                                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                                                        </svg>
                                                        {link.includeSubfolders ? 'All folders' : 'Root only'}
                                                    </span>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            ) : (
                                /* Create New Link Tab */
                                <div className="space-y-4">
                                    {/* Password Protection */}
                                    <div className="space-y-2">
                                        <label className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                                </svg>
                                                <span className="text-xs font-medium text-gray-700">Password protection</span>
                                            </div>
                                            <button
                                                onClick={() => setSharePasswordEnabled(!sharePasswordEnabled)}
                                                className={`relative w-9 h-5 rounded-full transition-colors ${sharePasswordEnabled ? 'bg-primary' : 'bg-gray-200'}`}
                                            >
                                                <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${sharePasswordEnabled ? 'translate-x-4' : ''}`} />
                                            </button>
                                        </label>
                                        {sharePasswordEnabled && (
                                            <input
                                                type="password"
                                                placeholder="Enter password"
                                                value={sharePassword}
                                                onChange={(e) => setSharePassword(e.target.value)}
                                                className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                                            />
                                        )}
                                    </div>

                                    {/* Expiry Time */}
                                    <div className="space-y-2">
                                        <label className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                                <span className="text-xs font-medium text-gray-700">Link expiration</span>
                                            </div>
                                            <button
                                                onClick={() => setShareExpiryEnabled(!shareExpiryEnabled)}
                                                className={`relative w-9 h-5 rounded-full transition-colors ${shareExpiryEnabled ? 'bg-primary' : 'bg-gray-200'}`}
                                            >
                                                <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${shareExpiryEnabled ? 'translate-x-4' : ''}`} />
                                            </button>
                                        </label>
                                        {shareExpiryEnabled && (
                                            <select
                                                value={shareExpiryDays}
                                                onChange={(e) => setShareExpiryDays(Number(e.target.value))}
                                                className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-white"
                                            >
                                                <option value={1}>1 day</option>
                                                <option value={3}>3 days</option>
                                                <option value={7}>7 days</option>
                                                <option value={14}>14 days</option>
                                                <option value={30}>30 days</option>
                                                <option value={90}>90 days</option>
                                            </select>
                                        )}
                                    </div>

                                    {/* Allow Downloads */}
                                    <div className="space-y-2">
                                        <label className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                                </svg>
                                                <span className="text-xs font-medium text-gray-700">Allow downloads</span>
                                            </div>
                                            <button
                                                onClick={() => setShareAllowDownload(!shareAllowDownload)}
                                                className={`relative w-9 h-5 rounded-full transition-colors ${shareAllowDownload ? 'bg-primary' : 'bg-gray-200'}`}
                                            >
                                                <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${shareAllowDownload ? 'translate-x-4' : ''}`} />
                                            </button>
                                        </label>
                                    </div>

                                    {/* Include Subfolders */}
                                    <div className="space-y-2">
                                        <label className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                                                </svg>
                                                <div>
                                                    <span className="text-xs font-medium text-gray-700">Access to folders inside</span>
                                                    <p className="text-[10px] text-gray-400 leading-tight">
                                                        {shareIncludeSubfolders
                                                            ? 'Full access to all nested folders'
                                                            : 'Only root assets in this folder'}
                                                    </p>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => setShareIncludeSubfolders(!shareIncludeSubfolders)}
                                                className={`relative w-9 h-5 rounded-full transition-colors ${shareIncludeSubfolders ? 'bg-primary' : 'bg-gray-200'}`}
                                            >
                                                <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${shareIncludeSubfolders ? 'translate-x-4' : ''}`} />
                                            </button>
                                        </label>
                                    </div>

                                    {/* Create Button */}
                                    <button
                                        onClick={handleGenerateShareLink}
                                        disabled={isGeneratingShareLink || (sharePasswordEnabled && !sharePassword)}
                                        className="w-full px-4 py-2.5 text-xs font-medium text-white bg-primary rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                    >
                                        {isGeneratingShareLink ? (
                                            <>
                                                <svg className="animate-spin w-3.5 h-3.5" fill="none" viewBox="0 0 24 24">
                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                </svg>
                                                Creating...
                                            </>
                                        ) : (
                                            <>
                                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                                                </svg>
                                                Create Share Link
                                            </>
                                        )}
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="px-5 py-3 bg-gray-50 flex items-center justify-between">
                            <p className="text-xs text-gray-500">
                                {shareLinks.length} active {shareLinks.length === 1 ? 'link' : 'links'}
                            </p>
                            <button
                                onClick={handleCloseShareModal}
                                className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                            >
                                Done
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Hover Preview Popup for Images */}
            {hoverPreviewAsset && hoverPreviewAsset.type === 'Image' && (
                <div
                    className="fixed z-50 bg-white rounded-lg shadow-xl border border-gray-200 p-2 pointer-events-none"
                    style={{
                        left: Math.max(10, Math.min(hoverPosition.x, window.innerWidth - 280)),
                        top: Math.max(10, hoverPosition.y - 270),
                        width: '260px',
                    }}
                >
                    <div className="flex items-center justify-between mb-2 px-1">
                        <span className="text-xs font-medium text-gray-900 truncate flex-1 mr-2">
                            {hoverPreviewAsset.name}
                        </span>
                        <svg className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                        </svg>
                    </div>
                    <div className="relative bg-gray-100 rounded overflow-hidden" style={{ minHeight: '150px' }}>
                        <img
                            src={getAssetPreviewUrl(hoverPreviewAsset) || hoverPreviewAsset.s3Url}
                            alt={hoverPreviewAsset.name}
                            className="w-full h-auto max-h-[200px] object-contain rounded"
                            loading="eager"
                        />
                    </div>
                </div>
            )}

            {/* Link Generation Modal */}
            {isLinkGenerationModalOpen && linkGenerationModal && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
                        {/* Header */}
                        <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center">
                                    <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                                    </svg>
                                </div>
                                <div>
                                    <h3 className="text-sm font-semibold text-gray-900">Generate Link</h3>
                                    <p className="text-xs text-gray-500 truncate max-w-[200px]">{linkGenerationModal.name}</p>
                                </div>
                            </div>
                            <button
                                onClick={handleCloseLinkGeneration}
                                className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded transition-colors"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {/* Content */}
                        <div className="px-4 py-3 max-h-96 overflow-y-auto">
                            {/* Expiry Options */}
                            <div className="mb-3">
                                <label className="block text-xs font-medium text-gray-700 mb-2">Link Expiry</label>
                                <div className="grid grid-cols-2 gap-2">
                                    <button
                                        onClick={() => setLinkExpiryOption('1hour')}
                                        className={`px-2.5 py-1.5 text-xs rounded border transition-colors ${linkExpiryOption === '1hour'
                                            ? 'border-primary bg-primary/10 text-primary font-medium'
                                            : 'border-gray-200 text-gray-700 hover:border-gray-300'
                                            }`}
                                    >
                                        1 Hour
                                    </button>
                                    <button
                                        onClick={() => setLinkExpiryOption('24hours')}
                                        className={`px-2.5 py-1.5 text-xs rounded border transition-colors ${linkExpiryOption === '24hours'
                                            ? 'border-primary bg-primary/10 text-primary font-medium'
                                            : 'border-gray-200 text-gray-700 hover:border-gray-300'
                                            }`}
                                    >
                                        24 Hours
                                    </button>
                                    <button
                                        onClick={() => setLinkExpiryOption('7days')}
                                        className={`px-2.5 py-1.5 text-xs rounded border transition-colors ${linkExpiryOption === '7days'
                                            ? 'border-primary bg-primary/10 text-primary font-medium'
                                            : 'border-gray-200 text-gray-700 hover:border-gray-300'
                                            }`}
                                    >
                                        7 Days
                                    </button>
                                    <button
                                        onClick={() => setLinkExpiryOption('forever')}
                                        className={`px-2.5 py-1.5 text-xs rounded border transition-colors ${linkExpiryOption === 'forever'
                                            ? 'border-primary bg-primary/10 text-primary font-medium'
                                            : 'border-gray-200 text-gray-700 hover:border-gray-300'
                                            }`}
                                    >
                                        Never Expires
                                    </button>
                                </div>
                            </div>

                            {/* Generate Button */}
                            <button
                                onClick={handleGenerateAssetLink}
                                disabled={isGeneratingLink}
                                className="w-full px-3 py-2 text-xs font-medium text-white bg-primary rounded hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 mb-3"
                            >
                                {isGeneratingLink ? (
                                    <>
                                        <svg className="animate-spin w-3.5 h-3.5" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Generating...
                                    </>
                                ) : (
                                    'Generate Link'
                                )}
                            </button>

                            {/* Generated Links */}
                            {generatedLinks.length > 0 && (
                                <div className="space-y-2">
                                    <label className="block text-xs font-medium text-gray-700 mb-1.5">Generated Links ({generatedLinks.length})</label>
                                    {generatedLinks.map((link, index) => {
                                        const expirationInfo = link.generatedTime && link.expireIn
                                            ? calculateUrlExpiration(link.generatedTime, link.expireIn)
                                            : null;

                                        return (
                                            <div key={index} className={`rounded-lg p-2.5 border ${expirationInfo?.expired
                                                ? 'bg-red-50 border-red-200'
                                                : 'bg-gray-50 border-gray-200'
                                                }`}>
                                                <div className="flex items-center justify-between mb-1.5">
                                                    <div className="flex items-center gap-2">
                                                        <span className={`text-xs ${expirationInfo?.expired ? 'text-red-600' : 'text-gray-600'
                                                            }`}>
                                                            <svg className="w-3 h-3 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                            </svg>
                                                            {link.expiry}
                                                        </span>
                                                        {expirationInfo && (
                                                            <span className={`text-xs px-1.5 py-0.5 rounded ${expirationInfo.expired
                                                                ? 'bg-red-100 text-red-700'
                                                                : 'bg-green-100 text-green-700'
                                                                }`}>
                                                                {expirationInfo.timeLeft}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="flex items-center gap-1">
                                                        <button
                                                            onClick={() => handleCopyGeneratedLink(link.url, index)}
                                                            disabled={expirationInfo?.expired}
                                                            className={`px-2 py-0.5 text-xs font-medium rounded transition-colors ${expirationInfo?.expired
                                                                ? 'text-gray-400 cursor-not-allowed'
                                                                : 'text-primary hover:bg-primary/10'
                                                                }`}
                                                        >
                                                            {copiedLinkIndex === index ? 'Copied!' : 'Copy'}
                                                        </button>
                                                        <button
                                                            onClick={() => handleDeleteGeneratedUrl(index)}
                                                            disabled={deletingLinkIndex === index}
                                                            className="px-1.5 py-0.5 text-xs text-red-600 hover:bg-red-50 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                            title="Delete"
                                                        >
                                                            {deletingLinkIndex === index ? (
                                                                <svg className="animate-spin w-3 h-3" fill="none" viewBox="0 0 24 24">
                                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                                </svg>
                                                            ) : (
                                                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                </svg>
                                                            )}
                                                        </button>
                                                    </div>
                                                </div>
                                                <div className="space-y-1.5">
                                                    <div>
                                                        <div className="flex items-center justify-between mb-0.5">
                                                            <label className="text-xs font-medium text-gray-600">Signed URL</label>
                                                            <button
                                                                onClick={() => handleCopyGeneratedLink(link.url, index)}
                                                                disabled={expirationInfo?.expired}
                                                                className={`px-1.5 py-0.5 text-xs font-medium rounded transition-colors ${expirationInfo?.expired
                                                                    ? 'text-gray-400 cursor-not-allowed'
                                                                    : 'text-primary hover:bg-primary/10'
                                                                    }`}
                                                            >
                                                                {copiedLinkIndex === index ? 'Copied!' : 'Copy'}
                                                            </button>
                                                        </div>
                                                        <input
                                                            type="text"
                                                            value={link.url}
                                                            readOnly
                                                            className={`w-full px-2 py-1 text-xs bg-white border rounded font-mono ${expirationInfo?.expired
                                                                ? 'border-red-200 text-gray-400'
                                                                : 'border-gray-200 text-gray-700'
                                                                }`}
                                                            onClick={(e) => (e.target as HTMLInputElement).select()}
                                                        />
                                                    </div>
                                                    <div>
                                                        <div className="flex items-center justify-between mb-0.5">
                                                            <label className="text-xs font-medium text-gray-600">S3 URL</label>
                                                            <button
                                                                onClick={() => {
                                                                    navigator.clipboard.writeText(linkGenerationModal.s3Url);
                                                                    const originalIndex = copiedS3UrlIndex;
                                                                    setCopiedS3UrlIndex(index);
                                                                    setTimeout(() => {
                                                                        setCopiedS3UrlIndex(originalIndex === index ? null : originalIndex);
                                                                    }, 2000);
                                                                }}
                                                                className="px-1.5 py-0.5 text-xs font-medium text-primary hover:bg-primary/10 rounded transition-colors"
                                                            >
                                                                {copiedS3UrlIndex === index ? 'Copied!' : 'Copy'}
                                                            </button>
                                                        </div>
                                                        <input
                                                            type="text"
                                                            value={linkGenerationModal.s3Url}
                                                            readOnly
                                                            className="w-full px-2 py-1 text-xs bg-white border border-gray-200 text-gray-700 rounded font-mono"
                                                            onClick={(e) => (e.target as HTMLInputElement).select()}
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="px-4 py-3 bg-gray-50 flex items-center justify-between border-t border-gray-200">
                            <span className="text-xs text-gray-500">{generatedLinks.length} link{generatedLinks.length !== 1 ? 's' : ''} generated</span>
                            <button
                                onClick={handleCloseLinkGeneration}
                                className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                            >
                                Done
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Asset Preview Modal */}
            <AssetPreviewModal
                isOpen={isPreviewModalOpen}
                onClose={handleClosePreview}
                asset={previewAsset}
                allAssets={previewAllAssets.length > 0 ? previewAllAssets : filteredApiAssets.filter(asset => asset.id !== undefined) as any[]}
                onNavigate={handleNavigateAsset}
                onDownload={handleDownloadAsset}
                onCopySignedUrl={handleCopySignedUrl}
                onCopyAssetId={handleCopyAssetId}
                onDelete={handleDeleteAssetFromPreview}
                pagination={assetsData ? {
                    currentPage: currentPage,
                    totalPages: assetsData.totalPages,
                    totalItems: assetsData.totalItems,
                    itemsPerPage: itemsPerPage,
                    hasMore: assetsData.hasMore
                } : undefined}
                onLoadPage={handleLoadPreviewPage}
                loadedPages={previewLoadedPages}
            />

            {/* Private Asset Copy Warning Modal */}
            {showPrivateAssetWarning && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
                        {/* Header */}
                        <div className="px-5 py-4 border-b border-gray-200">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-amber-50 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <svg className="w-5 h-5 text-amber-600" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                                    </svg>
                                </div>
                                <div>
                                    <h3 className="text-base font-semibold text-gray-900">Private Asset</h3>
                                    <p className="text-xs text-gray-500 mt-0.5">Access Restricted</p>
                                </div>
                            </div>
                        </div>

                        {/* Content */}
                        <div className="px-5 py-4">
                            <div className="space-y-3">
                                <p className="text-sm text-gray-700 leading-relaxed">
                                    This is a private asset. Direct URLs only work within the admin panel at <span className="font-medium text-gray-900">pepcut.com</span> and are not accessible publicly.
                                </p>
                                <div className="bg-blue-50 border border-blue-100 rounded-lg p-3">
                                    <div className="flex items-start gap-2">
                                        <svg className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        <div className="flex-1">
                                            <p className="text-xs font-medium text-blue-900 mb-1">Need public access?</p>
                                            <p className="text-xs text-blue-700 leading-relaxed">
                                                Use the <span className="font-semibold">Generate Link</span> option to create a publicly accessible URL with customizable expiration settings.
                                            </p>
                                            {privateAssetForWarning && (
                                                <button
                                                    onClick={() => {
                                                        setShowPrivateAssetWarning(false);
                                                        handleOpenLinkGeneration(privateAssetForWarning);
                                                        setPrivateAssetForWarning(null);
                                                    }}
                                                    className="mt-2 text-xs font-medium text-blue-700 hover:text-blue-800 underline focus:outline-none"
                                                >
                                                    Generate URL
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="px-5 py-3 bg-gray-50 rounded-b-lg flex items-center justify-end">
                            <button
                                onClick={() => {
                                    setShowPrivateAssetWarning(false);
                                    setPrivateAssetForWarning(null);
                                }}
                                className="px-4 py-2 text-sm font-medium text-white bg-primary rounded hover:opacity-90 transition-opacity focus:outline-none"
                            >
                                OK
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </DashboardLayout>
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

export default function Media() {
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
            <MediaContent />
        </Suspense>
    );
}
