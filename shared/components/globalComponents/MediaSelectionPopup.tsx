"use client";

import { useState, useEffect } from 'react';
import { useFolders, useCreateFolder } from '@/shared/hooks/useFolders';
import { useFolderAssets, getFileTypeCategory, formatFileSize, bytesToGB } from '@/shared/hooks/useAssets';
import Cookies from 'js-cookie';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

interface Asset {
    id: string;
    name: string;
    type: 'Image' | 'Video' | 'Document';
    size: string;
    url: string;
    created: string;
    isPrivate: boolean;
}

interface MediaSelectionPopupProps {
    isOpen: boolean;
    onClose: () => void;
    onSelectAsset: (asset: Asset) => void;
}

export default function MediaSelectionPopup({ isOpen, onClose, onSelectAsset }: MediaSelectionPopupProps) {
    const queryClient = useQueryClient();
    const router = useRouter();
    const [showCreateFolder, setShowCreateFolder] = useState(false);
    const [folderName, setFolderName] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
    const [currentFolder, setCurrentFolder] = useState<string | null>(null);
    const [workspaceId, setWorkspaceId] = useState('default-workspace');

    // Get workspace ID from cookie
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

    // Fetch folders from API
    const { data: foldersData, refetch: refetchFolders, isLoading: foldersLoading } = useFolders(workspaceId);
    const createFolderMutation = useCreateFolder(workspaceId);

    // Fetch assets from API
    const { data: assetsData, refetch: refetchAssets, isLoading: assetsLoading } = useFolderAssets(workspaceId, currentFolder);

    // Transform API assets to match component structure
    const apiAssets = assetsData?.items.map(asset => {
        let parentFolderId = null;
        const folderIdValue = asset.folderId || asset.folderid;

        if (folderIdValue) {
            if (typeof folderIdValue === 'string' && folderIdValue.trim() !== '') {
                parentFolderId = folderIdValue;
            }
        }

        return {
            id: asset.fileId || asset.assetId || '',
            name: asset.filename || asset.fileName || 'Unnamed File',
            type: getFileTypeCategory(asset.filetype || asset.type || '') as 'Image' | 'Video' | 'Document',
            size: formatFileSize(asset.size || parseInt(asset.filesize || '0')),
            url: asset.s3Url,
            created: new Date(asset.createdAt || asset.uploadedat || '').toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            }),
            isPrivate: asset.private || false,
            s3Key: asset.s3Key,
            parentId: parentFolderId,
        };
    }) || [];

    // Transform API folders to match component structure
    const apiFolders = foldersData?.folders.map(folder => ({
        id: folder.folderId,
        name: folder.folderName,
        created: new Date(folder.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    })) || [];

    // Storage stats
    const storageStats = {
        used: bytesToGB(assetsData?.totalStorage || 0),
        total: assetsData?.totalStorage || 0,
        images: bytesToGB(assetsData?.totalImages || 0),
        videos: bytesToGB(assetsData?.totalVideos || 0),
        documents: bytesToGB(assetsData?.totalDocuments || 0),
    };

    // When inside a folder, only show assets from API (already filtered by backend)
    // When at root, show folders + all assets
    const displayedAssets = apiAssets.filter(asset =>
        asset.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const displayedFolders = (currentFolder !== null ? [] : apiFolders).filter(folder =>
        folder.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Get current folder name for breadcrumb
    const getCurrentFolderName = () => {
        if (currentFolder === null) return null;
        const folder = apiFolders.find(f => f.id === currentFolder);
        return folder?.name || null;
    };

    if (!isOpen) return null;

    const handleCreateFolder = async () => {
        if (folderName.trim()) {
            try {
                await createFolderMutation.mutateAsync({
                    folderName: folderName.trim(),
                    workspaceId
                });
                setFolderName('');
                setShowCreateFolder(false);
                refetchFolders();
            } catch (error) {
                console.error('Failed to create folder:', error);
            }
        }
    };

    const handleUploadClick = () => {
        onClose();
        if (currentFolder) {
            router.push(`/dashboard/media/upload?folder=${currentFolder}`);
        } else {
            router.push('/dashboard/media/upload');
        }
    };

    const handleFolderClick = (folderId: string) => {
        setCurrentFolder(folderId);
        setSelectedAsset(null);
    };

    const handleBreadcrumbClick = () => {
        setCurrentFolder(null);
        setSelectedAsset(null);
    };

    const handleAssetClick = (asset: Asset) => {
        setSelectedAsset(asset);
    };

    const handleUseAsset = () => {
        if (selectedAsset) {
            onSelectAsset(selectedAsset);
            onClose();
        }
    };

    return (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col shadow-xl">
                {/* Header */}
                <div className="border-b border-gray-200 p-6">
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                            {currentFolder && (
                                <button
                                    onClick={handleBreadcrumbClick}
                                    className="text-gray-400 hover:text-gray-600"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                    </svg>
                                </button>
                            )}
                            <div>
                                <h2 className="text-2xl font-semibold text-gray-900">
                                    {currentFolder
                                        ? apiFolders.find(f => f.id === currentFolder)?.name || 'Folder'
                                        : 'Media'}
                                </h2>
                                <p className="text-sm text-gray-500 mt-1">
                                    Manage and organize your files
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => setShowCreateFolder(true)}
                                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                </svg>
                                Create Folder
                            </button>
                            <button
                                onClick={handleUploadClick}
                                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white bg-blue-600 rounded hover:bg-blue-700"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                </svg>
                                Upload File
                            </button>
                            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                    </div>

                    {/* Storage Info */}
                    <div className="flex items-center gap-6 text-sm mt-4">
                        <div>
                            <span className="text-gray-500">Storage Used </span>
                            <span className="font-semibold text-gray-900">{storageStats.used}</span>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1.5">
                                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                                <span className="text-gray-600">Images: {storageStats.images}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="w-2 h-2 bg-purple-500 rounded-full"></span>
                                <span className="text-gray-600">Videos: {storageStats.videos}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
                                <span className="text-gray-600">Documents: {storageStats.documents}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-auto p-6">
                    {/* Search and Back Button */}
                    <div className="mb-4 flex items-center gap-3">
                        {currentFolder && (
                            <button
                                onClick={handleBreadcrumbClick}
                                className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200 transition-colors shrink-0"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                </svg>
                                Back to All Files
                            </button>
                        )}
                        <div className="relative flex-1">
                            <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <input
                                type="text"
                                placeholder="Search files..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-10 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                    </div>

                    {/* Table */}
                    <div className="border border-gray-200 rounded-lg overflow-hidden">
                        <table className="w-full">
                            <thead className="bg-gray-50 border-b border-gray-200">
                                <tr>
                                    <th className="text-left text-xs font-medium text-gray-600 px-4 py-3">Name</th>
                                    <th className="text-left text-xs font-medium text-gray-600 px-4 py-3">Type</th>
                                    <th className="text-left text-xs font-medium text-gray-600 px-4 py-3">Size</th>
                                    <th className="text-left text-xs font-medium text-gray-600 px-4 py-3">Created</th>
                                </tr>
                            </thead>
                            <tbody>
                                {/* Folders */}
                                {displayedFolders.length > 0 && (
                                    <>
                                        <tr>
                                            <td colSpan={4} className="px-4 py-2 text-xs font-semibold text-gray-500 bg-gray-50">
                                                FOLDERS
                                            </td>
                                        </tr>
                                        {displayedFolders.map((folder) => (
                                            <tr
                                                key={folder.id}
                                                onClick={() => handleFolderClick(folder.id)}
                                                className="border-t border-gray-100 hover:bg-gray-50 cursor-pointer"
                                            >
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-2">
                                                        <svg className="w-4 h-4 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
                                                            <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                                                        </svg>
                                                        <span className="text-sm text-gray-900">{folder.name}</span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-sm text-gray-600">Folder</td>
                                                <td className="px-4 py-3 text-sm text-gray-600">-</td>
                                                <td className="px-4 py-3 text-sm text-gray-600">{folder.created}</td>
                                            </tr>
                                        ))}
                                    </>
                                )}

                                {/* Files */}
                                {displayedAssets.length > 0 && (
                                    <>
                                        <tr>
                                            <td colSpan={4} className="px-4 py-2 text-xs font-semibold text-gray-500 bg-gray-50">
                                                FILES
                                            </td>
                                        </tr>
                                        {displayedAssets.map((asset) => (
                                            <tr
                                                key={asset.id}
                                                onClick={() => handleAssetClick(asset)}
                                                className={`border-t border-gray-100 hover:bg-blue-50 cursor-pointer ${selectedAsset?.id === asset.id ? 'bg-blue-50' : ''
                                                    }`}
                                            >
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-2">
                                                        <svg className="w-4 h-4 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                                                            <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                                                        </svg>
                                                        <span className="text-sm text-gray-900 truncate max-w-md">{asset.name}</span>
                                                        {asset.isPrivate && (
                                                            <svg className="w-3 h-3 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                                                                <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                                                            </svg>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 text-sm text-gray-600">{asset.type}</td>
                                                <td className="px-4 py-3 text-sm text-gray-600">{asset.size}</td>
                                                <td className="px-4 py-3 text-sm text-gray-600">{asset.created}</td>
                                            </tr>
                                        ))}
                                    </>
                                )}
                            </tbody>
                        </table>

                        {/* Loading State */}
                        {(foldersLoading || assetsLoading) && (
                            <div className="flex items-center justify-center py-8">
                                <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                                <span className="ml-3 text-sm text-gray-600">Loading...</span>
                            </div>
                        )}

                        {/* Empty State */}
                        {!foldersLoading && !assetsLoading && displayedFolders.length === 0 && displayedAssets.length === 0 && (
                            <div className="text-center py-12 text-gray-500">
                                <svg className="w-12 h-12 mx-auto mb-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                                </svg>
                                <p className="text-sm">No files or folders found</p>
                                <p className="text-xs mt-1">Upload files to get started</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="border-t border-gray-200 p-4 flex items-center justify-between">
                    <div className="text-sm text-gray-600">
                        {selectedAsset ? `Selected: ${selectedAsset.name}` : 'Select an asset to continue'}
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={onClose}
                            className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleUseAsset}
                            disabled={!selectedAsset}
                            className={`px-4 py-2 text-sm font-medium rounded ${selectedAsset
                                ? 'bg-blue-600 text-white hover:bg-blue-700'
                                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                }`}
                        >
                            Use Selected Asset
                        </button>
                    </div>
                </div>
            </div>

            {/* Create Folder Modal */}
            {showCreateFolder && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-[60]">
                    <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-xl">
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-3">
                                <button
                                    onClick={() => setShowCreateFolder(false)}
                                    className="text-gray-400 hover:text-gray-600"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                    </svg>
                                </button>
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-900">Create New Folder</h3>
                                    <p className="text-sm text-gray-500 mt-0.5">Create a new folder to organize your files</p>
                                </div>
                            </div>
                            <button onClick={() => setShowCreateFolder(false)} className="text-gray-400 hover:text-gray-600">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <div className="mb-6">
                            <label className="block text-sm font-medium text-gray-700 mb-2">Folder Name</label>
                            <input
                                type="text"
                                value={folderName}
                                onChange={(e) => setFolderName(e.target.value)}
                                placeholder="Enter folder name"
                                className="w-full px-3 py-2 border border-blue-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                autoFocus
                            />
                        </div>
                        <div className="flex items-center justify-end gap-2">
                            <button
                                onClick={() => setShowCreateFolder(false)}
                                className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleCreateFolder}
                                disabled={!folderName.trim()}
                                className={`px-4 py-2 text-sm font-medium rounded flex items-center gap-1 ${folderName.trim()
                                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                                    : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                    }`}
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                </svg>
                                Create
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
