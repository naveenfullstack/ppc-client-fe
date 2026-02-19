"use client";

import { useState, useEffect } from 'react';
import { useFolders, useFolderPath } from '@/shared/hooks/useFolders';
import { useFolderAssets, getFileTypeCategory, formatFileSize, bytesToGB } from '@/shared/hooks/useAssets';
import Cookies from 'js-cookie';
import { useQueryClient } from '@tanstack/react-query';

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
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
    const [currentFolder, setCurrentFolder] = useState<string | null>(null);
    const [workspaceId, setWorkspaceId] = useState('default-workspace');
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(25);
    const [imageLoading, setImageLoading] = useState(false);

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
    const { data: folderPathData } = useFolderPath(currentFolder);

    // Fetch assets from API
    const { data: assetsData, refetch: refetchAssets, isLoading: assetsLoading } = useFolderAssets(workspaceId, currentFolder, itemsPerPage, currentPage);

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
            name: folder.folderName,
            created: new Date(folder.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        })) || [];

    // Get breadcrumb path from API
    const breadcrumbPath = folderPathData?.path || [];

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

    // Only show child folders of current directory
    const displayedFolders = apiFolders.filter(folder =>
        folder.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (!isOpen) return null;

    const handlePageChange = (newPage: number) => {
        setCurrentPage(newPage);
    };

    const handleFolderClick = (folderId: string) => {
        setCurrentFolder(folderId);
        setSelectedAsset(null);
        setCurrentPage(1); // Reset to first page when navigating
    };

    const handleBreadcrumbClick = () => {
        setCurrentFolder(null);
        setSelectedAsset(null);
        setCurrentPage(1); // Reset to first page when navigating
    };

    const handleAssetClick = (asset: Asset) => {
        setSelectedAsset(asset);
        // Set loading state for images and videos
        if (asset.type === 'Image' || asset.type === 'Video') {
            setImageLoading(true);
        } else {
            setImageLoading(false);
        }
    };

    const handleUseAsset = () => {
        if (selectedAsset) {
            onSelectAsset(selectedAsset);
            onClose();
        }
    };

    return (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-[60]">
            <div className="bg-white rounded-lg w-full max-w-4xl max-h-[80vh] overflow-hidden flex flex-col shadow-xl">
                {/* Header */}
                <div className="border-b border-gray-200 px-4 py-3">
                    <div className="flex items-center justify-between">
                        <div className="flex-1">
                            <h2 className="text-sm font-semibold text-gray-900">Select Media</h2>
                            {/* Breadcrumb */}
                            {(currentFolder !== null || breadcrumbPath.length > 0) && (
                                <div className="flex items-center gap-1.5 text-[10px] text-gray-500 mt-1">
                                    <button
                                        onClick={handleBreadcrumbClick}
                                        className="hover:text-gray-700 transition-colors"
                                    >
                                        Media
                                    </button>
                                    {breadcrumbPath.map((folder, index) => (
                                        <div key={folder.folderId} className="flex items-center gap-1.5">
                                            <svg className="w-2.5 h-2.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                            </svg>
                                            {index === breadcrumbPath.length - 1 ? (
                                                <span className="text-gray-700 font-medium">{folder.folderName}</span>
                                            ) : (
                                                <button
                                                    onClick={() => handleFolderClick(folder.folderId)}
                                                    className="hover:text-gray-700 transition-colors"
                                                >
                                                    {folder.folderName}
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors ml-2">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>

                    {/* Storage Info */}
                    <div className="flex items-center gap-4 text-[10px] mt-2">
                        <div>
                            <span className="text-gray-500">Storage: </span>
                            <span className="font-medium text-gray-700">{storageStats.used} GB</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1">
                                <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span>
                                <span className="text-gray-600">{storageStats.images} GB</span>
                            </div>
                            <div className="flex items-center gap-1">
                                <span className="w-1.5 h-1.5 bg-purple-500 rounded-full"></span>
                                <span className="text-gray-600">{storageStats.videos} GB</span>
                            </div>
                            <div className="flex items-center gap-1">
                                <span className="w-1.5 h-1.5 bg-orange-500 rounded-full"></span>
                                <span className="text-gray-600">{storageStats.documents} GB</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-hidden flex">
                    {/* Main Content Area */}
                    <div className={`overflow-auto p-4 transition-all ${selectedAsset ? 'w-5/6' : 'w-full'}`}>
                        {/* Search */}
                        <div className="mb-3">
                            <div className="relative">
                                <svg className="absolute left-2.5 top-1/2 transform -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                                <input
                                    type="text"
                                    placeholder="Search files..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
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
                                                            <span className="text-xs text-gray-900">{folder.name}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3 text-xs text-gray-600">Folder</td>
                                                    <td className="px-4 py-3 text-xs text-gray-600">-</td>
                                                    <td className="px-4 py-3 text-xs text-gray-600">{folder.created}</td>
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
                                                            <span className="text-xs text-gray-900 truncate max-w-md">{asset.name}</span>
                                                            {asset.isPrivate && (
                                                                <svg className="w-3 h-3 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                                                                    <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                                                                </svg>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3 text-xs text-gray-600">{asset.type}</td>
                                                    <td className="px-4 py-3 text-xs text-gray-600">{asset.size}</td>
                                                    <td className="px-4 py-3 text-xs text-gray-600">{asset.created}</td>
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
                                    <span className="ml-3 text-xs text-gray-600">Loading...</span>
                                </div>
                            )}

                            {/* Empty State */}
                            {!foldersLoading && !assetsLoading && displayedFolders.length === 0 && displayedAssets.length === 0 && (
                                <div className="text-center py-12 text-gray-500">
                                    <svg className="w-12 h-12 mx-auto mb-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                                    </svg>
                                    <p className="text-xs">No files or folders found</p>
                                    <p className="text-[10px] mt-1">Select from existing media</p>
                                </div>
                            )}
                        </div>

                        {/* Pagination */}
                        {assetsData && assetsData.totalPages > 1 && (
                            <div className="mt-4 flex items-center justify-center gap-2">
                                <button
                                    onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                                    disabled={currentPage === 1}
                                    className="px-2.5 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
                                >
                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                                                className="px-2.5 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                                            >
                                                1
                                            </button>
                                            {currentPage > 3 && <span className="px-1.5 text-xs text-gray-500">...</span>}
                                        </>
                                    )}

                                    {/* Previous page */}
                                    {currentPage > 1 && (
                                        <button
                                            onClick={() => handlePageChange(currentPage - 1)}
                                            className="px-2.5 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                                        >
                                            {currentPage - 1}
                                        </button>
                                    )}

                                    {/* Current page */}
                                    <button
                                        disabled
                                        className="px-2.5 py-1.5 text-xs font-medium text-white bg-blue-600 border border-blue-600 rounded cursor-default"
                                    >
                                        {currentPage}
                                    </button>

                                    {/* Next page */}
                                    {currentPage < assetsData.totalPages && (
                                        <button
                                            onClick={() => handlePageChange(currentPage + 1)}
                                            className="px-2.5 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                                        >
                                            {currentPage + 1}
                                        </button>
                                    )}

                                    {/* Last page */}
                                    {currentPage < assetsData.totalPages - 1 && (
                                        <>
                                            {currentPage < assetsData.totalPages - 2 && <span className="px-1.5 text-xs text-gray-500">...</span>}
                                            <button
                                                onClick={() => handlePageChange(assetsData.totalPages)}
                                                className="px-2.5 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 transition-colors"
                                            >
                                                {assetsData.totalPages}
                                            </button>
                                        </>
                                    )}
                                </div>

                                <button
                                    onClick={() => handlePageChange(Math.min(assetsData.totalPages, currentPage + 1))}
                                    disabled={currentPage === assetsData.totalPages}
                                    className="px-2.5 py-1.5 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
                                >
                                    Next
                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                    </svg>
                                </button>

                                <span className="ml-3 text-xs text-gray-600">
                                    Page {currentPage} of {assetsData.totalPages} ({assetsData.totalItems || 0} items)
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Preview Panel */}
                    {selectedAsset && (
                        <div className="w-1/2 border-l border-gray-200 overflow-auto p-4">
                            <div className="flex flex-col h-full">
                                <h3 className="text-sm font-semibold text-gray-900 mb-3">Asset Preview</h3>

                                {/* Preview Area */}
                                <div className="flex-shrink-0 mb-4">
                                    {selectedAsset.type === 'Image' ? (
                                        <div className="bg-gray-100 rounded-lg overflow-hidden flex items-center justify-center relative" style={{ height: '200px' }}>
                                            {imageLoading && (
                                                <div className="absolute inset-0 flex items-center justify-center bg-gray-100 z-10">
                                                    <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                                                </div>
                                            )}
                                            <img
                                                src={selectedAsset.url}
                                                alt={selectedAsset.name}
                                                className="max-w-full max-h-full object-contain"
                                                onLoad={() => setImageLoading(false)}
                                                onError={() => setImageLoading(false)}
                                            />
                                        </div>
                                    ) : selectedAsset.type === 'Video' ? (
                                        <div className="bg-gray-100 rounded-lg overflow-hidden relative" style={{ height: '200px' }}>
                                            {imageLoading && (
                                                <div className="absolute inset-0 flex items-center justify-center bg-gray-100 z-10">
                                                    <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                                                </div>
                                            )}
                                            <video
                                                src={selectedAsset.url}
                                                controls
                                                className="w-full h-full object-contain"
                                                onLoadedData={() => setImageLoading(false)}
                                                onError={() => setImageLoading(false)}
                                            />
                                        </div>
                                    ) : (
                                        <div className="bg-gray-100 rounded-lg flex items-center justify-center" style={{ height: '200px' }}>
                                            <div className="text-center">
                                                <svg className="w-16 h-16 mx-auto text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                                </svg>
                                                <p className="text-xs text-gray-500">Document Preview</p>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Asset Details */}
                                <div className="flex-1 space-y-3 text-xs">
                                    <div>
                                        <label className="block text-gray-500 mb-1">Name</label>
                                        <p className="text-gray-900 font-medium break-all">{selectedAsset.name}</p>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <label className="block text-gray-500 mb-1">Type</label>
                                            <p className="text-gray-900">{selectedAsset.type}</p>
                                        </div>
                                        <div>
                                            <label className="block text-gray-500 mb-1">Size</label>
                                            <p className="text-gray-900">{selectedAsset.size}</p>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-gray-500 mb-1">Created</label>
                                        <p className="text-gray-900">{selectedAsset.created}</p>
                                    </div>

                                    <div>
                                        <label className="block text-gray-500 mb-1">Privacy</label>
                                        <div className="flex items-center gap-1.5">
                                            {selectedAsset.isPrivate ? (
                                                <>
                                                    <svg className="w-3.5 h-3.5 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                                                        <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                                                    </svg>
                                                    <span className="text-red-600 font-medium">Private</span>
                                                </>
                                            ) : (
                                                <>
                                                    <svg className="w-3.5 h-3.5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                                                        <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                                                        <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                                                    </svg>
                                                    <span className="text-green-600 font-medium">Public</span>
                                                </>
                                            )}
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-gray-500 mb-1">URL</label>
                                        <p className="text-gray-700 break-all text-[10px] bg-gray-50 p-2 rounded border border-gray-200">{selectedAsset.url}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="border-t border-gray-200 px-4 py-3 flex items-center justify-between">
                    <div className="text-xs text-gray-600">
                        {selectedAsset ? `Selected: ${selectedAsset.name}` : 'Select an asset to continue'}
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={onClose}
                            className="px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 rounded transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleUseAsset}
                            disabled={!selectedAsset}
                            className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${selectedAsset
                                ? 'bg-blue-600 text-white hover:bg-blue-700'
                                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                }`}
                        >
                            Use Selected
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
