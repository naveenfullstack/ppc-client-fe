"use client";

export const dynamic = 'force-dynamic';

import { useState, useRef, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import DashboardLayout from "@/shared/layouts/DashboardLayout";
import { uploadToS3, validateFile, deleteFromS3, generateSignedUrl } from "@/shared/utils/s3UploadClient";
import { getUser } from "@/shared/utils/auth";
import Cookies from "js-cookie";
import { useFolders, useFolderTree, useFolderPath, useUpdateFolder, useDeleteFolder, useCreateFolder } from "@/shared/hooks/useFolders";
import { useAssets, useFolderAssets, useNestedAssets, bytesToGB, getFileTypeCategory, formatFileSize } from "@/shared/hooks/useAssets";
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
    const [error, setError] = useState<string | null>(null);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [deletingAssetId, setDeletingAssetId] = useState<string | null>(null);
    const [previewAsset, setPreviewAsset] = useState<any | null>(null);
    const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
    const [hoverPreviewAsset, setHoverPreviewAsset] = useState<any | null>(null);
    const [hoverPosition, setHoverPosition] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
    const fileInputRef = useRef<HTMLInputElement>(null);
    const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Prevent hydration mismatch by ensuring client-side only rendering
    useEffect(() => {
        setMounted(true);
    }, []);

    // Read folder ID from URL on mount
    useEffect(() => {
        if (mounted) {
            const folderIdFromUrl = searchParams.get('folder');
            if (folderIdFromUrl) {
                setCurrentFolder(folderIdFromUrl);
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
    const { data: assetsData, isLoading: assetsLoading, refetch: refetchAssets } = useFolderAssets(workspaceId, currentFolder);

    // Fetch all assets for workspace-wide storage stats (uses different query key)
    const { data: allAssetsData, refetch: refetchAllAssets } = useAssets(workspaceId);

    // Get workspace ID from cookie on mount
    useState(() => {
        try {
            const workspaceCookie = Cookies.get('pepcut_selected_workspace');
            if (workspaceCookie) {
                const workspaceData = JSON.parse(workspaceCookie);
                setWorkspaceId(workspaceData.workspaceId || 'default-workspace');
            }
        } catch (e) {
            console.error('Failed to parse workspace cookie:', e);
        }
    });

    // Get workspace ID from cookie on mount
    useState(() => {
        try {
            const workspaceCookie = Cookies.get('pepcut_selected_workspace');
            if (workspaceCookie) {
                const workspaceData = JSON.parse(workspaceCookie);
                setWorkspaceId(workspaceData.workspaceId || 'default-workspace');
            }
        } catch (e) {
            console.error('Failed to parse workspace cookie:', e);
        }
    });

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

    const handleFolderClick = (folderId: string) => {
        setCurrentFolder(folderId);
        router.push(`/dashboard/media?folder=${folderId}`);
    };

    const handleBreadcrumbClick = (folderId: string | null) => {
        setCurrentFolder(folderId);
        if (folderId === null) {
            router.push('/dashboard/media');
        } else {
            router.push(`/dashboard/media?folder=${folderId}`);
        }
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
        if (!currentFolder || filteredApiAssets.length === 0) return;
        setIsDeleteAllAssetsModalOpen(true);
    };

    const confirmDeleteAllAssets = async () => {
        if (!currentFolder || filteredApiAssets.length === 0) return;

        setIsDeletingAllAssets(true);
        let successCount = 0;
        let errorCount = 0;

        try {
            // Delete all assets in the current folder (not subfolders)
            for (const asset of filteredApiAssets) {
                try {
                    const fileExtension = asset.name.split('.').pop() || '';
                    const keyToDelete = asset.s3Key || `${workspaceId}/${asset.id}.${fileExtension}`;
                    const isPrivateAsset = asset.private || false;

                    const result = await deleteFromS3(keyToDelete, workspaceId, fileExtension, true, isPrivateAsset);

                    if (result.success) {
                        successCount++;
                    } else {
                        errorCount++;
                    }
                } catch (err) {
                    errorCount++;
                }
            }

            setIsDeleteAllAssetsModalOpen(false);
            setIsDeletingAllAssets(false);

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

                // If we deleted the current folder, navigate to root
                if (wasCurrentFolder) {
                    setCurrentFolder(null);
                    router.push('/dashboard/media');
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
        setPreviewAsset(file);
        setIsPreviewModalOpen(true);
    };

    const handleClosePreview = () => {
        setIsPreviewModalOpen(false);
        setPreviewAsset(null);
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
                                                        {currentFolder !== null && (
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleDeleteFolder(file.id ?? '', file.name || 'Unnamed Folder');
                                                                }}
                                                                className="px-2 py-1 text-xs text-red-600 hover:bg-red-50 rounded transition-colors"
                                                            >
                                                                Delete
                                                            </button>
                                                        )}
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
                                                                file.id && handleDeleteAsset(file.id.toString(), file.name, (file as any).s3Key, (file as any).private);
                                                            }}
                                                            className="px-2 py-1 text-xs text-red-600 hover:bg-red-50 rounded transition-colors"
                                                        >
                                                            Delete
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
                                                                {currentFolder !== null && (
                                                                    <button
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            handleDeleteFolder(file.id ?? '', file.name || 'Unnamed Folder');
                                                                        }}
                                                                        className="px-2 py-1 text-xs text-red-600 hover:bg-red-50 rounded transition-colors"
                                                                        title="Delete"
                                                                    >
                                                                        Delete
                                                                    </button>
                                                                )}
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
                                                            <div className="absolute top-2 right-2 bg-gray-100 rounded-full p-1.5" title="Private">
                                                                <svg className="w-3 h-3 text-gray-600" fill="currentColor" viewBox="0 0 20 20" aria-label="Private">
                                                                    <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                                                                </svg>
                                                            </div>
                                                        )}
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
                                                            <div className="flex items-center gap-1 mt-2" onClick={(e) => e.stopPropagation()}>
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        file.id && handleDeleteAsset(file.id.toString(), file.name, (file as any).s3Key, (file as any).private);
                                                                    }}
                                                                    className="px-2 py-1 text-xs text-red-600 hover:bg-red-50 rounded transition-colors"
                                                                    title="Delete"
                                                                >
                                                                    Delete
                                                                </button>
                                                            </div>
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
                                    <p className="text-xs text-gray-500">
                                        This folder contains files or subfolders. Please delete or move all contents before deleting this folder.
                                    </p>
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
                                    <p className="text-sm font-medium text-gray-900">{filteredApiAssets.length} file{filteredApiAssets.length !== 1 ? 's' : ''} will be deleted</p>
                                </div>
                            </div>
                            <p className="text-xs text-gray-500">
                                This will permanently delete all files in this folder. Subfolders will not be affected. This action cannot be undone.
                            </p>
                        </div>
                        <div className="px-5 py-3 bg-gray-50 rounded-b-lg flex items-center justify-end gap-2">
                            <button
                                onClick={() => setIsDeleteAllAssetsModalOpen(false)}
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

            {/* Asset Preview Modal */}
            <AssetPreviewModal
                isOpen={isPreviewModalOpen}
                onClose={handleClosePreview}
                asset={previewAsset}
                allAssets={filteredApiAssets.filter(asset => asset.id !== undefined) as any[]}
                onNavigate={handleNavigateAsset}
                onDownload={handleDownloadAsset}
                onCopySignedUrl={handleCopySignedUrl}
                onCopyAssetId={handleCopyAssetId}
                onDelete={handleDeleteAssetFromPreview}
            />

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
