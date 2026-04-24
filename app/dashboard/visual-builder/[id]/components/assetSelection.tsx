"use client";

import { useState, useEffect, useRef } from "react";
import { IoMdClose, IoMdAdd } from "react-icons/io";
import { FaFolder, FaImage, FaVideo, FaFile, FaTrash } from "react-icons/fa";
import { IoReload } from "react-icons/io5";
import { useFolders, useFolderTree, useFolderPath, useUpdateFolder, useDeleteFolder, useCreateFolder } from "@/shared/hooks/useFolders";
import { useAssets, useFolderAssets, bytesToGB, getFileTypeCategory, formatFileSize } from "@/shared/hooks/useAssets";
import { uploadToS3, validateFile, compressImageClientSide, deleteFromS3 } from "@/shared/utils/s3UploadClient";
import { getUser } from "@/shared/utils/auth";
import { useToast } from "@/shared/components/alerts";
import Cookies from "js-cookie";

interface AssetSelectionProps {
    onClose: () => void;
    onSelect?: (asset: any) => void;
    assetFilter?: 'Image' | 'Video'; // Filter to only show specific asset types
}

// Helper function to get the best preview URL for an image asset
const getAssetPreviewUrl = (asset: any): string | null => {
    if (!asset.type || (asset.type !== 'Image' && !asset.type.includes('image'))) return null;

    // Try to find an AVIF preview first
    if (asset.preview && Array.isArray(asset.preview) && asset.preview.length > 0) {
        const avifPreview = asset.preview.find((p: any) => p.fileType === 'image/avif');
        if (avifPreview?.s3Url) {
            return avifPreview.s3Url;
        }
        const firstPreview = asset.preview[0];
        if (firstPreview?.s3Url) {
            return firstPreview.s3Url;
        }
    }

    return asset.s3Url || null;
};

// File icon component
function FileIcon({ type, size = "medium" }: { type: string; size?: "small" | "medium" | "large" }) {
    const sizeClasses = {
        small: "text-2xl",
        medium: "text-4xl",
        large: "text-6xl"
    };

    const iconClass = sizeClasses[size];

    if (type === 'Image') {
        return <FaImage className={`${iconClass} text-blue-400`} />;
    }
    if (type === 'Video') {
        return <FaVideo className={`${iconClass} text-purple-400`} />;
    }
    return <FaFile className={`${iconClass} text-gray-400`} />;
}

export default function AssetSelection({ onClose, onSelect, assetFilter }: AssetSelectionProps) {
    const toast = useToast();
    const [mounted, setMounted] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [currentFolder, setCurrentFolder] = useState<string | null>(null);
    const [workspaceId, setWorkspaceId] = useState("default-workspace");
    const [isCreateFolderModalOpen, setIsCreateFolderModalOpen] = useState(false);
    const [newFolderName, setNewFolderName] = useState("");
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<{ type: 'asset', id: string, name: string, s3Key?: string, private?: boolean } | null>(null);
    const [deletingAssetId, setDeletingAssetId] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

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
        setMounted(true);
    }, []);

    // Fetch folders and assets
    const { data: foldersData, isLoading: foldersLoading, refetch: refetchFolders } = useFolders(workspaceId);
    const { data: assetsData, isLoading: assetsLoading, refetch: refetchAssets } = useFolderAssets(workspaceId, currentFolder, 50, 1);
    const { data: folderPathData } = useFolderPath(currentFolder);
    const createFolderMutation = useCreateFolder(workspaceId);

    // Transform API folders
    const apiFolders = foldersData?.folders
        .filter(folder => {
            const folderParentId = folder.parentFolderId || folder.parentId || null;
            return folderParentId === currentFolder;
        })
        .map(folder => ({
            id: folder.folderId,
            type: 'Folder' as const,
            name: folder.folderName,
        })) || [];

    // Transform API assets
    const apiAssets = assetsData?.items.map(asset => {
        const folderIdValue = asset.folderId || asset.folderid;
        let parentFolderId = null;

        if (folderIdValue && typeof folderIdValue === 'string' && folderIdValue.trim() !== '') {
            parentFolderId = folderIdValue;
        }

        return {
            id: asset.fileId || asset.assetId || '',
            type: getFileTypeCategory(asset.filetype || asset.type || ''),
            name: asset.filename || asset.fileName || 'Unnamed File',
            s3Url: asset.s3Url,
            s3Key: asset.s3Key,
            private: asset.private || false,
            preview: asset.preview || undefined,
            parentId: parentFolderId,
            isAsset: true as const,
        };
    }) || [];

    // Filter assets for current folder
    const filteredApiAssets = apiAssets.filter(asset => {
        const assetParentId = asset.parentId || null;
        return assetParentId === currentFolder;
    });

    // Get breadcrumb path
    const breadcrumbPath = folderPathData?.path || [];

    // Combine and filter
    const items = [...apiFolders, ...filteredApiAssets];
    const filteredItems = items.filter(item =>
        item.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const folders = filteredItems.filter((item): item is typeof apiFolders[0] => item.type === 'Folder');
    let assets = filteredItems.filter((item): item is typeof apiAssets[0] => 'isAsset' in item);
    
    // Filter assets by type if assetFilter is provided
    if (assetFilter) {
        assets = assets.filter(asset => asset.type === assetFilter);
    }

    const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (e.target === e.currentTarget) {
            onClose();
        }
    };

    const handleFolderClick = (folderId: string) => {
        setCurrentFolder(folderId);
    };

    const handleBreadcrumbClick = (folderId: string | null) => {
        setCurrentFolder(folderId);
    };

    const handleCreateFolder = async () => {
        if (!newFolderName.trim()) {
            toast.warning('Folder name cannot be empty');
            return;
        }

        try {
            await createFolderMutation.mutateAsync({
                folderName: newFolderName,
                workspaceId,
                parentFolderId: currentFolder,
            });
            setNewFolderName("");
            setIsCreateFolderModalOpen(false);
            await Promise.all([refetchFolders(), refetchAssets()]);
            toast.success('Folder created successfully');
        } catch (error: any) {
            toast.error(error.message || 'Failed to create folder');
        }
    };

    const handleRefresh = async () => {
        setIsRefreshing(true);
        try {
            await Promise.all([refetchFolders(), refetchAssets()]);
        } catch (error) {
            console.error('Failed to refresh:', error);
        } finally {
            setIsRefreshing(false);
        }
    };

    const handleUploadClick = () => {
        if (!uploading && fileInputRef.current) {
            fileInputRef.current.click();
        }
    };

    const handleDeleteAsset = (assetId: string, fileName: string, s3Key?: string, isPrivate?: boolean) => {
        setDeleteTarget({ type: 'asset', id: assetId, name: fileName, s3Key, private: isPrivate });
        setIsDeleteModalOpen(true);
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;

        try {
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

            // Delete from S3
            const result = await deleteFromS3(keyToDelete, workspaceId, fileExtension, true, isPrivateAsset);

            if (!result.success) {
                toast.error(result.error || 'Failed to delete file');
            } else {
                toast.success('Asset deleted successfully');
            }

            // Wait 1.5 seconds then auto-refresh
            setTimeout(async () => {
                await Promise.all([refetchAssets(), refetchFolders()]);
                // Clear deleting state after refresh
                setDeletingAssetId(null);
            }, 1500);
        } catch (error: any) {
            console.error('Failed to delete:', error);
            toast.error(error.message || 'Failed to delete asset');
            setDeletingAssetId(null);
        }
    };

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        // Validate file
        const validation = validateFile(file);
        if (!validation.valid) {
            toast.error(validation.error || 'Invalid file');
            return;
        }

        setUploading(true);
        setUploadProgress(0);

        try {
            // Compress image if reduce file size is enabled (always enabled for images)
            let fileToUpload = file;
            if (file.type.startsWith('image/')) {
                fileToUpload = await compressImageClientSide(file, 1920, 0.8);
            }

            // Upload to S3 - wait for complete upload + refetch cycle
            await new Promise<void>((resolve, reject) => {
                uploadToS3(fileToUpload, {
                    workspaceId,
                    folderId: currentFolder,
                    useClientBucket: true,
                    onProgress: (progress) => setUploadProgress(progress),
                    onSuccess: async () => {
                        setUploadProgress(100);
                        try {
                            // Add small delay to ensure server has processed the file
                            await new Promise(resolve => setTimeout(resolve, 500));

                            // Refetch assets and folders from API
                            const [assetsResult, foldersResult] = await Promise.all([
                                refetchAssets(),
                                refetchFolders()
                            ]);

                            console.log('Assets refetched successfully:', assetsResult);
                            console.log('Folders refetched successfully:', foldersResult);

                            toast.success('File uploaded successfully!');
                            resolve();
                        } catch (error) {
                            console.error('Error refetching data after upload:', error);
                            toast.error('Upload successful but failed to refresh assets');
                            reject(error);
                        }
                    },
                    onError: (error) => {
                        toast.error('Upload failed: ' + error.message);
                        reject(error);
                    }
                });
            });
        } catch (error: any) {
            console.error('Upload error:', error);
            toast.error('Upload failed: ' + (error.message || 'Unknown error'));
        } finally {
            setUploading(false);
            setUploadProgress(0);
            // Reset file input
            if (fileInputRef.current) {
                fileInputRef.current.value = '';
            }
        }
    };

    const isLoading = foldersLoading || assetsLoading;

    if (!mounted) return null;

    return (
        <>
            <div
                className="w-full h-full flex items-center justify-center absolute top-0 left-0 z-99"
                onClick={handleBackdropClick}
            >
                <div className="w-full h-full max-h-[80vh] bg-[#181919] max-w-[1100px] text-white p-4 pt-3 rounded space-y-4 flex flex-col">
                    <div className="flex justify-between items-center">
                        <h2 className="font-bold">Asset Selection</h2>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={handleRefresh}
                                disabled={isRefreshing}
                                className="p-1.5 hover:bg-[#3a3c3c] rounded duration-200 disabled:opacity-50"
                            >
                                <IoReload className={`text-white ${isRefreshing ? 'animate-spin' : ''}`} />
                            </button>
                            <button
                                className="px-3 flex items-center gap-1 py-1 bg-[#3a3c3c] hover:bg-[#4a4c4c] text-white text-sm font-medium rounded duration-200"
                                onClick={() => setIsCreateFolderModalOpen(true)}
                            >
                                <IoMdAdd className="text-white" />
                                New Folder
                            </button>
                            <button
                                className="px-3 flex items-center gap-1 py-1 bg-[#3a3c3c] hover:bg-[#4a4c4c] text-white text-sm font-medium rounded duration-200 disabled:opacity-50"
                                onClick={handleUploadClick}
                                disabled={uploading}
                            >
                                <IoMdAdd className="text-white" />
                                {uploading ? 'Uploading...' : 'Upload'}
                            </button>
                            <input
                                ref={fileInputRef}
                                type="file"
                                onChange={handleFileChange}
                                className="hidden"
                                accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                                disabled={uploading}
                            />
                            <IoMdClose
                                className="text-xl cursor-pointer hover:text-gray-300 duration-200"
                                onClick={onClose}
                            />
                        </div>
                    </div>

                    {/* Breadcrumb Navigation */}
                    {currentFolder && (
                        <div className="flex items-center gap-2 text-sm text-gray-400">
                            <button
                                onClick={() => handleBreadcrumbClick(null)}
                                className="hover:text-gray-200 duration-150"
                            >
                                Home
                            </button>
                            {breadcrumbPath.map((folder, index) => (
                                <div key={folder.folderId} className="flex items-center gap-2">
                                    <span>/</span>
                                    <button
                                        onClick={() => {
                                            if (index === breadcrumbPath.length - 1) {
                                                handleBreadcrumbClick(folder.folderId);
                                            } else {
                                                const parentPath = breadcrumbPath[index - 1];
                                                handleBreadcrumbClick(parentPath?.folderId || null);
                                            }
                                        }}
                                        className="hover:text-gray-200 duration-150"
                                    >
                                        {folder.folderName}
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    <input
                        type="text"
                        placeholder="Search assets..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="text-sm bg-[#2a2c2c] text-gray-400 placeholder:text-gray-500 focus:outline-none p-2 px-3 border border-white/15 rounded w-full"
                    />

                    {/* Grid Container */}
                    <div className="flex-1 overflow-y-auto">
                        {uploading && (
                            <div className="mb-4 p-4 bg-[#2a2c2c] rounded border border-white/15">
                                <div className="flex items-center justify-between mb-2">
                                    <p className="text-sm text-white font-medium">Uploading file...</p>
                                    <p className="text-xs text-gray-400">{uploadProgress}%</p>
                                </div>
                                <div className="w-full bg-[#1a1b1b] rounded-full h-2">
                                    <div
                                        className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                                        style={{ width: `${uploadProgress}%` }}
                                    ></div>
                                </div>
                            </div>
                        )}
                        {isLoading ? (
                            <div className="flex items-center justify-center h-full">
                                <p className="text-gray-400">Loading assets...</p>
                            </div>
                        ) : folders.length === 0 && assets.length === 0 ? (
                            <div className="flex items-center justify-center h-full">
                                <p className="text-gray-400">No items found</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-6 gap-4 pb-4">
                                {/* Render Folders */}
                                {folders.map(folder => (
                                    <div
                                        key={folder.id}
                                        onClick={() => handleFolderClick(folder.id)}
                                        className="bg-[#2a2c2c] w-full h-[150px] rounded flex items-center justify-center p-2 cursor-pointer hover:bg-[#3a3c3c] duration-200 group"
                                    >
                                        <div className="text-center">
                                            <FaFolder className="text-6xl text-gray-500 mx-auto group-hover:text-gray-400 duration-200" />
                                            <p className="text-center text-sm mt-2 text-gray-400 truncate px-1 group-hover:text-gray-300 duration-200">
                                                {folder.name}
                                            </p>
                                        </div>
                                    </div>
                                ))}

                                {/* Render Assets */}
                                {assets.map(asset => {
                                    const previewUrl = getAssetPreviewUrl(asset);
                                    const isImage = asset.type === 'Image';
                                    const isVideo = asset.type === 'Video';
                                    const isDeletingThisAsset = deletingAssetId === asset.id;

                                    if (isImage && previewUrl) {
                                        return (
                                            <div
                                                key={asset.id}
                                                onClick={() => onSelect?.(asset)}
                                                className="bg-[#2a2c2c] w-full h-[150px] rounded overflow-hidden group cursor-pointer hover:opacity-80 border border-transparent hover:border-blue-500 duration-200 relative"
                                            >
                                                <img
                                                    src={previewUrl}
                                                    alt={asset.name}
                                                    className="w-full h-full object-cover"
                                                    title={asset.name}
                                                />
                                                {/* Delete button on hover */}
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleDeleteAsset(asset.id, asset.name, asset.s3Key, asset.private);
                                                    }}
                                                    disabled={isDeletingThisAsset}
                                                    className="absolute top-2 right-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed p-1.5 rounded opacity-0 group-hover:opacity-100 duration-200 transition-opacity flex items-center justify-center"
                                                    title="Delete asset"
                                                >
                                                    {isDeletingThisAsset ? (
                                                        <svg className="animate-spin w-3 h-3 text-white" fill="none" viewBox="0 0 24 24">
                                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                        </svg>
                                                    ) : (
                                                        <FaTrash className="w-3 h-3 text-white" />
                                                    )}
                                                </button>
                                            </div>
                                        );
                                    } else if (isVideo) {
                                        return (
                                            <div
                                                key={asset.id}
                                                onClick={() => onSelect?.(asset)}
                                                className="bg-[#2a2c2c] w-full h-[150px] rounded overflow-hidden relative group cursor-pointer border border-transparent hover:border-blue-500"
                                            >
                                                <video
                                                    className="w-full h-full object-cover"
                                                    title={asset.name}
                                                >
                                                    <source src={asset.s3Url} />
                                                </video>
                                                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 duration-200 flex items-center justify-center">
                                                    <FaVideo className="text-3xl text-white" />
                                                </div>
                                                {/* Delete button on hover */}
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleDeleteAsset(asset.id, asset.name, asset.s3Key, asset.private);
                                                    }}
                                                    disabled={isDeletingThisAsset}
                                                    className="absolute top-2 right-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed p-1.5 rounded opacity-0 group-hover:opacity-100 duration-200 transition-opacity flex items-center justify-center"
                                                    title="Delete asset"
                                                >
                                                    {isDeletingThisAsset ? (
                                                        <svg className="animate-spin w-3 h-3 text-white" fill="none" viewBox="0 0 24 24">
                                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                        </svg>
                                                    ) : (
                                                        <FaTrash className="w-3 h-3 text-white" />
                                                    )}
                                                </button>
                                            </div>
                                        );
                                    } else {
                                        return (
                                            <div
                                                key={asset.id}
                                                onClick={() => onSelect?.(asset)}
                                                className="bg-[#2a2c2c] w-full h-[150px] rounded flex flex-col items-center justify-center p-2 cursor-pointer hover:bg-[#3a3c3c] border border-transparent hover:border-blue-500 duration-200 group relative"
                                            >
                                                <FileIcon type={asset.type} size="medium" />
                                                <p className="text-center text-xs mt-2 text-gray-400 truncate px-1 group-hover:text-gray-300 duration-200">
                                                    {asset.name}
                                                </p>
                                                {/* Delete button on hover */}
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleDeleteAsset(asset.id, asset.name, asset.s3Key, asset.private);
                                                    }}
                                                    disabled={isDeletingThisAsset}
                                                    className="absolute top-2 right-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed p-1.5 rounded opacity-0 group-hover:opacity-100 duration-200 transition-opacity flex items-center justify-center"
                                                    title="Delete asset"
                                                >
                                                    {isDeletingThisAsset ? (
                                                        <svg className="animate-spin w-3 h-3 text-white" fill="none" viewBox="0 0 24 24">
                                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                        </svg>
                                                    ) : (
                                                        <FaTrash className="w-3 h-3 text-white" />
                                                    )}
                                                </button>
                                            </div>
                                        );
                                    }
                                })}
                            </div>
                        )}
                    </div>
                </div>

                {/* Delete Confirmation Modal */}
                {isDeleteModalOpen && deleteTarget && (
                    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-[100] p-4">
                        <div className="bg-[#2a2c2c] rounded-lg shadow-xl w-full max-w-md">
                            <div className="px-5 py-4 border-b border-white/15">
                                <h3 className="text-base font-semibold text-white">Delete Asset</h3>
                            </div>
                            <div className="px-5 py-4">
                                <p className="text-sm text-gray-300">
                                    Are you sure you want to delete <span className="font-medium text-white">{deleteTarget.name}</span>? This action cannot be undone.
                                </p>
                            </div>
                            <div className="px-5 py-3 border-t border-white/15 flex items-center justify-end gap-2">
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
                                    className="px-3 py-1.5 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700 transition-colors flex items-center gap-1.5"
                                >
                                    <FaTrash className="w-3 h-3" />
                                    Delete
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Create Folder Modal */}
                {isCreateFolderModalOpen && (
                    <div className="fixed inset-0 bg-black/40 bg-opacity-50 flex items-center justify-center z-99 p-4">
                        <div className="bg-[#2a2c2c] rounded-lg shadow-xl w-full max-w-md">
                            <div className="px-5 py-4 border-b border-white/15">
                                <h3 className="text-base font-semibold text-gray-900 text-white">Create New Folder</h3>
                                {currentFolder && breadcrumbPath.length > 0 && (
                                    <p className="text-xs text-white mt-1">
                                        Creating in: <span className="font-medium text-white/60">{breadcrumbPath[breadcrumbPath.length - 1]?.folderName}</span>
                                    </p>
                                )}
                                {!currentFolder && (
                                    <p className="text-xs text-white mt-1">
                                        Creating in: <span className="font-medium text-white/60">Root</span>
                                    </p>
                                )}
                            </div>
                            <div className="px-5 py-4">
                                <label className="block text-xs font-medium text-white mb-2">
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
                                    className="w-full px-3 text-white py-2 text-sm border border-white/15 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent"
                                    autoFocus
                                />
                            </div>
                            <div className="px-5 py-3 border-t border-white/15 rounded-b-lg flex items-center justify-end gap-2">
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
                                    className="px-3 py-1.5 text-xs font-medium text-white bg-[#3B82F6] rounded hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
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
            </div>
        </>
    );
}